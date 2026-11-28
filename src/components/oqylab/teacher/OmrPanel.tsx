"use client";

// ============================================================
// OmrPanel — the OMR demo station (paper-mode grading):
//   a synthetic A4 sheet (deterministic renderer — blank /
//   clean / pencil / rotated+shadow) is blitted to a canvas,
//   then «как будто сфотографировали» runs the FULL offline
//   reader (fiducials → corner quad → bubble grid → adaptive
//   threshold) and scores against the demo key. Per-question
//   verdicts + confidence bars + a heat strip. Privacy: the
//   raw photo never persists — every read appends to the
//   purge log immediately after the check.
// ============================================================

import { useEffect, useRef, useState } from "react";
import { tri, type Lang } from "@/lib/oqylab/schema";
import { useOqyLab } from "@/lib/oqylab/store";
import {
  renderSheet,
  readSheet,
  scoreSheet,
  demoKey,
  makePurgeLog,
  formatPurge,
  type BubbleMark,
  type GrayImage,
  type PurgeEntry,
  type ReadResult,
  type ScanOptions,
  type SheetScore,
} from "@/lib/oqylab/omr";
import { OMR_STRINGS } from "@/lib/oqylab/teacherx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Camera,
  CheckCircle2,
  FileText,
  Pencil,
  RotateCcw,
  RotateCw,
  ScanLine,
  ShieldCheck,
} from "lucide-react";

// ---------- sheet variants (all deterministic) ----------

type SheetKind = "blank" | "sample1" | "sample2" | "sample3";

/** Deterministic demo key — the same one the samples are filled with. */
const KEY = demoKey(2026);

const EMPTY_ANSWERS: ScanOptions["answers"] = Array.from(
  { length: KEY.length },
  () => "empty"
);

function renderKind(kind: SheetKind): GrayImage {
  switch (kind) {
    case "blank":
      return renderSheet({ seed: 7, answers: EMPTY_ANSWERS });
    case "sample1":
      return renderSheet({ seed: 21, answers: KEY, rotationDeg: 0, noise: 0.05 });
    case "sample2":
      return renderSheet({ seed: 22, answers: KEY, pencil: true, noise: 0.08 });
    case "sample3":
      return renderSheet({
        seed: 23,
        answers: KEY,
        rotationDeg: 7,
        shadowSide: "right",
        noise: 0.1,
      });
  }
}

/** Blit a GrayImage onto a 2D context: r=g=b=value, alpha 255. */
function drawGray(ctx: CanvasRenderingContext2D, img: GrayImage): void {
  const imageData = ctx.createImageData(img.w, img.h);
  const px = imageData.data;
  for (let i = 0; i < img.data.length; i++) {
    const v = img.data[i];
    const o = i * 4;
    px[o] = v;
    px[o + 1] = v;
    px[o + 2] = v;
    px[o + 3] = 255;
  }
  ctx.putImageData(imageData, 0, 0);
}

// ---------- chip styling (static classes — Tailwind compiles these) ----------

function markLabel(s: Record<string, string>, mark: BubbleMark): string {
  if (mark === "empty") return s.blankAns;
  if (mark === "double") return s.double;
  if (mark === "ambiguous") return s.ambiguous;
  if (mark === null) return "—";
  return mark;
}

function markClass(mark: BubbleMark): string {
  if (mark === "A" || mark === "B" || mark === "C" || mark === "D")
    return "border-2 border-ink font-code font-bold";
  if (mark === "double") return "border-2 border-plum text-plum";
  if (mark === "ambiguous") return "border-2 border-amber-ink text-amber-ink";
  return "text-ink-faint"; // empty / unread
}

function verdictClass(v: "correct" | "wrong" | "blank"): string {
  if (v === "correct") return "border-2 border-success text-success";
  if (v === "wrong") return "border-2 border-coral text-coral";
  return "border-2 border-border text-ink-faint";
}

function confBarClass(conf: number): string {
  if (conf >= 70) return "bg-success";
  if (conf >= 40) return "bg-amber-ink";
  return "bg-coral";
}

export function OmrPanel() {
  const profile = useOqyLab((s) => s.profile);
  const lang: Lang = profile?.lang ?? "kk";
  const s = OMR_STRINGS[lang];

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const readSeqRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [kind, setKind] = useState<SheetKind>("sample1");
  const [img, setImg] = useState<GrayImage | null>(null);
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<ReadResult | null>(null);
  const [score, setScore] = useState<SheetScore | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [purges, setPurges] = useState<PurgeEntry[]>([]);

  // render the selected synthetic sheet (client only — feeds the canvas)
  useEffect(() => {
    setImg(renderKind(kind));
  }, [kind]);

  // draw the current sheet whenever a new one arrives
  useEffect(() => {
    if (typeof window === "undefined") return; // canvas is a client-only API
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    canvas.width = img.w;
    canvas.height = img.h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawGray(ctx, img);
  }, [img]);

  // drop any pending read on unmount
  useEffect(
    () => () => {
      readSeqRef.current++;
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  const selectKind = (k: SheetKind) => {
    readSeqRef.current++; // switching sheets mid-read cancels the photo
    setKind(k);
    setResult(null);
    setScore(null);
    setReadError(null);
    setReading(false);
  };

  const takePhoto = () => {
    if (!img || reading) return;
    const seq = ++readSeqRef.current;
    setReading(true);
    // let the «reading» state paint before the synchronous reader pass
    timerRef.current = setTimeout(() => {
      if (seq !== readSeqRef.current) return;
      const res = readSheet(img);
      if (!res.ok) {
        setResult(null);
        setScore(null);
        setReadError(res.error ?? "FIDUCIALS_NOT_FOUND");
      } else {
        setReadError(null);
        setResult(res);
        setScore(scoreSheet(res.answers, KEY));
      }
      // privacy: the raw photo is dropped immediately after the check
      setPurges((prev) => [...prev, makePurgeLog(1)]);
      setReading(false);
    }, 30);
  };

  const retake = () => {
    readSeqRef.current++;
    setResult(null);
    setScore(null);
    setReadError(null);
    setReading(false);
  };

  const accuracy =
    score && score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0;
  const ambiguousCount = result
    ? result.answers.filter((a) => a === "ambiguous").length
    : 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2 flex-wrap">
          <ScanLine className="h-4 w-4 text-primary" aria-hidden />
          {s.title}
          <Badge variant="outline" className="border-2 font-code font-normal">
            {s.key}: {KEY.join("")}
          </Badge>
        </CardTitle>
        <p className="text-xs text-muted-foreground">{s.subtitle}</p>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-4 items-start">
          {/* left: the sheet + controls */}
          <div className="space-y-3">
            <div className="rounded-lg border-2 border-ink bg-card p-1.5 max-w-[280px]">
              {img ? (
                <canvas
                  ref={canvasRef}
                  className="w-full h-auto block rounded-sm"
                  aria-label={s.canvasNote}
                />
              ) : (
                <div
                  className="w-full aspect-[210/297] rounded-sm bg-paper-deep flex items-center justify-center"
                  aria-hidden
                >
                  <span className="font-code text-xs text-ink-faint">…</span>
                </div>
              )}
            </div>
            <p className="text-[11px] text-ink-faint font-code">{s.canvasNote}</p>

            <div className="flex flex-wrap gap-2 no-print" role="group" aria-label={s.title}>
              {(
                [
                  ["blank", FileText, s.blank],
                  ["sample1", CheckCircle2, s.sample1],
                  ["sample2", Pencil, s.sample2],
                  ["sample3", RotateCw, s.sample3],
                ] as Array<[SheetKind, typeof FileText, string]>
              ).map(([k, Icon, label]) => (
                <Button
                  key={k}
                  size="sm"
                  variant={kind === k ? "default" : "outline"}
                  className={`btn-hard min-h-11 ${kind === k ? "font-semibold" : "bg-card"}`}
                  aria-pressed={kind === k}
                  onClick={() => selectKind(k)}
                >
                  <Icon className="h-4 w-4 mr-1.5" aria-hidden /> {label}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 no-print">
              <Button
                size="sm"
                className="btn-hard bg-primary text-primary-foreground font-semibold min-h-11"
                onClick={takePhoto}
                disabled={!img || reading}
              >
                <Camera className="h-4 w-4 mr-1.5" aria-hidden /> {s.asIf}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="btn-hard bg-card min-h-11"
                onClick={retake}
                disabled={reading || (!result && !readError)}
              >
                <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden /> {s.retake}
              </Button>
            </div>
          </div>

          {/* right: reader results + purge log */}
          <div className="space-y-3">
            {reading && (
              <p role="status" className="text-sm font-semibold text-ink-soft animate-pulse">
                <ScanLine className="h-4 w-4 inline mr-1.5" aria-hidden />
                {s.running}
              </p>
            )}

            {readError && !reading && (
              <Alert className="border-2 border-coral bg-coral/10 py-2">
                <AlertDescription className="text-sm font-semibold text-coral">
                  {s.readFail}
                  <span className="ml-1.5 font-code text-xs">({readError})</span>
                </AlertDescription>
              </Alert>
            )}

            {result && score && !reading && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-success" aria-hidden /> {s.results}
                  </p>
                  {result.rotationDeg !== undefined && (
                    <Badge variant="outline" className="border-2 font-code">
                      {s.rotation}: {result.rotationDeg.toFixed(1)}°
                    </Badge>
                  )}
                  <Badge className="bg-success text-white font-code">
                    {score.correct}/{score.total} {s.correct}
                  </Badge>
                  <Badge variant="outline" className="border-2 font-code">
                    {s.accuracy}: {accuracy}%
                  </Badge>
                  {ambiguousCount > 0 && (
                    <Badge
                      variant="outline"
                      className="border-2 border-amber-ink text-amber-ink font-code"
                    >
                      {ambiguousCount} {s.ambiguous}
                    </Badge>
                  )}
                </div>

                {/* heat strip — one cell per question */}
                <div
                  className="flex gap-1"
                  role="img"
                  aria-label={`${score.correct}/${score.total} ${s.correct} · ${s.accuracy}: ${accuracy}% · ${ambiguousCount} ${s.ambiguous}`}
                >
                  {result.answers.map((mark, i) => {
                    const cls =
                      mark === "ambiguous"
                        ? "bg-amber-ink"
                        : score.perQuestion[i] === "correct"
                          ? "bg-success"
                          : score.perQuestion[i] === "wrong"
                            ? "bg-coral"
                            : "bg-paper-deep border border-border";
                    return (
                      <div
                        key={i}
                        className={`h-4 flex-1 min-w-0 rounded-sm ${cls}`}
                        title={`${s.question} ${i + 1}`}
                      />
                    );
                  })}
                </div>

                <Separator />

                <div className="max-h-72 overflow-y-auto oqy-scroll space-y-1 pr-1">
                  {result.answers.map((mark, i) => {
                    const verdict = score.perQuestion[i];
                    const conf = Math.round((result.confidence[i] ?? 0) * 100);
                    return (
                      <div
                        key={i}
                        className="flex items-center gap-2 text-sm border-b border-border pb-1"
                      >
                        <span className="font-code text-xs text-ink-faint w-5 shrink-0">
                          {i + 1}
                        </span>
                        <span
                          className="font-code text-xs text-ink-soft w-3.5 shrink-0"
                          title={s.key}
                        >
                          {KEY[i]}
                        </span>
                        <span className="text-ink-faint shrink-0" aria-hidden>
                          →
                        </span>
                        <Badge variant="outline" className={markClass(mark)}>
                          {markLabel(s, mark)}
                        </Badge>
                        <Badge variant="outline" className={verdictClass(verdict)}>
                          {verdict === "correct" ? s.correct : verdict === "wrong" ? s.wrong : s.blankAns}
                        </Badge>
                        <div className="flex-1 min-w-[70px] flex items-center gap-1.5">
                          <div
                            className="h-2 flex-1 rounded-full bg-paper-deep overflow-hidden"
                            role="img"
                            aria-label={`${s.confidence}: ${conf}%`}
                          >
                            <div
                              className={`h-full rounded-full ${confBarClass(conf)}`}
                              style={{ width: `${conf}%` }}
                            />
                          </div>
                          <span className="font-code text-[10px] text-ink-faint w-8 text-right shrink-0">
                            {conf}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* purge log — raw photos never persist */}
            {purges.length > 0 && (
              <div className="rounded-lg border-2 border-success/60 bg-success/10 p-2.5 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden />
                  <span className="text-xs font-bold text-success">{s.purge}</span>
                  <Badge className="bg-success text-white uppercase tracking-wide">
                    {s.privacy}
                  </Badge>
                </div>
                <p className="font-code text-[11px] text-ink-soft">{formatPurge(purges)}</p>
                <p className="font-code text-[10px] text-ink-faint">
                  {new Date(purges[purges.length - 1].purgedAt).toLocaleTimeString(
                    tri(lang, "kk-KZ", "ru-RU", "en-US")
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
