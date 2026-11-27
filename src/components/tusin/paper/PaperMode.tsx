"use client";
// Paper loop «Парақ»: pack → printable A4 sheet (QR pseudonym, corner fiducials,
// bubbles, anti-copy shuffle, NO key on the student sheet) → teacher key page
// → scanner (built-in synthetic samples + real photo upload) → results into Пульс.
// QR is a REAL code: printed via canvas, decoded back by jsQR — a true round-trip.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTusin, allPacks } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import { packsForLang } from "@/lib/tusin/content/bank";
import { buildSheetLayout, sheetKey, qrPayload, FIDUCIALS, type SheetLayout } from "@/lib/tusin/sheet";
import { generateSyntheticScan, readSheet, scoreSheet, drawQr, qrMatrix, type OmrResult } from "@/lib/tusin/omr";
import { generatePseudonyms, hashString, seededRandom } from "@/lib/tusin/engine";
import type { Attempt, Pack } from "@/lib/tusin/types";
import { SKILL_LABELS } from "@/lib/tusin/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Printer, KeyRound, ScanLine, Upload, CheckCircle2, AlertTriangle, Trash2, QrCode } from "lucide-react";

// ------------------------------------------------ printable sheet (DOM + print CSS)

function SheetPrint({ pack, pseudo, classId }: { pack: Pack; pseudo: string; classId: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layout: SheetLayout = useMemo(() => buildSheetLayout(pack, pseudo), [pack, pseudo]);
  const key = useMemo(() => sheetKey(layout), [layout]);

  useEffect(() => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const m = qrMatrix(qrPayload(pseudo, classId));
    if (!m) return;
    const px = 128;
    canvasRef.current.width = px;
    canvasRef.current.height = px;
    const cell = px / m.size;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = "#000";
    for (let r = 0; r < m.size; r++) {
      for (let c = 0; c < m.size; c++) {
        if (m.get(r, c)) ctx.fillRect(c * cell, r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }, [pseudo, classId]);

  const fidStyle = (f: { x: number; y: number; size: number }) => ({
    left: `${f.x / 10}%`,
    top: `${(f.y / 1414) * 100}%`,
    width: `${f.size / 10}%`,
    aspectRatio: "1 / 1",
  });

  return (
    <div className="print-sheet bg-white text-black mx-auto w-full max-w-[210mm] p-[10mm] relative shadow-sm" style={{ fontFamily: "Arial, sans-serif" }}>
      {/* corner fiducials */}
      <div className="fiducial absolute" style={fidStyle(FIDUCIALS.TL)} aria-hidden />
      <div className="fiducial absolute" style={fidStyle(FIDUCIALS.TR)} aria-hidden />
      <div className="fiducial absolute" style={fidStyle(FIDUCIALS.BL)} aria-hidden />
      <div className="fiducial absolute" style={{ ...fidStyle(FIDUCIALS.BR) }} aria-hidden />

      {/* QR — absolutely placed at QR_ZONE so a printed sheet photographs back
          into the OMR exactly like the synthetic scan (true geometry parity) */}
      <div className="absolute" style={{ left: "72%", top: "4%", width: "18%" }} aria-hidden={false}>
        <canvas ref={canvasRef} className="w-full h-auto" aria-label={`QR ${pseudo}`} />
      </div>
      <div className="pl-8 pr-[22%] pt-2">
        <p className="font-bold text-[15px]">Түсін · Парақ</p>
        <p className="text-[9px] text-neutral-600">Қағаз бен қалам — ең сенімді технология</p>
        <p className="font-bold text-[12px] mt-2 max-w-[110mm] leading-snug">{pack.title}</p>
        <p className="text-[10px] mt-1">{pseudo}</p>
      </div>

      <div className="mt-3 border-t border-neutral-400 pt-2">
        <p className="text-[8px] text-neutral-600 leading-relaxed">
          {pack.lang === "kk"
            ? "Тапсырма реті араластырылған — көршінің парағы сенікіне ұқсамайды. Жауапты таңдау алдында дәлел сөйлемін өзің таб."
            : "Порядок заданий перемешан — лист соседа не похож на твой. Прежде чем выбрать ответ, найди предложение-доказательство."}
        </p>
      </div>

      {/* tasks */}
      <div className="mt-3 space-y-3">
        {layout.tasks.map((task, ti) => {
          const rowBubbles = layout.bubbles.filter((b) => b.taskIndex === ti);
          const opts = task.options ?? [];
          const displayOpts = rowBubbles.map((b) => opts.find((o) => o.id === b.optionId)!).filter(Boolean);
          return (
            <div key={task.id}>
              <p className="text-[11px] font-semibold leading-snug">
                {ti + 1}. {task.prompt}
              </p>
              {displayOpts.length > 0 ? (
                <div className="mt-1 flex flex-wrap gap-x-6 gap-y-1 items-center">
                  {displayOpts.map((o, pos) => {
                    const b = rowBubbles[pos];
                    return (
                      <div key={o.id} className="flex items-center gap-1.5" style={{ marginLeft: pos === 0 ? 0 : 0 }}>
                        <span className="bubble inline-block rounded-full border-[1.4px] border-black bg-white"
                          style={{ width: "4.2mm", height: "4.2mm" }}
                          data-task={ti} data-pos={pos}
                          aria-label={`${ti + 1} ${"ABCD"[pos]}`} />
                        <span className="text-[9.5px] max-w-[75mm] leading-tight">{o.text}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-1 border border-black h-[22mm] w-full">
                  <p className="text-[8px] text-neutral-500 p-1">
                    {pack.lang === "kk" ? "Дәлел: сөйлем № ____ және өз сөзіңмен" : "Доказательство: предложение № ____ и своими словами"}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 border-t border-neutral-300 pt-1 flex justify-between text-[7.5px] text-neutral-500">
        <span>TÜSIN · Órleu Hack 2026</span>
        <span>{pseudo}</span>
      </div>

      {/* data attributes for OMR geometry (hidden from the child, used by tests) */}
      <span className="hidden" data-sheet-key={JSON.stringify([...key.entries()])} aria-hidden />
    </div>
  );
}

// ------------------------------------------------ teacher key (separate page)

function TeacherKey({ pack, pseudos }: { pack: Pack; pseudos: string[] }) {
  const rows = pseudos.slice(0, 40);
  return (
    <div className="print-sheet bg-white text-black mx-auto w-full max-w-[210mm] p-[12mm] shadow-sm" style={{ fontFamily: "Arial, sans-serif" }}>
      <p className="font-bold text-[14px]">КЛЮЧ УЧИТЕЛЯ — не показывайте ученикам</p>
      <p className="text-[10px] text-neutral-600 mt-1">{pack.title} · {pseudos.length} {pseudos.length > 1 ? "листов" : "лист"}</p>
      <table className="mt-3 w-full text-[10px] border-collapse">
        <thead>
          <tr>
            <th className="border border-neutral-400 p-1 text-left">Псевдоним</th>
            {pack.tasks.slice(0, 6).map((task, i) => (
              <th key={task.id} className="border border-neutral-400 p-1 w-10">№{i + 1}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((pseudo) => {
            const layout = buildSheetLayout(pack, pseudo);
            const key = sheetKey(layout);
            return (
              <tr key={pseudo}>
                <td className="border border-neutral-400 p-1">{pseudo}</td>
                {pack.tasks.slice(0, 6).map((task, i) => {
                  const ti = layout.tasks.findIndex((x) => x.id === task.id);
                  return <td key={task.id} className="border border-neutral-400 p-1 text-center font-bold">{key.get(ti) ?? "—"}</td>;
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-[8px] text-neutral-500">
        Anti-copy: порядок заданий и вариантов у каждого ученика свой (seed из QR). Соседи не могут списать.
      </p>
    </div>
  );
}

// ------------------------------------------------ scanner

type ScanOutcome =
  | { kind: "idle" }
  | { kind: "processing" }
  | { kind: "error"; message: string }
  | { kind: "result"; omr: OmrResult; layout: SheetLayout; preview: string; pseudo: string; openTasks: number[] };

function Scanner({ pack, classId, pseudos, onAttempt }: {
  pack: Pack; classId: string; pseudos: string[]; onAttempt: (a: Attempt) => void;
}) {
  const lang = useTusin((s) => s.lang);
  const d = t(lang);
  const { toast } = useToast();
  const [outcome, setOutcome] = useState<ScanOutcome>({ kind: "idle" });
  const [purgeLog, setPurgeLog] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const processCanvas = useCallback((canvas: HTMLCanvasElement, layout: SheetLayout) => {
    const ctx = canvas.getContext("2d")!;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const omr = readSheet(img, layout);
    if (!omr.ok) {
      setOutcome({
        kind: "error",
        message: omr.error === "too_dark" ? d.scanRetake
          : omr.error === "no_fiducials" ? (lang === "kk" ? "Маркерлер табылмады — парақ түгел және түзу түсірілсін." : "Маркеры не найдены — снимите лист целиком и ровнее.")
          : "QR not found",
      });
      return;
    }
    const pseudo = omr.pseudo ?? pseudos[0];
    const pseudoLayout = buildSheetLayout(pack, pseudo);
    // re-read with the correct per-pseudo layout (shuffle differs per sheet!)
    const omr2 = readSheet(img, pseudoLayout);
    const openTasks = pseudoLayout.tasks
      .map((task, ti) => ({ task, ti }))
      .filter((x) => x.task.kind !== "mcq")
      .map((x) => x.ti);
    setOutcome({
      kind: "result",
      omr: omr2.ok ? omr2 : omr,
      layout: pseudoLayout,
      preview: canvas.toDataURL("image/jpeg", 0.55),
      pseudo,
      openTasks,
    });
  }, [pack, pseudos, d, lang]);

  const runSample = useCallback((variant: "clean" | "shadow" | "noisy") => {
    setOutcome({ kind: "processing" });
    setTimeout(() => {
      const pseudo = pseudos[0]; // deterministic demo: layout always matches the scan
      const rnd = seededRandom(hashString(`${pseudo}:${variant}:${Date.now() % 100000}`) >>> 0);
      // a realistic filled sheet: ~55-75% correct with trap-influenced errors
      const layout = buildSheetLayout(pack, pseudo);
      const answers = new Map<number, number>();
      layout.tasks.forEach((task, ti) => {
        if (!task.options) return;
        const opts = task.options;
        const correctPos = opts.findIndex((o) => o.correct);
        const pCorrect = task.skill === "evaluate" ? 0.45 : 0.65;
        const displayOpts = layout.bubbles.filter((b) => b.taskIndex === ti).map((b) => opts.find((o) => o.id === b.optionId)!);
        const displayCorrect = displayOpts.findIndex((o) => o?.correct);
        if (rnd() < pCorrect) answers.set(ti, displayCorrect);
        else {
          const wrongs = displayOpts.map((o, i) => ({ i, trap: o?.trapId })).filter((x) => x.i !== displayCorrect);
          answers.set(ti, wrongs[Math.floor(rnd() * wrongs.length)]?.i ?? 0);
        }
        void correctPos;
      });
      const { canvas } = generateSyntheticScan(pack, pseudo, classId, { seed: `${pseudo}-${variant}`, variant, answers });
      processCanvas(canvas, layout);
    }, 60);
  }, [pack, pseudos, classId, processCanvas]);

  async function onUpload(file: File) {
    setOutcome({ kind: "processing" });
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    const scale = Math.min(1.6, 1600 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    processCanvas(canvas, buildSheetLayout(pack, pseudos[0]));
  }

  function confirm() {
    if (outcome.kind !== "result") return;
    const attempt = scoreSheet(pack, outcome.pseudo, outcome.omr.bubbles);
    onAttempt(attempt);
    setPurgeLog((l) => [`${new Date().toLocaleTimeString()} · ${outcome.pseudo} · ${d.photosPurged}`, ...l].slice(0, 6));
    setOutcome({ kind: "idle" });
    toast({ title: d.scanResult, description: `${outcome.pseudo} → ${d.heatmap}` });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" className="gap-1" onClick={() => runSample("clean")}>
          <ScanLine className="h-4 w-4" /> {d.scanSample1}
        </Button>
        <Button variant="outline" size="sm" className="gap-1" onClick={() => runSample("shadow")}>
          <ScanLine className="h-4 w-4" /> {d.scanSample2}
        </Button>
        <Button variant="outline" size="sm" className="gap-1" onClick={() => runSample("noisy")}>
          <ScanLine className="h-4 w-4" /> {d.scanSample3}
        </Button>
        <input
          ref={fileRef} type="file" accept="image/*" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(f); }}
          aria-label={d.scanUpload}
        />
        <Button size="sm" className="gap-1" onClick={() => fileRef.current?.click()}>
          <Upload className="h-4 w-4" /> {d.scanUpload}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        <Badge variant="outline" className="gap-1"><QrCode className="h-3 w-3" /> {d.qrBadge}</Badge>
        <Badge variant="outline">{d.omrBadge}</Badge>
      </div>

      {outcome.kind === "processing" && (
        <p className="text-sm text-muted-foreground animate-pulse py-8 text-center">{d.scanProcessing}</p>
      )}

      {outcome.kind === "error" && (
        <Card className="border-destructive/40"><CardContent className="p-4 flex items-center gap-2 text-sm">
          <AlertTriangle className="h-4 w-4 text-destructive shrink-0" /> {outcome.message}
        </CardContent></Card>
      )}

      {outcome.kind === "result" && (
        <Card className="border-2">
          <CardContent className="p-4 grid md:grid-cols-2 gap-4">
            <div>
              <img src={outcome.preview} alt={`scan ${outcome.pseudo}`} className="rounded border w-full" />
            </div>
            <div className="space-y-3">
              <div>
                <p className="font-display font-bold text-lg">{outcome.pseudo}</p>
                <p className="text-xs text-muted-foreground">
                  {d.qrBadge}: {outcome.omr.pseudo ? "✓ jsQR" : "— " + (lang === "kk" ? "мұғалім таңдады" : "учитель выбрал")}
                  {" · confidence "}{Math.round(outcome.omr.confidence * 100)}%
                </p>
              </div>
              <div className="space-y-1.5">
                {outcome.layout.tasks.map((task, ti) => {
                  const ans = outcome.omr.answers.get(ti);
                  const row = outcome.omr.bubbles.filter((b) => b.taskIndex === ti);
                  return (
                    <div key={task.id} className="flex items-center gap-2 text-sm">
                      <span className="w-5 text-muted-foreground">{ti + 1}</span>
                      <span className="w-16 text-xs text-muted-foreground">{SKILL_LABELS[lang][task.skill]}</span>
                      <span className="flex gap-1">
                        {row.map((b) => (
                          <span
                            key={b.optionPos}
                            className={`inline-grid place-items-center w-6 h-6 rounded-full border text-[10px] font-bold ${
                              b.mark === "marked" ? "bg-seal text-primary-foreground border-seal"
                                : b.mark === "ambiguous" ? "border-dashed border-seal text-seal"
                                : "border-border text-muted-foreground"
                            }`}
                          >
                            {"ABCD"[b.optionPos]}
                          </span>
                        ))}
                        {row.length === 0 && (
                          <span className="text-xs text-muted-foreground italic">{d.scanOpenAnswers}</span>
                        )}
                      </span>
                      {ans === -1 && <Badge variant="outline" className="text-[10px]">?</Badge>}
                    </div>
                  );
                })}
              </div>
              {outcome.openTasks.length > 0 && (
                <p className="text-xs text-muted-foreground bg-muted rounded p-2">
                  {d.scanOpenAnswers}: {outcome.openTasks.map((ti) => ti + 1).join(", ")} → 0 / 1 / 2
                </p>
              )}
              <div className="flex gap-2">
                <Button onClick={confirm} className="gap-1 flex-1"><CheckCircle2 className="h-4 w-4" /> {d.scanConfirm}</Button>
                <Button variant="outline" onClick={() => setOutcome({ kind: "idle" })}>{d.scanRetake.split("—")[0].trim()}</Button>
              </div>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1"><Trash2 className="h-3 w-3" /> {d.photosPurgedLog}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {purgeLog.length > 0 && (
        <div className="text-[11px] text-muted-foreground">
          {purgeLog.map((l, i) => <p key={i}>{l}</p>)}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------ PaperMode main

export function PaperMode() {
  const lang = useTusin((s) => s.lang);
  const classes = useTusin((s) => s.classes);
  const activeClassId = useTusin((s) => s.activeClassId);
  const customPacks = useTusin((s) => s.customPacks);
  const classAttempts = useTusin((s) => s.classAttempts);
  const pushClassAttempt = useTusin((s) => s.actions.pushClassAttempt);
  const createClass = useTusin((s) => s.actions.createClass);
  const d = t(lang);
  const [packId, setPackId] = useState<string>("");
  const [studentIdx, setStudentIdx] = useState(0);
  const [printTarget, setPrintTarget] = useState<"sheet" | "all" | "key" | null>(null);

  function doPrint(target: "sheet" | "all" | "key") {
    setPrintTarget(target);
    setTimeout(() => {
      window.print();
      setTimeout(() => setPrintTarget(null), 400);
    }, 80);
  }

  const cls = classes.find((c) => c.id === activeClassId) ?? null;
  const classId = cls?.id ?? "demo-class";
  const pseudos = cls?.pseudonyms ?? generatePseudonyms(8);
  const contentLang = cls?.lang ?? (lang === "kk" ? "kk" : "ru");
  const packs = [...packsForLang(contentLang), ...customPacks.filter((p) => p.lang === contentLang)];
  const pack = allPacks(customPacks).find((p) => p.id === packId) ?? packs[0];

  if (!pack) return <p className="text-muted-foreground">{d.noData}</p>;

  const attemptCount = cls ? (classAttempts[cls.id] ?? []).length : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl">{d.paperTitle}</h1>
          <p className="text-sm text-muted-foreground">
            {cls ? `${cls.name} · ${cls.pseudonyms.length} ${d.students}` : (lang === "kk" ? "Сынып таңдалмағы — «Пульс» бетінде құрыңыз" : "Класс не выбран — создайте его в «Пульс»")}
            {attemptCount > 0 ? ` · ${attemptCount} × ${d.heatmap.toLowerCase()}` : ""}
          </p>
        </div>
        <Select value={pack.id} onValueChange={setPackId}>
          <SelectTrigger className="w-64" aria-label={d.paperStep1}><SelectValue /></SelectTrigger>
          <SelectContent>
            {packs.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* STEP 1+2: print sheets */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display font-bold text-lg flex items-center gap-2"><Printer className="h-5 w-5 text-seal" /> {d.paperStep2}</p>
            <div className="flex flex-wrap gap-2">
              <Select value={String(studentIdx)} onValueChange={(v) => setStudentIdx(Number(v))}>
                <SelectTrigger className="w-44" aria-label={d.sheetStudent}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {pseudos.slice(0, 40).map((p, i) => (
                    <SelectItem key={p} value={String(i)}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={() => doPrint("sheet")} className="gap-1">
                <Printer className="h-4 w-4" /> {d.printSheet}
              </Button>
              <Button variant="outline" onClick={() => doPrint("all")} className="gap-1">
                <Printer className="h-4 w-4" /> {d.printAll} (≤8)
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{d.printNote} {d.antiCopy}.</p>

          <div className="border rounded-lg bg-paper-deep/40 overflow-x-auto">
            <div className="origin-top-left scale-[0.62] w-[162%]">
              <SheetPrint pack={pack} pseudo={pseudos[studentIdx]} classId={classId} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* STEP 3: teacher key */}
      <Card>
        <CardContent className="p-5 space-y-3">
          <p className="font-display font-bold text-lg flex items-center gap-2"><KeyRound className="h-5 w-5 text-seal" /> {d.paperStep3}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => doPrint("key")} className="gap-1">
              <Printer className="h-4 w-4" /> {d.printKey}
            </Button>
          </div>
          <div className="border rounded-lg bg-paper-deep/40 overflow-x-auto">
            <div className="origin-top-left scale-[0.62] w-[162%]">
              <TeacherKey pack={pack} pseudos={(cls ? cls.pseudonyms : pseudos).slice(0, 12)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* STEP 4: scanner */}
      <Card>
        <CardContent className="p-5 space-y-3">
          <p className="font-display font-bold text-lg flex items-center gap-2"><ScanLine className="h-5 w-5 text-seal" /> {d.paperStep4} · {d.scanTitle}</p>
          {!cls ? (
            <p className="text-sm text-muted-foreground">
              {lang === "kk" ? "Нәтижелер демо-сыныпқа жазылады." : "Результаты будут записаны в демо-класс."}
              <Button size="sm" variant="outline" className="ml-2"
                onClick={() => createClass("Демо 8б", (lang === "kk" ? "kk" : "ru") as "kk" | "ru", "Astana", generatePseudonyms(8))}
              >
                {d.createClass}
              </Button>
            </p>
          ) : null}
          <Scanner
            pack={pack}
            classId={classId}
            pseudos={cls ? cls.pseudonyms : pseudos}
            onAttempt={(a) => pushClassAttempt(classId, a)}
          />
        </CardContent>
      </Card>

      {/* THE print root — the only thing the printer sees */}
      <div className="print-root" aria-hidden>
        {printTarget === "sheet" && <SheetPrint pack={pack} pseudo={pseudos[studentIdx]} classId={classId} />}
        {printTarget === "all" && pseudos.slice(0, 8).map((pseudo) => (
          <SheetPrint key={pseudo} pack={pack} pseudo={pseudo} classId={classId} />
        ))}
        {printTarget === "key" && <TeacherKey pack={pack} pseudos={cls ? cls.pseudonyms : pseudos} />}
      </div>
    </div>
  );
}