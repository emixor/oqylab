// ============================================================
// OqyLab OMR — paper-mode optical mark recognition.
// The offline grading pipeline: the sheet layout lives here as
// DATA (single source of truth for the printer, the synthetic
// scan renderer and the reader), the renderer produces
// deterministic perturbed scans (seeded LCG — same seed →
// identical pixels; rotation / shadow / noise / pencil /
// smudge), and the reader localizes the sheet from its 4 corner
// fiducials + the asymmetric bottom marker, inverse-maps the
// bubble grid through the corner quad and classifies every
// bubble from adaptive-thresholded ink coverage. Pure
// TypeScript, no canvas/DOM — the same code grades paper in
// the browser and in bun tests.
// Privacy: raw photos never persist — see the purge log.
// ============================================================

import { fnv1a, mulberry32 } from "./engine";

// ---------- gray image ----------

export interface GrayImage {
  w: number;
  h: number;
  data: Uint8Array; // 0 = black, 255 = white, row-major
}

// ---------- sheet layout as DATA (single source of truth) ----------

export const MM = 8; // pixels per mm
export const SHEET = { wMm: 210, hMm: 297, marginMm: 15 } as const;

export interface SheetLayout {
  fiducials: Array<{ x: number; y: number; w: number; h: number }>; // mm, x/y = top-left
  marker: { x: number; y: number; w: number; h: number }; // mm, x/y = top-left
  bubbles: Array<Array<{ x: number; y: number; r: number }>>; // mm, center + radius, [question][option]
}

// Answer area: margin..w-margin horizontally, 40mm below the top
// .. margin above the bottom. The 4 fiducials (10×10mm squares)
// sit flush inside its corners; the asymmetric rotation marker
// (14mm wide vs 10mm) is centered on its bottom edge and
// disambiguates 180° rotation. Bubble grid: 10 questions × 4
// options (A–D), 2.5mm radius, 10mm column pitch, 9mm row
// pitch, first row 60mm from the top, centered horizontally.
export function sheetLayout(): SheetLayout {
  const ax0 = SHEET.marginMm; // 15
  const ax1 = SHEET.wMm - SHEET.marginMm; // 195
  const ay0 = 40; // 40mm below the sheet top
  const ay1 = SHEET.hMm - SHEET.marginMm; // 15mm above the sheet bottom
  const FID = 10;
  const MARK_W = 14;
  const MARK_H = 10;
  const fiducials: SheetLayout["fiducials"] = [
    { x: ax0, y: ay0, w: FID, h: FID }, // TL
    { x: ax1 - FID, y: ay0, w: FID, h: FID }, // TR
    { x: ax1 - FID, y: ay1 - FID, w: FID, h: FID }, // BR
    { x: ax0, y: ay1 - FID, w: FID, h: FID }, // BL
  ];
  const marker = {
    x: SHEET.wMm / 2 - MARK_W / 2,
    y: ay1 - MARK_H / 2,
    w: MARK_W,
    h: MARK_H,
  };
  const QUESTIONS = 10;
  const OPTIONS = 4;
  const COL_PITCH = 10;
  const ROW_PITCH = 9;
  const BUBBLE_R = 2.5;
  const GRID_TOP = 60;
  const x0 = SHEET.wMm / 2 - ((OPTIONS - 1) * COL_PITCH) / 2; // 90mm
  const bubbles: SheetLayout["bubbles"] = [];
  for (let q = 0; q < QUESTIONS; q++) {
    const row: Array<{ x: number; y: number; r: number }> = [];
    for (let o = 0; o < OPTIONS; o++) {
      row.push({ x: x0 + o * COL_PITCH, y: GRID_TOP + q * ROW_PITCH, r: BUBBLE_R });
    }
    bubbles.push(row);
  }
  return { fiducials, marker, bubbles };
}

// ---------- synthetic scan renderer (deterministic, seeded) ----------

export interface ScanOptions {
  seed?: number; // default 1
  answers?: Array<"A" | "B" | "C" | "D" | "empty" | "double" | null>; // per question, default all empty
  rotationDeg?: number; // default 0, range ±8
  noise?: number; // 0..1 gaussian-ish noise strength, default 0.05
  shadowSide?: "left" | "right" | "none"; // default "none"; 1.0 → 0.75 brightness gradient
  pencil?: boolean; // light marks (fill ~120 instead of 0)
  smudge?: boolean; // one random gray smudge blob away from bubbles
}

const PAPER = 230;
const INK = 0;
const PENCIL = 120;
const RING = 90;
const SMUDGE = 150;
const OUTSIDE = 255; // pixels outside the rotated sheet
const LETTERS = ["A", "B", "C", "D"] as const;

function fillRect(
  buf: Uint8Array,
  w: number,
  xMm: number,
  yMm: number,
  wMm: number,
  hMm: number,
  v: number
): void {
  const x0 = Math.round(xMm * MM);
  const y0 = Math.round(yMm * MM);
  const x1 = Math.round((xMm + wMm) * MM);
  const y1 = Math.round((yMm + hMm) * MM);
  for (let y = y0; y < y1; y++) {
    const row = y * w;
    for (let x = x0; x < x1; x++) buf[row + x] = v;
  }
}

function fillDisk(
  buf: Uint8Array,
  w: number,
  cx: number,
  cy: number,
  r: number,
  v: number
): void {
  const r2 = r * r;
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(w - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(buf.length / w - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) {
    const dy = y + 0.5 - cy;
    const row = y * w;
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx;
      if (dx * dx + dy * dy <= r2) buf[row + x] = v;
    }
  }
}

function fillRing(
  buf: Uint8Array,
  w: number,
  cx: number,
  cy: number,
  r: number,
  halfWidth: number,
  v: number
): void {
  const reach = r + halfWidth;
  const x0 = Math.max(0, Math.floor(cx - reach));
  const x1 = Math.min(w - 1, Math.ceil(cx + reach));
  const y0 = Math.max(0, Math.floor(cy - reach));
  const y1 = Math.min(buf.length / w - 1, Math.ceil(cy + reach));
  for (let y = y0; y <= y1; y++) {
    const dy = y + 0.5 - cy;
    const row = y * w;
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (Math.abs(d - r) <= halfWidth) buf[row + x] = v;
    }
  }
}

function fillEllipse(
  buf: Uint8Array,
  w: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  v: number
): void {
  const x0 = Math.max(0, Math.floor(cx - rx));
  const x1 = Math.min(w - 1, Math.ceil(cx + rx));
  const y0 = Math.max(0, Math.floor(cy - ry));
  const y1 = Math.min(buf.length / w - 1, Math.ceil(cy + ry));
  for (let y = y0; y <= y1; y++) {
    const dy = (y + 0.5 - cy) / ry;
    const row = y * w;
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx;
      if (dx * dx + dy * dy <= 1) buf[row + x] = v;
    }
  }
}

export function renderSheet(opts?: ScanOptions): GrayImage {
  const o = opts ?? {};
  const seed = o.seed ?? 1;
  // Content randomness (smudge position, which adjacent pair a "double"
  // fills) and the noise field use separate streams so the noise stays
  // identical for a given seed regardless of the answer pattern.
  const rngContent = mulberry32(seed);
  const rngNoise = mulberry32(fnv1a(`oqylab/omr/noise/${seed}`));

  const layout = sheetLayout();
  const w = SHEET.wMm * MM;
  const h = SHEET.hMm * MM;
  const src = new Uint8Array(w * h).fill(PAPER);

  // --- unrotated content ---
  for (const f of layout.fiducials) fillRect(src, w, f.x, f.y, f.w, f.h, INK);
  fillRect(src, w, layout.marker.x, layout.marker.y, layout.marker.w, layout.marker.h, INK);

  const fillValue = o.pencil ? PENCIL : INK;
  for (let q = 0; q < layout.bubbles.length; q++) {
    const state = o.answers?.[q] ?? "empty";
    let pair = -1;
    if (state === "double") pair = Math.floor(rngContent() * 3); // adjacent pair (pair, pair+1)
    for (let opt = 0; opt < layout.bubbles[q].length; opt++) {
      const b = layout.bubbles[q][opt];
      const filled =
        state === "double"
          ? opt === pair || opt === pair + 1
          : state === LETTERS[opt];
      if (filled) {
        fillDisk(src, w, b.x * MM, b.y * MM, 0.9 * b.r * MM, fillValue);
      } else {
        fillRing(src, w, b.x * MM, b.y * MM, b.r * MM, 0.6, RING);
      }
    }
  }

  if (o.smudge) {
    // Gray blob kept clear of the bubble grid, fiducials and marker:
    // central band between the last bubble row and the marker.
    const sxMm = 40 + rngContent() * 130;
    const syMm = 155 + rngContent() * 100;
    const rx = (2.6 + rngContent() * 1.4) * MM;
    const ry = rx * (0.85 + rngContent() * 0.25);
    fillEllipse(src, w, sxMm * MM, syMm * MM, rx, ry, SMUDGE);
  }

  // --- rotate the content (inverse-map sampling, nearest neighbor),
  //     then shadow gradient + noise. Pixels whose source falls
  //     outside the sheet are pure white. ---
  const theta = ((o.rotationDeg ?? 0) * Math.PI) / 180;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const cx = w / 2;
  const cy = h / 2;
  const noiseAmt = o.noise ?? 0.05;
  const shadow = o.shadowSide ?? "none";
  const out = new Uint8Array(w * h);
  let i = 0;
  for (let y = 0; y < h; y++) {
    const dy = y - cy;
    const dySin = dy * sin;
    const dyCos = dy * cos;
    for (let x = 0; x < w; x++, i++) {
      const dx = x - cx;
      const sx = cx + dx * cos + dySin;
      const sy = cy - dx * sin + dyCos;
      if (sx < 0 || sx >= w || sy < 0 || sy >= h) {
        out[i] = OUTSIDE;
        continue;
      }
      let v = src[(sx | 0) + (sy | 0) * w];
      if (shadow !== "none") {
        const t = x / (w - 1);
        v *= shadow === "left" ? 1 - 0.25 * (1 - t) : 1 - 0.25 * t;
      }
      if (noiseAmt > 0) {
        // gaussian-ish: sum of 3 uniforms (variance 3·1/12 → σ ≈ noise·60)
        v += (rngNoise() + rngNoise() + rngNoise() - 1.5) * noiseAmt * 120;
      }
      out[i] = v <= 0 ? 0 : v >= 255 ? 255 : (v + 0.5) | 0;
    }
  }
  return { w, h, data: out };
}

// ---------- reader pipeline ----------

export type BubbleMark = "A" | "B" | "C" | "D" | "empty" | "double" | "ambiguous" | null;

export interface ReadResult {
  ok: boolean;
  error?: "FIDUCIALS_NOT_FOUND" | "AMBIGUOUS_SHEET";
  rotationDeg?: number; // detected approximate rotation
  answers: BubbleMark[]; // per question
  confidence: number[]; // 0..1 per question
}

interface Component {
  area: number;
  cx: number;
  cy: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface Point {
  x: number;
  y: number;
}

// Reader constants. A 10×10mm fiducial binarizes to a square frame
// (~3.7k px — the window-31 adaptive threshold leaves a light core in
// solid black blobs bigger than the window); the 14mm marker frame is
// ~4.6k px and, critically, 112–122px WIDE vs ≤90px for any rotated
// fiducial — that width is what identifies it.
const BIN_WINDOW = 31; // adaptive threshold window, px
const BIN_MARGIN = 18; // pixel < localMean − 18 → dark
const MIN_AREA = 40; // specks smaller than this are debris
const MAX_AREA = (14 * MM) * (14 * MM) * 1.5; // 18 816 — fiducial/marker scale
const MAX_ASPECT = 8; // rejects long thin bands (sheet-edge shadows under gradient)
const MARKER_MIN_WIDTH = 100; // px — the 14mm marker is ≥112px wide, fiducials ≤91
const MARKER_ASPECT_LO = 1.15; // marker bbox aspect stays in 1.15..1.40 for |rot| ≤ 20°
const MARKER_ASPECT_HI = 2.0; // …edge-shadow bands are ≥5, so they never match
const CORNER_ASPECT = 1.6; // fiducials stay ≤1.31 even when clipped at ±8°
const FILL_T = 0.45; // dark-pixel fraction counted as a mark
const AMBIG_T = 0.2; // …below this, a bubble is empty
const SAMPLE_HALF = 0.55; // sample ±0.55·r around each bubble center

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const symAspect = (bw: number, bh: number): number =>
  bw >= bh ? bw / bh : bh / bw;

// Binarize with an integral-image adaptive threshold (one pass to
// build, one to decide). Integer arithmetic: v·count + margin·count < sum
// ⟺ v < localMean − margin.
function binarize(img: GrayImage): Uint8Array {
  const { w, h, data } = img;
  const IW = w + 1;
  const integral = new Uint32Array(IW * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const rowBase = y * w;
    const iRow = (y + 1) * IW;
    const iPrev = y * IW;
    for (let x = 0; x < w; x++) {
      rowSum += data[rowBase + x];
      integral[iRow + x + 1] = integral[iPrev + x + 1] + rowSum;
    }
  }
  const bin = new Uint8Array(w * h);
  const half = (BIN_WINDOW - 1) >> 1;
  for (let y = 0; y < h; y++) {
    const wy0 = y > half ? y - half : 0;
    const wy1 = y + half < h - 1 ? y + half : h - 1;
    const rowBase = y * w;
    const top = wy0 * IW;
    const bottom = (wy1 + 1) * IW;
    for (let x = 0; x < w; x++) {
      const wx0 = x > half ? x - half : 0;
      const wx1 = x + half < w - 1 ? x + half : w - 1;
      const count = (wx1 - wx0 + 1) * (wy1 - wy0 + 1);
      const sum =
        integral[bottom + wx1 + 1] -
        integral[top + wx1 + 1] -
        integral[bottom + wx0] +
        integral[top + wx0];
      bin[rowBase + x] =
        data[rowBase + x] * count + BIN_MARGIN * count < sum ? 1 : 0;
    }
  }
  return bin;
}

// Connected dark components via iterative flood fill (queue of pixel
// indices, visited bitmap — no recursion). Only components of at least
// MIN_AREA px are kept; smaller ones are noise specks.
function findComponents(bin: Uint8Array, w: number, h: number, darkCount: number): Component[] {
  const n = w * h;
  const seen = new Uint8Array(n);
  const queue = new Int32Array(darkCount);
  const comps: Component[] = [];
  let tail = 0;
  for (let p = 0; p < n; p++) {
    if (bin[p] === 0 || seen[p] === 1) continue;
    let head = tail;
    queue[tail++] = p;
    seen[p] = 1;
    let area = 0;
    let sx = 0;
    let sy = 0;
    let x0 = w;
    let y0 = h;
    let x1 = 0;
    let y1 = 0;
    while (head < tail) {
      const c = queue[head++];
      const cy = (c / w) | 0;
      const cx = c - cy * w;
      area++;
      sx += cx;
      sy += cy;
      if (cx < x0) x0 = cx;
      if (cx > x1) x1 = cx;
      if (cy < y0) y0 = cy;
      if (cy > y1) y1 = cy;
      if (cx > 0 && bin[c - 1] === 1 && seen[c - 1] === 0) {
        seen[c - 1] = 1;
        queue[tail++] = c - 1;
      }
      if (cx < w - 1 && bin[c + 1] === 1 && seen[c + 1] === 0) {
        seen[c + 1] = 1;
        queue[tail++] = c + 1;
      }
      if (cy > 0 && bin[c - w] === 1 && seen[c - w] === 0) {
        seen[c - w] = 1;
        queue[tail++] = c - w;
      }
      if (cy < h - 1 && bin[c + w] === 1 && seen[c + w] === 0) {
        seen[c + w] = 1;
        queue[tail++] = c + w;
      }
    }
    if (area >= MIN_AREA) {
      comps.push({ area, cx: sx / area, cy: sy / area, x0, y0, x1, y1 });
    }
  }
  return comps;
}

export function readSheet(img: GrayImage): ReadResult {
  const fail = (
    error: "FIDUCIALS_NOT_FOUND" | "AMBIGUOUS_SHEET"
  ): ReadResult => ({ ok: false, error, answers: [], confidence: [] });

  const { w, h, data } = img;
  if (w < 1 || h < 1 || data.length < w * h) return fail("FIDUCIALS_NOT_FOUND");

  // 1. binarize
  const bin = binarize(img);
  let darkCount = 0;
  for (let i = 0; i < bin.length; i++) darkCount += bin[i];
  if (darkCount === 0) return fail("FIDUCIALS_NOT_FOUND");

  // 2. components + plausibility filter (fiducial/marker scale,
  //    not a long thin band, not a speck)
  const comps = findComponents(bin, w, h, darkCount).filter((c) => {
    if (c.area > MAX_AREA) return false;
    return symAspect(c.x1 - c.x0 + 1, c.y1 - c.y0 + 1) <= MAX_ASPECT;
  });

  // 3. per image quadrant: the fiducial is the largest roughly
  //    square-ish plausible component that is not marker-scale wide
  //    (fiducial bbox ≤91px at ±8°, clipped ones narrower still)
  const midX = w / 2;
  const midY = h / 2;
  const cornerArea = [0, 0, 0, 0];
  const corner: Array<Point | null> = [null, null, null, null];
  for (const c of comps) {
    const bw = c.x1 - c.x0 + 1;
    const bh = c.y1 - c.y0 + 1;
    if (bw >= MARKER_MIN_WIDTH) continue; // that is the marker's job
    if (symAspect(bw, bh) > CORNER_ASPECT) continue; // bands are long+thin
    const q = (c.cx < midX ? 0 : 1) + (c.cy < midY ? 0 : 2);
    if (!corner[q] || c.area > cornerArea[q]) {
      corner[q] = { x: c.cx, y: c.cy };
      cornerArea[q] = c.area;
    }
  }
  if (corner.some((c) => c === null)) return fail("FIDUCIALS_NOT_FOUND");
  const pts = corner as Point[];

  // 4. order corners: TL min(x+y), BR max(x+y), TR max(x−y), BL min(x−y)
  const pick = (
    better: (a: Point, b: Point) => Point
  ): Point => pts.reduce((a, b) => better(a, b));
  let tl = pick((a, b) => (a.x + a.y <= b.x + b.y ? a : b));
  let br = pick((a, b) => (a.x + a.y >= b.x + b.y ? a : b));
  let tr = pick((a, b) => (a.x - a.y >= b.x - b.y ? a : b));
  let bl = pick((a, b) => (a.x - a.y <= b.x - b.y ? a : b));

  // 5. geometry sanity — the fiducial quad must look like the answer
  //    area (170×232mm between fiducial centers). Random noise
  //    centroids never form this rectangle.
  const layout = sheetLayout();
  const fc = layout.fiducials.map((f) => ({
    x: (f.x + f.w / 2) * MM,
    y: (f.y + f.h / 2) * MM,
  })); // [TL, TR, BR, BL] centers, layout px
  const quadW = fc[2].x - fc[0].x; // 1360
  const quadH = fc[2].y - fc[0].y; // 1856
  const dist = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);
  const sTop = dist(tl, tr);
  const sRight = dist(tr, br);
  const sBottom = dist(br, bl);
  const sLeft = dist(bl, tl);
  if (Math.min(sTop, sRight, sBottom, sLeft) < 0.7 * quadW) {
    return fail("FIDUCIALS_NOT_FOUND");
  }
  if (Math.abs(sTop - sBottom) / Math.max(sTop, sBottom) > 0.2) {
    return fail("FIDUCIALS_NOT_FOUND");
  }
  if (Math.abs(sRight - sLeft) / Math.max(sRight, sLeft) > 0.2) {
    return fail("FIDUCIALS_NOT_FOUND");
  }
  const quad: Point[] = [tl, tr, br, bl];
  for (let i = 0; i < 4; i++) {
    const prev = quad[(i + 3) % 4];
    const cur = quad[i];
    const next = quad[(i + 1) % 4];
    const ax = prev.x - cur.x;
    const ay = prev.y - cur.y;
    const bx = next.x - cur.x;
    const by = next.y - cur.y;
    const cosA = (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by));
    if (Math.abs(cosA) > 0.3) return fail("FIDUCIALS_NOT_FOUND"); // angle outside ~72.5°..107.5°
  }
  const quadArea =
    Math.abs(
      tl.x * tr.y -
        tr.x * tl.y +
        tr.x * br.y -
        br.x * tr.y +
        br.x * bl.y -
        bl.x * br.y +
        bl.x * tl.y -
        tl.x * bl.y
    ) / 2;
  if (quadArea < 0.55 * quadW * quadH) return fail("FIDUCIALS_NOT_FOUND");

  // 6. rotation marker = the WIDE component (14mm ≈ 112px wide vs
  //    ≤91px for any fiducial), kept marker-shaped so sheet-edge
  //    shadow bands (long + thin) can never impersonate it. It
  //    disambiguates 180°: in layout it sits on the BL side of the
  //    TL→BR diagonal; if the detected marker is on the other side,
  //    the sheet is upside down.
  const markerCands = comps.filter((c) => {
    const bw = c.x1 - c.x0 + 1;
    const a = symAspect(bw, c.y1 - c.y0 + 1);
    return bw >= MARKER_MIN_WIDTH && a >= MARKER_ASPECT_LO && a <= MARKER_ASPECT_HI;
  });
  if (markerCands.length === 0) return fail("AMBIGUOUS_SHEET");
  const marker = markerCands.reduce((a, b) => (b.area > a.area ? b : a));
  const cross = (a: Point, b: Point, p: Point): number =>
    (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  const dBl = cross(tl, br, bl);
  const dMarker = cross(tl, br, { x: marker.cx, y: marker.cy });
  if (dBl === 0 || dMarker === 0) return fail("AMBIGUOUS_SHEET");
  if (Math.sign(dBl) !== Math.sign(dMarker)) {
    const swapTl = br;
    const swapTr = bl;
    br = tl;
    bl = tr;
    tl = swapTl;
    tr = swapTr;
  }

  // 7. map layout → image through the corner quad (bilinear; exact
  //    for the parallelogram a rotated rectangle produces)
  const mapPoint = (xMm: number, yMm: number): Point => {
    const u = (xMm * MM - fc[0].x) / (fc[2].x - fc[0].x);
    const v = (yMm * MM - fc[0].y) / (fc[2].y - fc[0].y);
    const pu = 1 - u;
    const pv = 1 - v;
    return {
      x: tl.x * pu * pv + tr.x * u * pv + br.x * u * v + bl.x * pu * v,
      y: tl.y * pu * pv + tr.y * u * pv + br.y * u * v + bl.y * pu * v,
    };
  };

  // 8. sample ±0.55r around each bubble center and classify.
  //    Confidence = normalized depth of the top fill fraction inside
  //    its decision region (1 = safe, 0 = sitting on the threshold).
  const answers: BubbleMark[] = [];
  const confidence: number[] = [];
  for (let q = 0; q < layout.bubbles.length; q++) {
    const fills: number[] = [];
    for (const b of layout.bubbles[q]) {
      const p = mapPoint(b.x, b.y);
      const ix = Math.round(p.x);
      const iy = Math.round(p.y);
      const halfWin = Math.round(SAMPLE_HALF * b.r * MM);
      let dark = 0;
      let tot = 0;
      for (let yy = iy - halfWin; yy <= iy + halfWin; yy++) {
        if (yy < 0 || yy >= h) continue;
        const row = yy * w;
        for (let xx = ix - halfWin; xx <= ix + halfWin; xx++) {
          if (xx < 0 || xx >= w) continue;
          tot++;
          dark += bin[row + xx];
        }
      }
      fills.push(tot === 0 ? 0 : dark / tot);
    }
    const strong = fills
      .map((f, i) => ({ f, i }))
      .filter((s) => s.f >= FILL_T);
    let ans: BubbleMark;
    let conf: number;
    if (strong.length === 1) {
      ans = LETTERS[strong[0].i];
      conf = clamp01((strong[0].f - FILL_T) / (1 - FILL_T));
    } else if (strong.length >= 2) {
      ans = "double";
      conf = Math.min(
        ...strong.map((s) => clamp01((s.f - FILL_T) / (1 - FILL_T)))
      );
    } else {
      const top = Math.max(...fills);
      if (top >= AMBIG_T) {
        ans = "ambiguous";
        conf = 0.5 * clamp01((FILL_T - top) / (FILL_T - AMBIG_T));
      } else {
        ans = "empty";
        conf = clamp01((AMBIG_T - top) / AMBIG_T);
      }
    }
    answers.push(ans);
    confidence.push(conf);
  }

  const rotation =
    (Math.atan2(tr.y - tl.y, tr.x - tl.x) * 180) / Math.PI;
  return {
    ok: true,
    rotationDeg: Math.round(rotation * 100) / 100,
    answers,
    confidence,
  };
}

// ---------- scoring ----------

export interface SheetScore {
  perQuestion: Array<"correct" | "wrong" | "blank">;
  correct: number;
  total: number;
}

export function scoreSheet(
  answers: BubbleMark[],
  key: Array<"A" | "B" | "C" | "D">
): SheetScore {
  const perQuestion: SheetScore["perQuestion"] = [];
  let correct = 0;
  for (let i = 0; i < key.length; i++) {
    const a = answers[i] ?? null;
    if (a === key[i]) {
      perQuestion.push("correct");
      correct++;
    } else if (a === "A" || a === "B" || a === "C" || a === "D") {
      perQuestion.push("wrong");
    } else {
      perQuestion.push("blank"); // empty / double / ambiguous / unread
    }
  }
  return { perQuestion, correct, total: key.length };
}

// ---------- photo purge log (privacy: raw photos never persist) ----------

export interface PurgeEntry {
  sheets: number;
  purgedAt: number;
}

export function makePurgeLog(n: number): PurgeEntry {
  return { sheets: n, purgedAt: Date.now() };
}

// Neutral summary — bilingual rendering stays with the caller.
export function formatPurge(entries: PurgeEntry[]): string {
  const totalSheets = entries.reduce((s, e) => s + e.sheets, 0);
  return `${entries.length} purge events, ${totalSheets} photos`;
}

// ---------- deterministic pseudo-key for demos ----------

export function demoKey(seed = 2026): Array<"A" | "B" | "C" | "D"> {
  const rand = mulberry32(fnv1a(`oqylab/omr/demoKey/${seed}`));
  return Array.from({ length: sheetLayout().bubbles.length }, () =>
    LETTERS[Math.floor(rand() * LETTERS.length)]
  );
}
