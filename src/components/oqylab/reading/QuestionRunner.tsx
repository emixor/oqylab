"use client";

// ============================================================
// QuestionRunner v2 — the 3-step evidence-first phase machine:
//   trace (Із/Дәлел) → answer (Жауап) → reason (Себеп)
//   with a forced prove-it loop on `guessed` and a 2×2 first-check
//   diagnosis with 4-way targeted feedback (W1).
// Outcomes: full 3 / almost 2 / partial_guess 1 / evidence_only 1 /
// wrong 0, each hint −1 (floor 0). Only the FIRST graded attempt
// feeds θ (outcomeTheta; the store ignores repeats).
// ============================================================

import { useEffect, useMemo, useRef, useState } from "react";
import { pickBi, tri, type Lang, type Outcome, type Question, type Trap } from "@/lib/oqylab/schema";
import type { Strings } from "@/lib/oqylab/i18n";
import { TRAP_NAMES } from "@/lib/oqylab/i18n";
import {
  checkNumeric,
  gradeEvidence,
  maxEvidenceGroupSize,
  parseNumericAnswer,
  shuffleDeterministic,
} from "@/lib/oqylab/engine";
import type { QSession } from "@/lib/oqylab/store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  CheckCircle2,
  ChevronRight,
  Ghost,
  HelpCircle,
  Lightbulb,
  SkipForward,
  Sparkles,
  XCircle,
} from "lucide-react";

export interface QDoneResult {
  outcome: Outcome;
  outcomeTheta: Outcome;
  evidenceOk: number;
  reasonOk?: boolean;
  confidence?: number;
  hints: number;
  withHelp: boolean;
  answer?: string;
  trap?: Trap;
}

interface Props {
  question: Question;
  packId: string;
  lang: Lang;
  d: Strings;
  phase: string;
  selected: string[];
  answer: string | null;
  confidence: 1 | 2 | 3 | null;
  reason: string | null;
  reasonDeferred: boolean;
  wrongOptions: string[];
  hintsUsed: number;
  evidenceRevealed: boolean;
  firstCheck: { answerCorrect: boolean; evidenceOk: 0 | 1 | 2; diagnosis: string } | null;
  diagnostic?: boolean;
  outcome: Outcome | null;
  onPatch: (patch: Partial<QSession>) => void;
  onDone: (r: QDoneResult) => void;
  onNext: () => void;
  isLast: boolean;
}

type Phase = "trace" | "answer" | "reason" | "prove" | "done";

export function QuestionRunner(p: Props) {
  const { question: q, d, lang } = p;
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackKind, setFeedbackKind] = useState<"ok" | "warn" | "bad" | null>(null);
  const [trapShown, setTrapShown] = useState<{ trap: Trap; why: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [floatPoints, setFloatPoints] = useState<number | null>(null);
  const [openCheck, setOpenCheck] = useState<"idle" | "ai" | "self">("idle");
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [revealedKey, setRevealedKey] = useState(false);
  // AI Socratic hints (W6): fetched per step, bank hints remain the ladder
  const [aiHints, setAiHints] = useState<string[]>([]);
  const aiAbortRef = useRef<AbortController | null>(null);

  useEffect(() => () => aiAbortRef.current?.abort(), []);

  const phase = p.phase as Phase;
  const accepted = q.acceptedEvidenceSets ?? [];
  const maxGroup = accepted.length ? maxEvidenceGroupSize(accepted) : 99;

  const shuffledOptions = useMemo(
    () => (q.options ? shuffleDeterministic(q.options, `${p.packId}/${q.id}`) : []),
    [q.options, p.packId, q.id]
  );
  const shuffledReason = useMemo(
    () => (q.reason ? shuffleDeterministic(q.reason.options, `${p.packId}/${q.id}/reason`) : []),
    [q.reason, p.packId, q.id]
  );

  const gradeSel = (sel: string[]): { ok: 0 | 1 | 2; verdict: string } => {
    if (accepted.length === 0) return { ok: 2, verdict: "correct" };
    const g = gradeEvidence(sel, accepted);
    return { ok: g.ok, verdict: g.verdict };
  };

  const answerIsCorrect = (ans: string | null): boolean => {
    if (ans === null) return false;
    if (q.kind === "choice" || q.kind === "check") return ans === q.correct;
    if (q.kind === "numeric" && q.numeric)
      return checkNumeric(ans, q.numeric.value, q.numeric.tolerance);
    return false;
  };

  const setPhase = (ph: Phase) => p.onPatch({ phase: ph });
  const finish = (pathOutcome: Outcome, extra?: Partial<QDoneResult>) => {
    const fc = p.firstCheck;
    let outcome = pathOutcome;
    let outcomeTheta = pathOutcome;
    if (fc && !fc.answerCorrect) {
      outcomeTheta = "wrong";
      outcome = pathOutcome === "full" ? "almost" : "wrong";
    } else if (fc && fc.answerCorrect && fc.evidenceOk !== 2) {
      // guessed at first check: the model sees partial_guess (Izden
      // calibration: answer-only moves p 0.30→0.38, i.e. gate 0.25)
      outcomeTheta = "partial_guess";
    }
    const evOk = accepted.length === 0 ? 2 : gradeSel(p.selected).ok;
    p.onPatch({ phase: "done", outcome });
    const pts = Math.max(
      0,
      ({ full: 3, almost: 2, partial_guess: 1, evidence_only: 1, wrong: 0 } as const)[outcome] -
        p.hintsUsed
    );
    setFloatPoints(pts);
    p.onDone({
      outcome,
      outcomeTheta,
      evidenceOk: evOk,
      reasonOk: extra?.reasonOk,
      confidence: p.confidence ?? undefined,
      hints: p.hintsUsed,
      withHelp: p.evidenceRevealed || p.hintsUsed > 0,
      answer: p.answer ?? undefined,
      trap: extra?.trap,
    });
  };

  const fetchAiHint = (step: number, phaseForHint: string) => {
    // server-side leak-guarded Socratic hint; silent fallback to bank
    aiAbortRef.current?.abort();
    const ctrl = new AbortController();
    aiAbortRef.current = ctrl;
    fetch("/api/oqylab/hint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "socratic",
        questionId: `${p.packId}/${q.id}`,
        phase: phaseForHint,
        lang,
        studentAnswer: p.answer ?? undefined,
      }),
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((json) => {
        if (json?.ok && json.data?.hint && !json.data?.fallback) {
          setAiHints((prev) => {
            const next = [...prev];
            next[step - 1] = json.data.hint as string;
            return next;
          });
        }
      })
      .catch(() => {
        /* offline / timeout — the bank hint is already visible */
      });
  };

  const useHint = () => {
    if (p.diagnostic) return;
    const next = Math.min(3, p.hintsUsed + 1);
    p.onPatch({ hintsUsed: next, withHelp: true });
    setShowHint(true);
    fetchAiHint(next, phase);
  };

  // evidence-kind: the selection IS the answer — check directly from trace
  const checkEvidenceDirect = () => {
    const g = gradeSel(p.selected);
    const correct = g.ok === 2;
    if (!p.firstCheck)
      p.onPatch({
        firstCheck: {
          answerCorrect: correct,
          evidenceOk: g.ok,
          diagnosis: correct ? "understood" : "not_found",
        },
      });
    if (correct) {
      setFeedbackKind("ok");
      setFeedback(`${d.reading.evCorrect} ${d.reading.understood}`);
      if (q.reason) setPhase("reason");
      else finish("full");
    } else {
      setFeedbackKind("bad");
      setFeedback(
        g.verdict === "missing"
          ? d.reading.evMissing
          : g.verdict === "extra"
            ? d.reading.evExtra
            : d.reading.evWrong
      );
    }
  };

  // ---------- trace ----------

  const renderTrace = () => (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft flex items-start gap-2">
        <span className="hand-note text-lg shrink-0" aria-hidden>
          {tri(lang, "міне, із!", "вот след!", "here's the trace!")}
        </span>
        {d.reading.traceHint}
      </p>
      <div className="flex items-center gap-2 flex-wrap">
        <Pill>
          {tri(lang, "Дәлел:", "Доказательство:", "Evidence:")}{" "}
          <span className="font-code font-bold">{p.selected.length}</span>
        </Pill>
        {accepted.length > 0 && (
          <span className="text-xs text-ink-faint font-code">max ≈ {maxGroup}</span>
        )}
      </div>
      <div className="flex gap-2 flex-wrap">
        {q.kind === "evidence" ? (
          <Button
            className="btn-hard bg-primary text-primary-foreground font-bold flex-1 min-h-11"
            onClick={checkEvidenceDirect}
            disabled={p.selected.length === 0}
          >
            {d.reading.check}
          </Button>
        ) : (
          <Button
            className="btn-hard bg-primary text-primary-foreground font-bold flex-1 min-h-11"
            onClick={() => {
              setPhase("answer");
              setFeedback(null);
            }}
          >
            {p.selected.length > 0
              ? tri(lang, "Жауапқа өту", "К ответу", "To the answer")
              : tri(lang, "Жауапсыз жалғастыру", "Продолжить без доказательства", "Continue without evidence")}
            <ChevronRight className="h-4 w-4 ml-1" aria-hidden />
          </Button>
        )}
        {accepted.length > 0 && q.kind !== "evidence" && (
          <Button
            variant="outline"
            className="btn-hard bg-card min-h-11"
            onClick={() => {
              p.onPatch({ selected: [] });
              setPhase("answer");
              setFeedback(null);
            }}
          >
            <Ghost className="h-4 w-4 mr-1.5" aria-hidden />
            {d.reading.notFound}
          </Button>
        )}
        {q.kind === "evidence" && (
          <Button
            variant="outline"
            className="btn-hard bg-card min-h-11"
            onClick={() => {
              if (p.diagnostic) {
                // diagnostic: no reveal, no explanation — record wrong only
                p.onPatch({ answer: null });
                setFeedbackKind("bad");
                setFeedback(
                  tri(lang, "Жауап есепке енбеді", "Ответ не засчитан", "Answer not counted")
                );
                finish("wrong");
                return;
              }
              // give up: reveal the evidence, record wrong (escape hatch)
              p.onPatch({ evidenceRevealed: true, withHelp: true });
              setFeedback(pickBi(q.hints[2], lang));
              setFeedbackKind("bad");
              finish("wrong");
            }}
          >
            <Ghost className="h-4 w-4 mr-1.5" aria-hidden />
            {d.reading.notFound}
          </Button>
        )}
      </div>
    </div>
  );

  // ---------- answer ----------

  const doCheck = () => {
    if (q.kind === "open") {
      setOpenCheck("ai");
      checkOpenWithAi();
      return;
    }
    if (p.answer === null || p.answer === "") {
      setFeedbackKind("warn");
      setFeedback(tri(lang, "Жауапты таңда.", "Выбери ответ.", "Choose an answer."));
      return;
    }
    const correct = answerIsCorrect(p.answer);
    const ev = gradeSel(p.selected);
    const diagnosis = correct
      ? ev.ok === 2
        ? "understood"
        : "guessed"
      : ev.ok === 2
        ? "found_wrong"
        : "not_found";

    if (!p.firstCheck)
      p.onPatch({ firstCheck: { answerCorrect: correct, evidenceOk: ev.ok, diagnosis } });

    if (diagnosis === "understood") {
      setFeedbackKind("ok");
      setFeedback(d.reading.understood);
      if (q.reason) setPhase("reason");
      else finish("full");
      return;
    }
    if (diagnosis === "guessed") {
      setFeedbackKind("warn");
      setFeedback(`${d.reading.guessed} ${d.reading.guessedProve}`);
      setPhase("prove");
      return;
    }
    setFeedbackKind("bad");
    setFeedback(diagnosis === "found_wrong" ? d.reading.foundWrong : d.reading.notFoundDiag);

    // trap explanation only outside diagnostics ("no explanations" rule, W4)
    if (!p.diagnostic && (q.kind === "choice" || q.kind === "check")) {
      const opt = q.options?.find((o) => o.id === p.answer);
      if (opt && opt.trap && opt.why) {
        setTrapShown({ trap: opt.trap, why: pickBi(opt.why, lang) });
        p.onPatch({ wrongOptions: [...p.wrongOptions, opt.id], answer: null });
      } else {
        p.onPatch({ answer: null });
      }
    } else if (q.kind === "numeric" && q.numeric) {
      const n = parseNumericAnswer(p.answer ?? "");
      const cw = q.numeric.commonWrong?.find(
        (c) => Math.abs(c.value - (n ?? Number.NaN)) < 1e-9
      );
      if (cw) setTrapShown({ trap: "near_detail", why: pickBi(cw.feedback, lang) });
      p.onPatch({ answer: null });
    } else {
      p.onPatch({ answer: null });
    }
    if (p.hintsUsed === 0 && !p.diagnostic) p.onPatch({ hintsUsed: 1, withHelp: true });
    setShowHint(true);
  };

  // open answers: AI coach (server, z-ai) with offline rubric fallback
  const checkOpenWithAi = async () => {
    const answer = p.answer ?? "";
    try {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch("/api/oqylab/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "open-coach",
          questionId: `${p.packId}/${q.id}`,
          prompt: q.prompt[lang],
          rubric: q.openRubric?.stems[lang] ?? "",
          lang,
          studentAnswer: answer.slice(0, 600),
        }),
        signal: ctrl.signal,
      });
      clearTimeout(to);
      const json = await res.json();
      if (json?.ok && json.data?.feedback) {
        setAiFeedback(json.data.feedback);
        setOpenCheck("self");
        return;
      }
      throw new Error("no ai");
    } catch {
      setAiFeedback(null);
      setOpenCheck("self"); // offline rubric fallback — always works
    }
  };

  const selfAssess = (level: "full" | "partial" | "no") => {
    setOpenCheck("idle");
    const ev = gradeSel(p.selected);
    const fc = p.firstCheck;
    if (!fc) {
      const correct = level === "full";
      const diagnosis = correct ? (ev.ok === 2 ? "understood" : "guessed") : ev.ok === 2 ? "found_wrong" : "not_found";
      p.onPatch({ firstCheck: { answerCorrect: correct, evidenceOk: ev.ok, diagnosis } });
      if (diagnosis === "understood") {
        setFeedbackKind("ok");
        setFeedback(d.reading.understood);
        finish("full");
        return;
      }
      if (diagnosis === "guessed") {
        setFeedbackKind("warn");
        setFeedback(`${d.reading.guessed} ${d.reading.guessedProve}`);
        setPhase("prove");
        return;
      }
      setFeedbackKind("bad");
      setFeedback(d.reading.notFoundDiag);
      p.onPatch({ answer: null });
      return;
    }
    // self-assessment after retry: keep simple, finish
    finish(level === "full" ? "almost" : level === "partial" ? "partial_guess" : "wrong");
  };

  const giveUp = () => {
    // «Білмеймін»: reveal the correct answer + evidence, record wrong.
    if (p.diagnostic) {
      // diagnostic mode: NO reveal, NO explanation — record wrong only
      p.onPatch({ answer: null });
      setFeedbackKind("bad");
      setFeedback(tri(lang, "Жауап есепке енбеді", "Ответ не засчитан", "Answer not counted"));
      finish("wrong");
      return;
    }
    if ((q.kind === "choice" || q.kind === "check") && q.correct) {
      p.onPatch({ answer: q.correct, evidenceRevealed: true, withHelp: true });
    } else {
      p.onPatch({ evidenceRevealed: true, withHelp: true });
    }
    setRevealedKey(true);
    setFeedbackKind("bad");
    setFeedback(pickBi(q.hints[2], lang));
    finish("wrong");
  };

  const renderAnswer = () => {
    const inputReady =
      q.kind === "choice" || q.kind === "check"
        ? p.answer !== null
        : !!p.answer?.trim();
    return (
      <div className="space-y-3">
        {q.kind === "check" && q.aiClaim && (
          <Alert className="border-2 border-plum bg-plum/10">
            <Sparkles className="h-4 w-4 text-plum" aria-hidden />
            <AlertTitle className="text-sm font-bold text-plum">{d.reading.aiClaimLabel}</AlertTitle>
            <AlertDescription className="text-ink text-base">{q.aiClaim[lang]}</AlertDescription>
          </Alert>
        )}

        {(q.kind === "choice" || q.kind === "check") && (
          <div className="space-y-2" role="radiogroup" aria-label={q.prompt[lang]}>
            {shuffledOptions.map((o, i) => {
              const disabled = p.wrongOptions.includes(o.id);
              const chosen = p.answer === o.id;
              const isRevealed = revealedKey && o.id === q.correct;
              return (
                <button
                  key={o.id}
                  role="radio"
                  aria-checked={chosen}
                  disabled={disabled && !isRevealed}
                  onClick={() => p.onPatch({ answer: o.id })}
                  className={`w-full text-left rounded-lg border-2 p-3 min-h-11 transition-colors ${
                    isRevealed
                      ? "border-success bg-success/20"
                      : disabled
                        ? "border-border bg-muted text-ink-faint line-through cursor-not-allowed"
                        : chosen
                          ? "border-ink bg-marker-soft"
                          : "border-ink bg-card hover:bg-marker-soft/50"
                  }`}
                >
                  <span className="font-code font-bold mr-2" aria-hidden>
                    {String.fromCharCode(65 + i)}.
                  </span>
                  {o.text[lang]}
                </button>
              );
            })}
          </div>
        )}

        {q.kind === "numeric" && (
          <div>
            <div className="flex items-center gap-2">
              <input
                inputMode="decimal"
                value={p.answer ?? ""}
                onChange={(e) => p.onPatch({ answer: e.target.value })}
                placeholder={d.reading.numericPh}
                aria-label={q.prompt[lang]}
                className="w-36 rounded-lg border-2 border-ink bg-card px-3 py-2.5 text-lg font-code min-h-11"
              />
              {q.numeric?.unit && (
                <span className="text-sm text-ink-soft">{q.numeric.unit[lang]}</span>
              )}
            </div>
            <p className="text-xs text-ink-faint mt-1">
              {tri(lang, "Мысалы: 3,75 немесе 3.75", "Например: 3,75 или 3.75", "For example: 3,75 or 3.75")}
            </p>
          </div>
        )}

        {q.kind === "open" && (
          <>
            <Textarea
              value={p.answer ?? ""}
              onChange={(e) => p.onPatch({ answer: e.target.value })}
              placeholder={d.reading.openAnswerPh}
              aria-label={q.prompt[lang]}
              className="bg-card min-h-24 text-base"
              maxLength={600}
            />
            {openCheck === "ai" && (
              <p className="text-sm text-ink-soft animate-pulse">{d.reading.openAiCoaching}</p>
            )}
            {openCheck === "self" && (
              <div className="space-y-2 rounded-lg border-2 border-amber-ink bg-marker-soft/40 p-3">
                <p className="text-sm font-bold">{d.reading.openRubric}</p>
                {q.openRubric && <p className="text-sm">{q.openRubric.stems[lang]}</p>}
                {aiFeedback && (
                  <p className="text-sm border-l-4 border-secondary pl-3">
                    <span className="font-bold">ИИ: </span>
                    {aiFeedback}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" className="btn-hard bg-success text-white min-h-11" onClick={() => selfAssess("full")}>
                    {tri(lang, "Толық жауап бердім", "Ответил полно", "I answered fully")}
                  </Button>
                  <Button size="sm" className="btn-hard bg-card min-h-11" onClick={() => selfAssess("partial")}>
                    {tri(lang, "Жартылай", "Частично", "Partially")}
                  </Button>
                  <Button size="sm" className="btn-hard bg-card min-h-11" onClick={() => selfAssess("no")}>
                    {tri(lang, "Толық емес", "Неполно", "Not fully")}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {openCheck !== "self" && (
          <>
            {/* confidence 1-3 */}
            <div>
              <span className="text-sm font-medium">{d.reading.confidenceQ}</span>
              <div className="mt-1 flex gap-2 flex-wrap" role="radiogroup" aria-label={d.reading.confidenceQ}>
                {([1, 2, 3] as const).map((c) => (
                  <button
                    key={c}
                    role="radio"
                    aria-checked={p.confidence === c}
                    onClick={() => p.onPatch({ confidence: c })}
                    className={`btn-hard rounded-lg px-3.5 py-2 min-h-11 text-sm font-semibold ${
                      p.confidence === c ? "bg-secondary text-secondary-foreground" : "bg-card"
                    }`}
                  >
                    {c === 1 ? d.reading.conf1 : c === 2 ? d.reading.conf2 : d.reading.conf3}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                className="btn-hard bg-primary text-primary-foreground font-bold flex-1 min-h-12 text-base"
                onClick={doCheck}
                disabled={!inputReady}
              >
                {d.reading.check}
              </Button>
              {p.firstCheck && !p.firstCheck.answerCorrect && (
                <Button
                  variant="outline"
                  className="btn-hard bg-card min-h-12"
                  onClick={giveUp}
                >
                  <Ghost className="h-4 w-4 mr-1.5" aria-hidden />
                  {tri(lang, "Білмеймін", "Не знаю", "I don't know")}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    );
  };

  // ---------- prove ----------

  const checkProve = () => {
    const g = gradeSel(p.selected);
    if (g.ok === 2) {
      setFeedbackKind("ok");
      setFeedback(d.reading.proved);
      if (q.reason) setPhase("reason");
      else finish("almost");
    } else {
      setFeedbackKind("warn");
      setFeedback(
        g.verdict === "missing"
          ? d.reading.evMissing
          : g.verdict === "extra"
            ? d.reading.evExtra
            : d.reading.evWrong
      );
    }
  };

  const renderProve = () => (
    <div className="space-y-3">
      <Alert className="border-2 border-amber-ink bg-marker-soft/40">
        <HelpCircle className="h-4 w-4" aria-hidden />
        <AlertTitle className="font-bold">{d.reading.guessed}</AlertTitle>
        <AlertDescription>{d.reading.guessedProve}</AlertDescription>
      </Alert>
      <Pill>
        {tri(lang, "Дәлел:", "Доказательство:", "Evidence:")}{" "}
        <span className="font-code font-bold">{p.selected.length}</span>
      </Pill>
      <div className="flex gap-2 flex-wrap">
        <Button className="btn-hard bg-primary text-primary-foreground font-bold flex-1 min-h-11" onClick={checkProve}>
          {d.reading.check}
        </Button>
        <Button
          variant="outline"
          className="btn-hard bg-card min-h-11"
          onClick={() => finish("partial_guess")}
        >
          <SkipForward className="h-4 w-4 mr-1.5" aria-hidden />
          {d.reading.notFound}
        </Button>
      </div>
    </div>
  );

  // ---------- reason ----------

  const pickReason = (rid: string) => {
    const opt = q.reason?.options.find((o) => o.id === rid);
    if (!opt) return;
    setFeedback(pickBi(opt.feedback, lang));
    setFeedbackKind(rid === q.reason?.correct ? "ok" : "warn");
    const provenFirst = p.firstCheck?.evidenceOk === 2 || accepted.length === 0;
    if (rid === q.reason?.correct) {
      finish(provenFirst ? "full" : "almost", { reasonOk: true });
    } else {
      finish("almost", { reasonOk: false });
    }
  };

  const renderReason = () => (
    <div className="space-y-3">
      <p className="font-semibold">{d.reading.reasonQ}</p>
      <div className="space-y-2" role="radiogroup" aria-label={d.reading.reasonQ}>
        {shuffledReason.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={false}
            onClick={() => pickReason(o.id)}
            className="w-full text-left rounded-lg border-2 border-ink bg-card hover:bg-marker-soft/50 p-3 min-h-11 transition-colors"
          >
            {o.text[lang]}
          </button>
        ))}
      </div>
      <Button
        variant="outline"
        className="btn-hard bg-card w-full min-h-11"
        onClick={() => {
          p.onPatch({ reasonDeferred: true });
          finish("almost", { reasonOk: false });
        }}
      >
        {d.reading.deferReason}
      </Button>
    </div>
  );

  // ---------- done ----------

  const outcomeLabel: Record<Outcome, string> = {
    full: d.reading.outcomeFull,
    almost: d.reading.outcomeAlmost,
    partial_guess: d.reading.outcomePartialGuess,
    evidence_only: d.reading.outcomeEvidenceOnly,
    wrong: d.reading.outcomeWrong,
  };

  const renderDone = () => (
    <div className="space-y-3 text-center">
      {p.outcome === "full" && (
        <span className="stamp-proved inline-block mx-auto" aria-label={d.reading.stampProved}>
          {d.reading.stampProved}
        </span>
      )}
      <p className="font-bold text-lg">{outcomeLabel[p.outcome ?? "wrong"]}</p>
      <p className="font-code text-sm text-ink-soft">
        +{Math.max(0, ({ full: 3, almost: 2, partial_guess: 1, evidence_only: 1, wrong: 0 } as const)[p.outcome ?? "wrong"] - p.hintsUsed)}{" "}
        {d.reading.tracePoints}
        {p.hintsUsed > 0 && ` (−${p.hintsUsed} ${d.reading.hint.toLowerCase()})`}
      </p>
      <Button
        className="btn-hard bg-primary text-primary-foreground font-bold w-full min-h-12 text-base"
        onClick={p.onNext}
      >
        {p.isLast ? d.reading.finishText : d.reading.nextQuestion}
        <ChevronRight className="h-4 w-4 ml-1" aria-hidden />
      </Button>
    </div>
  );

  // ---------- hints ----------

  const renderHints = () => {
    if (p.diagnostic || phase === "done" || phase === "reason") return null;
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            className="btn-hard bg-card min-h-11"
            onClick={useHint}
            disabled={p.hintsUsed >= 3}
          >
            <Lightbulb className="h-4 w-4 mr-1.5" aria-hidden />
            {d.reading.hint} {p.hintsUsed > 0 && `(${p.hintsUsed}/3)`}
          </Button>
          {p.hintsUsed >= 3 && !p.evidenceRevealed && accepted.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="btn-hard bg-card min-h-11"
              onClick={() => p.onPatch({ evidenceRevealed: true, withHelp: true })}
            >
              {d.reading.revealEvidence} ({d.reading.withHelp})
            </Button>
          )}
        </div>
        {showHint && p.hintsUsed > 0 && (
          <ol className="space-y-1.5 list-decimal pl-5">
            {q.hints.slice(0, p.hintsUsed).map((h, i) => (
              <li key={i} className="text-sm bg-paper-deep/60 rounded-md px-3 py-2">
                <span className="font-bold mr-1">
                  {d.reading.hintStep} {i + 1}:
                </span>
                {h[lang]}
                {aiHints[i] && (
                  <span className="block mt-1 border-l-4 border-plum pl-2 text-ink-soft">
                    <span className="font-bold text-plum">ИИ: </span>
                    {aiHints[i]}
                  </span>
                )}
              </li>
            ))}
          </ol>
        )}
        {p.evidenceRevealed && accepted.length > 0 && (
          <p className="text-xs text-ink-soft">
            {d.reading.withHelp}: {accepted[0].slice(0, 4).join(", ")}
          </p>
        )}
      </div>
    );
  };

  const renderFeedback = () =>
    feedback ? (
      <Alert
        className={
          feedbackKind === "ok"
            ? "border-2 border-success bg-success/10"
            : feedbackKind === "warn"
              ? "border-2 border-amber-ink bg-marker-soft/50"
              : "border-2 border-coral bg-coral/10"
        }
        role="status"
      >
        {feedbackKind === "ok" ? (
          <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />
        ) : feedbackKind === "warn" ? (
          <HelpCircle className="h-4 w-4 text-amber-ink" aria-hidden />
        ) : (
          <XCircle className="h-4 w-4 text-coral" aria-hidden />
        )}
        <AlertDescription className="text-ink font-medium">{feedback}</AlertDescription>
      </Alert>
    ) : null;

  // ---------- render ----------

  const steps: Array<{ id: string; label: string }> = [
    { id: "trace", label: d.reading.phaseTrace },
    { id: "answer", label: d.reading.phaseAnswer },
    { id: "reason", label: d.reading.phaseReason },
  ];
  const stepIndex = phase === "trace" ? 0 : phase === "answer" ? 1 : phase === "prove" ? 1 : 2;

  return (
    <div className="relative rise-panel">
      {floatPoints !== null && (
        <span
          className="points-float absolute -top-2 right-4 z-10 font-hand text-2xl font-bold text-success pointer-events-none"
          aria-hidden
        >
          +{floatPoints}
        </span>
      )}

      <div className="rounded-2xl border-2 border-ink bg-card shadow-[3px_3px_0_var(--ink)] p-4">
        <div className="flex items-center gap-1 mb-3 text-[10px] sm:text-xs font-semibold overflow-x-auto oqy-scroll" aria-hidden>
          {steps.map((s, i) => (
            <span key={s.id} className="flex items-center gap-1 whitespace-nowrap">
              <span
                className={`px-2.5 py-1 rounded-full border-2 ${
                  i === stepIndex
                    ? "border-ink bg-secondary text-secondary-foreground"
                    : i < stepIndex
                      ? "border-success text-success"
                      : "border-border text-ink-faint"
                }`}
              >
                {s.label}
              </span>
              {i < steps.length - 1 && <ChevronRight className="h-3 w-3 text-ink-faint" />}
            </span>
          ))}
        </div>

        <p className="font-bold text-base mb-1">{q.prompt[lang]}</p>
        {p.diagnostic && phase !== "done" && (
          <p className="text-[11px] font-bold uppercase tracking-wide text-secondary mb-2">
            {d.reading.diagMode}
          </p>
        )}
        <div className="flex items-start justify-between gap-2 mb-3">
          <span className="flex-1" />
          {p.diagnostic && phase !== "done" && (
            <button
              onClick={() => {
                // skip: no attempt recorded, no θ effect, no reveal
                setFeedback(null);
                setTrapShown(null);
                p.onNext();
              }}
              className="btn-hard rounded-lg border-2 border-ink bg-card px-3 py-1.5 min-h-11 text-xs font-semibold text-ink-soft shrink-0"
              title={d.reading.skipNote}
            >
              <SkipForward className="h-3.5 w-3.5 mr-1 inline" aria-hidden />
              {d.reading.skipQ}
            </button>
          )}
        </div>

        {renderFeedback()}
        {trapShown && (
          <div className="mt-2 rounded-lg border-2 border-coral bg-coral/10 p-3">
            <p className="text-xs font-bold text-coral uppercase tracking-wide">
              {d.reading.trapWhy} {TRAP_NAMES[trapShown.trap]?.[lang] ?? trapShown.trap}
            </p>
            <p className="text-sm text-ink mt-1">{trapShown.why}</p>
          </div>
        )}

        <div className="mt-3">
          {phase === "trace" && renderTrace()}
          {phase === "answer" && renderAnswer()}
          {phase === "prove" && renderProve()}
          {phase === "reason" && renderReason()}
          {phase === "done" && renderDone()}
        </div>

        <div className="mt-3">{renderHints()}</div>
      </div>
    </div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-paper-deep px-2.5 py-0.5 text-xs font-semibold">
      {children}
    </span>
  );
}
