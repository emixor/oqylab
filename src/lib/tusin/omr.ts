// TÜSIN — OMR without a neural net: geometry of corner fiducials + ink threshold.
// Pipeline: grayscale → Otsu threshold → fiducial blob detection (corner windows)
// → 4-point homography → bubble grid sampling → empty/marked/ambiguous classification.
// QR round-trip: sheets carry a real QR (qrcode lib) and the scanner decodes it (jsQR).
// Synthetic scan generator: rotation, shadow, noise, smudge — the whole paper loop
// runs with zero paper, and real photos use the same pipeline.

import QRCode from "qrcode";
import jsQR from "jsqr";
import type { Pack, TaskResult, Attempt } from "./types";
import { buildSheetLayout, sheetKey, FIDUCIALS, QR_ZONE, PAGE_W, PAGE_H, qrPayload, type SheetLayout } from "./sheet";
import { hashString, seededRandom, shuffledOrder, uid } from "./engine";

// ---------------------------------------------------------------- image utils

export function toGray(data: Uint8ClampedArray, w: number, h: number): Float32Array {
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    g[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }
  return g;
}

/** Otsu threshold over a sampled histogram. */
export function otsu(gray: Float32Array): number {
  const hist = new Uint32Array(256);
  const step = Math.max(1, Math.floor(gray.length / 200000));
  let n = 0;
  for (let i = 0; i < gray.length; i += step) {
    hist[Math.min(255, Math.max(0, Math.round(gray[i])))]++;
    n++;
  }
  let sum = 0;
  for (let v = 0; v < 256; v++) sum += v * hist[v];
  let sumB = 0, wB = 0, max = 0, threshold = 128;
  for (let v = 0; v < 256; v++) {
    wB += hist[v];
    if (wB === 0) continue;
    const wF = n - wB;
    if (wF === 0) break;
    sumB += v * hist[v];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > max) { max = between; threshold = v; }
  }
  return threshold;
}

interface Blob { cx: number; cy: number; area: number }

/** Largest connected dark blob inside a rectangular window (flood fill). */
function largestBlobCentroid(
  bin: Uint8Array, w: number, h: number,
  x0: number, y0: number, x1: number, y1: number
): Blob | null {
  const visited = new Uint8Array(w * h);
  let best: Blob | null = null;
  const stack: number[] = [];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = y * w + x;
      if (bin[i] && !visited[i]) {
        stack.length = 0;
        stack.push(i);
        visited[i] = 1;
        let area = 0, sx = 0, sy = 0;
        while (stack.length) {
          const p = stack.pop()!;
          const px = p % w, py = (p - px) / w;
          area++; sx += px; sy += py;
          const neighbours = [p - 1, p + 1, p - w, p + w];
          for (const q of neighbours) {
            if (q < 0 || q >= w * h) continue;
            const qx = q % w;
            if (qx < x0 || qx >= x1) continue;
            const qy = (q - qx) / w;
            if (qy < y0 || qy >= y1) continue;
            if (bin[q] && !visited[q]) { visited[q] = 1; stack.push(q); }
          }
        }
        if (!best || area > best.area) best = { cx: sx / area, cy: sy / area, area };
      }
    }
  }
  return best;
}

/** Solve 4-point homography (sheet su coords → image px). Returns a mapper. */
export function solveHomography(src: Array<[number, number]>, dst: Array<[number, number]>) {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -x * u, -y * u]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -x * v, -y * v]); b.push(v);
  }
  const n = 8;
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    [A[col], A[piv]] = [A[piv], A[col]];
    [b[col], b[piv]] = [b[piv], b[col]];
    const pv = A[col][col] || 1e-9;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = A[r][col] / pv;
      for (let c = col; c < n; c++) A[r][c] -= f * A[col][c];
      b[r] -= f * b[col];
    }
  }
  const p = A.map((row, i) => b[i] / (row[i] || 1e-9));
  return (x: number, y: number): [number, number] => {
    const d = p[6] * x + p[7] * y + 1;
    return [(p[0] * x + p[1] * y + p[2]) / d, (p[3] * x + p[4] * y + p[5]) / d];
  };
}

// ---------------------------------------------------------------- scan result types

export interface BubbleRead {
  taskIndex: number;
  optionPos: number;        // display position 0..3
  ink: number;              // 0..1 ink ratio
  mark: "empty" | "marked" | "ambiguous";
}

export interface OmrResult {
  ok: boolean;
  error?: "too_dark" | "no_fiducials" | "no_qr";
  pseudo?: string;
  classToken?: string;
  bubbles: BubbleRead[];
  answers: Map<number, number>; // taskIndex -> chosen display position (-1 = none/ambiguous)
  confidence: number;
}

// ---------------------------------------------------------------- the OMR read

/**
 * Reads one photographed/generated sheet image against the KNOWN layout of the
 * active pack. Returns per-bubble classifications + QR pseudo.
 */
export function readSheet(imageData: ImageData, layout: SheetLayout): OmrResult {
  const { width: w, height: h, data } = imageData;
  const gray = toGray(data, w, h);
  let mean = 0, cnt = 0;
  for (let i = 0; i < gray.length; i += 997) { mean += gray[i]; cnt++; }
  mean /= cnt;
  if (mean < 60) return { ok: false, error: "too_dark", bubbles: [], answers: new Map(), confidence: 0 };

  const thr = Math.min(otsu(gray), 200);
  const bin = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) bin[i] = gray[i] < thr ? 1 : 0;

  const cx = Math.floor(w / 4), cy = Math.floor(h / 4);
  const TLb = largestBlobCentroid(bin, w, h, 0, 0, cx, cy);
  const TRb = largestBlobCentroid(bin, w, h, w - cx, 0, w, cy);
  const BLb = largestBlobCentroid(bin, w, h, 0, h - cy, cx, h);
  const BRb = largestBlobCentroid(bin, w, h, w - cx, h - cy, w, h);
  if (!TLb || !TRb || !BLb || !BRb || Math.min(TLb.area, TRb.area, BLb.area, BRb.area) < 50) {
    return { ok: false, error: "no_fiducials", bubbles: [], answers: new Map(), confidence: 0 };
  }

  const src: Array<[number, number]> = [
    [FIDUCIALS.TL.x + FIDUCIALS.TL.size / 2, FIDUCIALS.TL.y + FIDUCIALS.TL.size / 2],
    [FIDUCIALS.TR.x + FIDUCIALS.TR.size / 2, FIDUCIALS.TR.y + FIDUCIALS.TR.size / 2],
    [FIDUCIALS.BR.x + FIDUCIALS.BR.size / 2, FIDUCIALS.BR.y + FIDUCIALS.BR.size / 2],
    [FIDUCIALS.BL.x + FIDUCIALS.BL.size / 2, FIDUCIALS.BL.y + FIDUCIALS.BL.size / 2],
  ];
  const dst: Array<[number, number]> = [
    [TLb.cx, TLb.cy], [TRb.cx, TRb.cy], [BRb.cx, BRb.cy], [BLb.cx, BLb.cy],
  ];
  const map = solveHomography(src, dst);

  // QR decode (region around QR placement on the sheet)
  const qrText = decodeQrRegion(imageData, map);
  let pseudo: string | undefined;
  let classToken: string | undefined;
  if (qrText) {
    try {
      const payload = JSON.parse(qrText);
      if (payload.t === "tusin") { pseudo = payload.p; classToken = payload.c; }
    } catch { /* fall back: teacher picks the pseudo manually */ }
  }

  // sample bubbles
  const bubbles: BubbleRead[] = layout.bubbles.map((b) => {
    const [px, py] = map(b.x, b.y);
    const pr = Math.max(3, (b.r / 1000) * w * 0.9);
    let dark = 0, total = 0;
    for (let dy = -pr; dy <= pr; dy++) {
      for (let dx = -pr; dx <= pr; dx++) {
        if (dx * dx + dy * dy > pr * pr) continue;
        const ix = Math.round(px + dx), iy = Math.round(py + dy);
        if (ix < 0 || iy < 0 || ix >= w || iy >= h) continue;
        total++;
        if (bin[iy * w + ix]) dark++;
      }
    }
    const ink = total ? dark / total : 0;
    const pos = layout.bubbles.filter((x) => x.taskIndex === b.taskIndex).indexOf(b);
    const mark: BubbleRead["mark"] = ink > 0.32 ? "marked" : ink < 0.16 ? "empty" : "ambiguous";
    return { taskIndex: b.taskIndex, optionPos: pos, ink, mark };
  });

  const answers = new Map<number, number>();
  const taskIdxs = new Set(bubbles.map((b) => b.taskIndex));
  for (const ti of taskIdxs) {
    const tb = bubbles.filter((b) => b.taskIndex === ti);
    const marked = tb.filter((b) => b.mark === "marked");
    if (marked.length === 1) answers.set(ti, marked[0].optionPos);
    else if (marked.length > 1) answers.set(ti, -1);
    else {
      const amb = tb.find((b) => b.mark === "ambiguous");
      answers.set(ti, amb ? -1 : -2); // -2 = empty (no answer)
    }
  }

  const avgInk = bubbles.length ? bubbles.reduce((s, b) => s + Math.abs(b.ink - (b.mark === "marked" ? 0.75 : 0.08)), 0) / bubbles.length : 0;
  const confidence = Math.max(0.5, 1 - avgInk * 1.2) * (qrText ? 1 : 0.85);
  return { ok: true, pseudo, classToken, bubbles, answers, confidence };
}

function decodeQrRegion(imageData: ImageData, map: (x: number, y: number) => [number, number]): string | null {
  // QR lives at QR_ZONE (su) — sample several sizes around its center
  const cx0 = QR_ZONE.x + QR_ZONE.size / 2;
  const cy0 = QR_ZONE.y + QR_ZONE.size / 2;
  const centers: Array<[number, number]> = [
    [cx0, cy0],
    [cx0 - 20, cy0],
    [cx0 + 20, cy0 + 10],
  ];
  for (const size of [280, 340, 400]) {
    for (const [scx, scy] of centers) {
      const [qx, qy] = map(scx, scy);
      const x0 = Math.max(0, Math.round(qx - size / 2));
      const y0 = Math.max(0, Math.round(qy - size / 2));
      const x1 = Math.min(imageData.width, x0 + size);
      const y1 = Math.min(imageData.height, y0 + size);
      const rw = x1 - x0, rh = y1 - y0;
      if (rw < 80 || rh < 80) continue;
      const region = new Uint8ClampedArray(rw * rh * 4);
      for (let y = 0; y < rh; y++) {
        for (let x = 0; x < rw; x++) {
          const si = ((y0 + y) * imageData.width + (x0 + x)) * 4;
          const di = (y * rw + x) * 4;
          region[di] = imageData.data[si];
          region[di + 1] = imageData.data[si + 1];
          region[di + 2] = imageData.data[si + 2];
          region[di + 3] = 255;
        }
      }
      try {
        const res = jsQR(region, rw, rh);
        if (res?.data) return res.data;
      } catch { /* try next */ }
    }
  }
  return null;
}

// ---------------------------------------------------------------- QR matrix (synchronous)

/** Synchronous QR matrix via the `qrcode` package (client-side safe). */
export function qrMatrix(text: string): { size: number; get(r: number, c: number): boolean } | null {
  try {
    const qr = QRCode.create(text, { errorCorrectionLevel: "L" });
    const size = qr.modules.size;
    const dataMatrix = qr.modules.data;
    return { size, get: (r, c) => dataMatrix[r * size + c] === 1 };
  } catch {
    return null;
  }
}

/** Render a QR onto a 2D context at (x, y) with given width. */
export function drawQr(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, w: number): boolean {
  const m = qrMatrix(text);
  if (!m) return false;
  const cell = w / m.size;
  ctx.fillStyle = "#fff";
  ctx.fillRect(x - cell, y - cell, w + cell * 2, w + cell * 2);
  ctx.fillStyle = "#111";
  for (let r = 0; r < m.size; r++) {
    for (let c = 0; c < m.size; c++) {
      if (m.get(r, c)) ctx.fillRect(x + c * cell, y + r * cell, cell, cell);
    }
  }
  return true;
}

// ---------------------------------------------------------------- synthetic scan generation

export interface SyntheticScanOptions {
  seed: string;
  variant: "clean" | "shadow" | "noisy";
  answers: Map<number, number>; // taskIndex -> display position inked
}

const SU_Y = (1000 * PAGE_H) / PAGE_W; // ~1414 su along the y axis

/**
 * Renders a realistic "photo" of a filled sheet: prints the sheet onto a canvas,
 * inks the chosen bubbles, then perturbs (rotate/shadow/noise/smudge).
 * Deterministic per seed. Same geometry as the printable DOM sheet.
 */
export function generateSyntheticScan(
  pack: Pack,
  pseudo: string,
  classId: string,
  opts: SyntheticScanOptions,
): { canvas: HTMLCanvasElement; layout: SheetLayout } {
  const layout = buildSheetLayout(pack, pseudo);
  const rnd = seededRandom(hashString(opts.seed) >>> 0);
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext("2d")!;

  const su2pxX = (v: number) => (v / 1000) * PAGE_W;
  const su2pxY = (v: number) => (v / SU_Y) * PAGE_H;

  ctx.fillStyle = "#f8f5ee";
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  ctx.save();
  const rot = opts.variant === "clean" ? (rnd() - 0.5) * 0.02 : (rnd() - 0.5) * 0.12;
  ctx.translate(PAGE_W / 2, PAGE_H / 2);
  ctx.rotate(rot);
  const scale = 0.95 + rnd() * 0.04;
  ctx.scale(scale, scale);
  ctx.translate(-PAGE_W / 2, -PAGE_H / 2);

  // fiducials (BR has the asymmetric twin)
  const drawFid = (x: number, y: number, s: number, twin = false) => {
    ctx.fillStyle = "#111";
    ctx.fillRect(su2pxX(x), su2pxY(y), su2pxX(s), su2pxX(s));
    if (twin) ctx.fillRect(su2pxX(x) - su2pxX(16), su2pxY(y), su2pxX(12), su2pxX(12));
  };
  drawFid(FIDUCIALS.TL.x, FIDUCIALS.TL.y, FIDUCIALS.TL.size);
  drawFid(FIDUCIALS.TR.x, FIDUCIALS.TR.y, FIDUCIALS.TR.size);
  drawFid(FIDUCIALS.BL.x, FIDUCIALS.BL.y, FIDUCIALS.BL.size);
  drawFid(FIDUCIALS.BR.x, FIDUCIALS.BR.y, FIDUCIALS.BR.size, true);

  // header
  ctx.fillStyle = "#111";
  ctx.font = "bold 34px Georgia, serif";
  ctx.fillText("Түсін · Парақ", su2pxX(60), su2pxY(110));
  ctx.font = "13px Arial, sans-serif";
  ctx.fillText("Қағаз бен қалам — ең сенімді технология", su2pxX(60), su2pxY(138));
  ctx.font = "bold 24px Georgia, serif";
  const title = pack.title.length > 40 ? pack.title.slice(0, 38) + "…" : pack.title;
  ctx.fillText(title, su2pxX(60), su2pxY(200));
  ctx.font = "15px Arial, sans-serif";
  ctx.fillText(pseudo, su2pxX(60), su2pxY(235));

  // QR — a real code, decoded back by jsQR (true round-trip)
  drawQr(ctx, qrPayload(pseudo, classId), su2pxX(QR_ZONE.x), su2pxY(QR_ZONE.y), su2pxX(QR_ZONE.size));

  // tasks + bubbles
  layout.tasks.forEach((task, ti) => {
    const y = 460 + ti * 74;
    const prompt = task.prompt.length > 48 ? task.prompt.slice(0, 46) + "…" : task.prompt;
    ctx.fillStyle = "#111";
    ctx.font = "17px Arial, sans-serif";
    ctx.fillText(`${ti + 1}. ${prompt}`, su2pxX(60), su2pxY(y));
    const row = layout.bubbles.filter((b) => b.taskIndex === ti);
    row.forEach((b, pos) => {
      const px = su2pxX(b.x), py = su2pxY(b.y), pr = su2pxX(b.r);
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#111";
      ctx.stroke();
      ctx.font = "12px Arial";
      ctx.fillStyle = "#777";
      ctx.fillText(["A", "B", "C", "D"][pos], px - 4, py + pr + 16);
      const chosen = opts.answers.get(ti);
      if (chosen !== undefined && pos === chosen) {
        ctx.beginPath();
        ctx.arc(px + (rnd() - 0.5) * 4, py + (rnd() - 0.5) * 4, pr * (0.62 + rnd() * 0.18), 0, Math.PI * 2);
        ctx.fillStyle = "#1a1a2a";
        ctx.fill();
      }
    });
  });

  // open answer box + squiggle
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 2;
  ctx.strokeRect(su2pxX(90), su2pxY(SU_Y - 230), su2pxX(820), su2pxX(150));
  ctx.font = "12px Arial";
  ctx.fillStyle = "#666";
  ctx.fillText("Дәлел: сөйлем № ____", su2pxX(100), su2pxY(SU_Y - 205));
  ctx.strokeStyle = "#223";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  let sx = su2pxX(110); const sy = su2pxY(SU_Y - 155);
  ctx.moveTo(sx, sy);
  while (sx < su2pxX(880)) {
    sx += 14 + rnd() * 12;
    ctx.lineTo(sx, sy + Math.sin(sx * 0.4) * 6 + (rnd() - 0.5) * 5);
  }
  ctx.stroke();

  ctx.restore();

  // perturbations
  if (opts.variant === "shadow") {
    const grad = ctx.createLinearGradient(0, 0, PAGE_W, PAGE_H);
    grad.addColorStop(0, "rgba(60,50,30,0.30)");
    grad.addColorStop(0.55, "rgba(60,50,30,0.03)");
    grad.addColorStop(1, "rgba(60,50,30,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  }
  if (opts.variant === "noisy") {
    const img = ctx.getImageData(0, 0, PAGE_W, PAGE_H);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (rnd() - 0.5) * 44;
      img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
      img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n));
      img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n));
    }
    ctx.putImageData(img, 0, 0);
    ctx.fillStyle = "rgba(40,30,10,0.2)";
    ctx.beginPath();
    ctx.ellipse(PAGE_W * 0.3, PAGE_H * 0.72, 64, 26, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas, layout };
}

// ---------------------------------------------------------------- scoring a scanned sheet

/** Convert OMR bubble reads into a scored Attempt (deterministic, anti-copy aware). */
export function scoreSheet(pack: Pack, pseudo: string, reads: BubbleRead[]): Attempt {
  const layout = buildSheetLayout(pack, pseudo);
  const results: TaskResult[] = layout.tasks.map((task, ti) => {
    if (task.kind === "mcq" && task.options) {
      const marked = reads.filter((r) => r.taskIndex === ti && r.mark === "marked");
      if (marked.length !== 1) {
        return { taskId: task.id, skill: task.skill, correct: false, ladderUsed: false, selfCorrected: false, evidencePicked: [] };
      }
      const opts = shuffledOrder(task.options, `${layout.seed}:${task.id}`);
      const chosen = opts[marked[0].optionPos];
      const correct = chosen?.correct === true;
      return {
        taskId: task.id, skill: task.skill, correct,
        trapId: correct ? undefined : chosen?.trapId,
        ladderUsed: false, selfCorrected: false, evidencePicked: [],
      };
    }
    // open tasks → teacher confirms rubric 0/1/2 (never AI in the loop alone)
    return { taskId: task.id, skill: task.skill, correct: false, ladderUsed: false, selfCorrected: false, evidencePicked: [] };
  });
  void sheetKey;
  return { id: uid("att"), pseudo, packId: pack.id, results, source: "paper", ts: Date.now() };
}

// ---------------------------------------------------------------- dev debug hook
/** Round-trip self-test: draw a QR, decode it back. Exposed on window for debugging. */
export function debugQrRoundtrip(): boolean {
  const canvas = document.createElement("canvas");
  canvas.width = 300; canvas.height = 300;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 300, 300);
  const ok = drawQr(ctx, "hello-tusin", 40, 40, 220);
  const img = ctx.getImageData(0, 0, 300, 300);
  try {
    const res = jsQR(img.data, 300, 300);
    console.log("[tusin] jsQR result:", res?.data ?? null);
    return ok && res?.data === "hello-tusin";
  } catch (e) {
    console.error("[tusin] jsQR error", e);
    return false;
  }
}
if (typeof window !== "undefined") {
  (window as unknown as Record<string, unknown>).__tusinDebugQr = debugQrRoundtrip;
}

/** Full synthetic-scan self-test with diagnostics. */
export function debugScanRoundtrip(): Record<string, unknown> {
  // minimal fake pack for the debug
  const fakeTasks = Array.from({ length: 4 }, (_, i) => ({
    id: `dbg${i}`, skill: "find" as const, tags: [], kind: "mcq" as const,
    prompt: `Вопрос ${i + 1}?`,
    options: ["A", "B", "C", "D"].map((id, j) => ({ id: id as "A", text: `вариант ${id}`, correct: j === 0 })),
    evidenceSentenceIds: [1],
    ladder: [{ text: "r1" }, { text: "r2" }, { text: "r3" }],
    difficulty: 900,
  }));
  const pack = {
    id: "dbg-pack", plotId: "dbg", lang: "ru" as const, title: "Debug", genre: "notice" as const,
    sentences: [], tasks: fakeTasks, glossary: [],
    meta: { author: "human" as const, reviewStatus: "draft" as const, readingLevel: 7 as const, words: 10, track: "education" as const, license: "debug" },
  };
  const { canvas, layout } = generateSyntheticScan(pack as never, "Бүркіт-1", "dbg-cls", {
    seed: "dbg-clean", variant: "clean",
    answers: new Map([[0, 0], [1, 1], [2, 0], [3, 2]]),
  });
  const ctx = canvas.getContext("2d")!;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const res = readSheet(img, layout);
  const gray = toGray(img.data, canvas.width, canvas.height);
  const thr = otsu(gray);
  // direct QR decode attempts over a grid of regions — diagnostics
  let directQr: string | null = null;
  for (let cy = 100; cy <= 340 && !directQr; cy += 40) {
    for (let cxx = 600; cxx <= 1050 && !directQr; cxx += 50) {
      const size = 320;
      const x0 = Math.max(0, cxx - size / 2), y0 = Math.max(0, cy - size / 2);
      const region = new Uint8ClampedArray(size * size * 4);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const si = ((y0 + y) * canvas.width + (x0 + x)) * 4;
          const di = (y * size + x) * 4;
          region[di] = img.data[si]; region[di + 1] = img.data[si + 1];
          region[di + 2] = img.data[si + 2]; region[di + 3] = 255;
        }
      }
      try {
        const r = jsQR(region, size, size);
        if (r?.data) directQr = `${r.data} @(${cxx},${cy})`;
      } catch { /* next */ }
    }
  }
  console.log("[tusin] scan debug:", {
    ok: res.ok, error: res.error, pseudo: res.pseudo, thr, directQr,
    bubbles: res.bubbles.map((b) => `${b.taskIndex}:${b.optionPos}=${b.mark.slice(0, 4)}(${b.ink.toFixed(2)})`),
  });
  const bubbleDetail = res.bubbles.map((b) => `${b.taskIndex}:${b.optionPos}=${b.mark.slice(0, 4)}(${b.ink.toFixed(2)})`).join(" | ");
  // fiducial diagnostics: re-run detection and report centroids
  const bin = new Uint8Array(canvas.width * canvas.height);
  for (let i = 0; i < bin.length; i++) bin[i] = gray[i] < thr ? 1 : 0;
  const cw = Math.floor(canvas.width / 4), chh = Math.floor(canvas.height / 4);
  const fids = {
    TL: largestBlobCentroid(bin, canvas.width, canvas.height, 0, 0, cw, chh),
    TR: largestBlobCentroid(bin, canvas.width, canvas.height, canvas.width - cw, 0, canvas.width, chh),
    BL: largestBlobCentroid(bin, canvas.width, canvas.height, 0, canvas.height - chh, cw, canvas.height),
    BR: largestBlobCentroid(bin, canvas.width, canvas.height, canvas.width - cw, canvas.height - chh, canvas.width, canvas.height),
  };
  const fidDetail = Object.entries(fids).map(([k, v]) => `${k}:(${v ? Math.round(v.cx) + "," + Math.round(v.cy) + " a" + v.area : "none"})`).join(" ");
  console.log("[tusin] fiducials:", fidDetail, "expected ~TL(59,59) TR(1180,59) BL(59,1694) BR(1180,1694)");
  return { ok: res.ok, pseudo: res.pseudo, error: res.error, confidence: res.confidence, nBubbles: res.bubbles.length, directQr, bubbleDetail, fidDetail };
}
if (typeof window !== "undefined") {
  (window as unknown as Record<string, unknown>).__tusinDebugScan = debugScanRoundtrip;
}
