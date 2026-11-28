"use client";

// ============================================================
// ReadingTab — library + diagnostics + the session flow.
// Session resumability: the in-progress question (phase, evidence,
// hints, wrong options) persists in the store; reload resumes
// mid-question and never double-counts (store keys on first
// graded attempt). `?demo=offline` replays a scripted session so
// the live demo never depends on the network (taza pattern).
// ============================================================

import { useEffect, useMemo, useRef, useState } from "react";
import { useOqyLab } from "@/lib/oqylab/store";
import { t } from "@/lib/oqylab/i18n";
import { pickBi, tri, type Lang, type Outcome, type Pack, type Skill } from "@/lib/oqylab/schema";
import { PACKS, REGULAR_PACKS, DIAGNOSTIC_BEFORE, DIAGNOSTIC_AFTER, recommendPack } from "@/data/packs";
import { SKILL_KEYS, trapFalls, skillAggregates, isLazySelection } from "@/lib/oqylab/engine";
import { TRAP_NAMES } from "@/lib/oqylab/i18n";
import { trapCard, trapTip} from "@/lib/oqylab/traps";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  ClipboardCheck,
  Flame,
  PlayCircle,
  QrCode,
  RotateCcw,
  ShieldQuestion,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { TextReader, ReadAloud } from "./TextReader";
import { SMART_STRINGS } from "@/lib/oqylab/smartread";
import { GLOSSARY_STRINGS } from "@/lib/oqylab/glossary";
import { useOqyX } from "@/lib/oqylab/xstore";
import { useUiStore } from "@/lib/oqylab/uistore";
import { buildProofCard, PROOF_STRINGS } from "@/lib/oqylab/proofcard";
import { QuestionRunner, type QDoneResult } from "./QuestionRunner";
import { QRShare } from "../shared/QRShare";
import { OfflineDemo } from "./OfflineDemo";
import { PaperMode } from "./PaperMode";
import { FileText } from "lucide-react";
import { useSync } from "../shared/useSync";
import { Input } from "@/components/ui/input";
import { CloudUpload, LogIn, RefreshCw } from "lucide-react";

const SKILL_COLORS: Record<Skill, string> = {
  locate: "text-skill-locate",
  interpret: "text-skill-interpret",
  evaluate: "text-skill-evaluate",
};

export function ReadingTab() {
  const profile = useOqyLab((s) => s.profile);
  const theta = useOqyLab((s) => s.theta);
  const attempts = useOqyLab((s) => s.attempts);
  const session = useOqyLab((s) => s.session);
  const traceTotal = useOqyLab((s) => s.traceTotal);
  const streakDays = useOqyLab((s) => s.streakDays);
  const sessionTextDone = useOqyLab((s) => s.sessionTextDone);
  const diagnosticBefore = useOqyLab((s) => s.diagnosticBefore);
  const diagnosticAfter = useOqyLab((s) => s.diagnosticAfter);
  const classCode = useOqyLab((s) => s.classCode);
  const startSession = useOqyLab((s) => s.startSession);
  const patchSession = useOqyLab((s) => s.patchSession);
  const clearSession = useOqyLab((s) => s.clearSession);
  const recordAttempt = useOqyLab((s) => s.recordAttempt);
  const setDiagnostic = useOqyLab((s) => s.setDiagnostic);
  const logReading = useOqyLab((s) => s.logReading);

  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);

  const [activePack, setActivePack] = useState<Pack | null>(null);
  const [result, setResult] = useState<null | {
    packId: string;
    outcomes: Outcome[];
    thetaStart: Record<Skill, number> | undefined;
    diagnostic?: string;
  }>(null);
  // resume is DERIVED from the persisted session (no effect needed):
  // a live session + no active pack + not dismissed → resume dialog
  const [resumeDismissed, setResumeDismissed] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  // ?demo=offline deep link — read lazily once
  const [demoOffline, setDemoOffline] = useState(() =>
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("demo") === "offline"
      : false
  );
  const [passportFor, setPassportFor] = useState<Pack | null>(null);
  const [lazySheet, setLazySheet] = useState(false);
  const [paperPack, setPaperPack] = useState<Pack | null>(null);
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  // v2.1 — proof card dialog
  const [proofOpen, setProofOpen] = useState(false);
  // v2.1 — offline reading aids: SmartRead level (persisted) + tap dictionary
  const smartLevel = useOqyX((s) => s.smartLevel);
  const setSmart = useOqyX((s) => s.setSmart);
  const [dictMode, setDictMode] = useState(false);
  // ?class=ABC-123 deep link (W10): prefill the join dialog once
  const deepClass =
    typeof window !== "undefined"
      ? (new URLSearchParams(window.location.search).get("class") ?? "").toUpperCase()
      : "";
  const deepClassHandled = useRef(false);
  useEffect(() => {
    if (deepClassHandled.current) return;
    if (/^[A-Z]{3}-\d{3}$/.test(deepClass) && !classCode && !joinOpen) {
      deepClassHandled.current = true;
      setJoinCode(deepClass);
      setJoinOpen(true);
    }
  }, [deepClass, classCode, joinOpen]);
  const [classPacks, setClassPacks] = useState<Pack[]>([]);
  const setClassCode = useOqyLab((s) => s.setClass);
  const { status: syncStatus, syncNow } = useSync();

  // fetch class-published packs when a class is joined. Network
  // response is written into the dedicated oqylab-packs-v1 bucket
  // (survives shell updates); offline reads fall back to the bucket.
  useEffect(() => {
    if (!classCode) {
      setClassPacks([]);
      return;
    }
    let cancelled = false;
    const url = `/api/oqylab/packs?class=${encodeURIComponent(classCode)}`;
    (async () => {
      try {
        const res = await fetch(url);
        const json = await res.json();
        if (!json.ok) throw new Error("bad");
        if (!cancelled) setClassPacks(json.data.customPacks ?? []);
        // bucket the response for offline (never the whole /api —
        // only this dedicated packs cache)
        if (typeof caches !== "undefined") {
          try {
            const bucket = await caches.open("oqylab-packs-v1");
            await bucket.put(url, new Response(JSON.stringify(json), { headers: { "Content-Type": "application/json" } }));
          } catch { /* bucket write is best-effort */ }
        }
      } catch {
        try {
          if (typeof caches !== "undefined") {
            const bucket = await caches.open("oqylab-packs-v1");
            const hit = await bucket.match(url);
            if (hit && !cancelled) {
              const json = await hit.json();
              setClassPacks(json.data?.customPacks ?? []);
            }
          }
        } catch { /* offline without bucket → honest: seed bank only */ }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [classCode]);

  const resumeAsk =
    !!session &&
    !activePack &&
    !result &&
    session.phase !== "done" &&
    resumeDismissed !== session.textId &&
    !!PACKS.find((x) => x.id === session.textId);

  const doneUnits = useMemo(
    () => new Set(attempts.map((a) => a.textId).concat(sessionTextDone)),
    [attempts, sessionTextDone]
  );

  // weakest-skill recommendation + transparency (W2)
  const rec = useMemo(() => {
    const aggs = skillAggregates(attempts);
    const withData = aggs.filter((a) => a.n >= 1);
    if (withData.length === 0) return null;
    const weakest = [...withData].sort((a, b) => a.avg - b.avg)[0];
    const r = recommendPack(weakest.skill, doneUnits);
    return r ? { ...r, weakest } : null;
  }, [attempts, doneUnits]);

  // ---------- session flow ----------

  const qIndex = useMemo(() => {
    if (!activePack || !session || session.textId !== activePack.id) return -1;
    return activePack.questions.findIndex((q) => q.id === session.questionId);
  }, [activePack, session]);

  const beginPack = (pack: Pack, diagnostic?: string) => {
    setActivePack(pack);
    setResult(null);
    startSession(pack.id, pack.questions[0].id, diagnostic ? { diagnostic } : undefined);
  };

  // v2.2 — agent-driven deep actions (UI store):
  //   open_text → begin the requested reading text
  //   start_offline_demo → replay the offline demo
  const openTextRequest = useUiStore((s) => s.openTextRequest);
  const consumeOpenText = useUiStore((s) => s.consumeOpenText);
  const offlineDemoTick = useUiStore((s) => s.offlineDemoTick);
  useEffect(() => {
    if (!openTextRequest) return;
    const pack = [...classPacks, ...PACKS].find((p) => p.id === openTextRequest.textId);
    if (pack) {
      beginPack(pack);
    }
    consumeOpenText();
  }, [openTextRequest]);
  useEffect(() => {
    if (offlineDemoTick === 0) return;
    setDemoOffline(true);
  }, [offlineDemoTick]);

  const onRunnerDone = (r: QDoneResult) => {
    if (!activePack || !session) return;
    const q = activePack.questions.find((x) => x.id === session.questionId);
    if (!q) return;
    recordAttempt({
      textId: activePack.id,
      questionId: q.id,
      skill: q.skill,
      level: q.level,
      hints: r.hints,
      answer: r.answer,
      outcome: r.outcome,
      outcomeTheta: r.outcomeTheta,
      evidenceOk: r.evidenceOk,
      reasonOk: r.reasonOk,
      confidence: r.confidence,
      withHelp: r.withHelp,
      diagnostic: session.diagnostic,
      trap: r.trap,
    });
  };

  const nextQuestion = () => {
    if (!activePack || !session) return;
    const idx = activePack.questions.findIndex((q) => q.id === session.questionId);
    const next = activePack.questions[idx + 1];
    if (next) {
      startSession(activePack.id, next.id, session.diagnostic ? { diagnostic: session.diagnostic } : undefined);
    } else {
      // text finished
      const outcomes = activePack.questions.map(
        (q) =>
          attempts.find((a) => a.textId === activePack.id && a.questionId === q.id)?.outcome ??
          "wrong"
      );
      if (session.diagnostic === "before" || session.diagnostic === "after") {
        const scores: Record<Skill, number> = { locate: 0, interpret: 0, evaluate: 0 };
        let total = 0;
        for (const q of activePack.questions) {
          const a = attempts.find((x) => x.textId === activePack.id && x.questionId === q.id);
          const sc = a?.outcome === "full" ? 1 : a?.outcome === "almost" ? 0.7 : a?.outcome ? 0.3 : 0;
          scores[q.skill] = Math.max(scores[q.skill], sc);
          total += sc;
        }
        setDiagnostic(session.diagnostic === "before" ? "before" : "after", {
          ts: Date.now(),
          scores,
          total: Math.round(total * 10) / 10,
        });
      } else {
        logReading(pickBi(activePack.title, lang), 10);
      }
      setResult({
        packId: activePack.id,
        outcomes: outcomes as Outcome[],
        thetaStart: session.thetaStart,
        diagnostic: session.diagnostic,
      });
      clearSession();
    }
  };

  // ---------- result screen ----------

  if (result) {
    const pack = PACKS.find((p) => p.id === result.packId);
    const fullCount = result.outcomes.filter((o) => o === "full").length;
    const outcomeProfile = { full: 0, almost: 0, partial_guess: 0, evidence_only: 0, wrong: 0 } as Record<Outcome, number>;
    result.outcomes.forEach((o) => (outcomeProfile[o] = (outcomeProfile[o] ?? 0) + 1));
    const textAttempts = attempts.filter((a) => a.textId === result.packId);
    const traps = trapFalls(textAttempts);
    const topTraps = Object.entries(traps)
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    // v2.1 — proof card from the first PROVEN answer (evidenceOk === 2)
    const provenAttempt = textAttempts.find(
      (a) => a.evidenceOk === 2 && pack?.questions.find((q) => q.id === a.questionId)
    );
    const provenQuestion = provenAttempt
      ? pack?.questions.find((q) => q.id === provenAttempt.questionId)
      : undefined;
    const proofCardData =
      pack && provenQuestion && provenAttempt
        ? buildProofCard(
            pack,
            provenQuestion,
            provenQuestion.acceptedEvidenceSets?.[0] ?? [],
            profile?.identity ?? "student"
          )
        : null;
    const addProofCard = useOqyX.getState().addProofCard;
    const openProofCard = () => {
      if (proofCardData && provenQuestion) {
        addProofCard({
          packId: result.packId,
          questionId: provenQuestion.id,
          evidenceSids: proofCardData.lines.map((l) => l.sid),
          createdTs: Date.now(),
        });
      }
      setProofOpen(true);
    };

    return (
      <div className="space-y-4 pb-8">
        <div className="text-center space-y-2 pt-2">
          {fullCount > 0 && (
            <span className="stamp-proved" aria-label={d.reading.stampProved}>
              {d.reading.stampProved}
            </span>
          )}
          <h2 className="font-bold text-2xl">{d.reading.resultTitle}</h2>
          <p className="text-sm text-muted-foreground">{pack?.title[lang]}</p>
        </div>

        {/* per-skill deltas */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4" aria-hidden /> {d.reading.perSkill}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {SKILL_KEYS.map((s) => {
              const start = result.thetaStart?.[s] ?? theta[s];
              const delta = Math.round((theta[s] - start) * 100) / 100;
              return (
                <div key={s} className="flex items-center gap-3">
                  <span className={`text-sm font-semibold w-36 shrink-0 ${SKILL_COLORS[s]}`}>
                    {d.reading.skills[s]}
                  </span>
                  <div className="flex-1 h-3 rounded-full bg-paper-deep overflow-hidden" aria-hidden>
                    <div
                      className="h-full bg-skill-locate rounded-full transition-all"
                      style={{
                        width: `${((theta[s] - 1) / 5) * 100}%`,
                        background: "var(--skill-" + s + ")",
                      }}
                    />
                  </div>
                  <span className="font-code text-sm w-20 text-right">
                    θ {theta[s].toFixed(1)}
                    {delta > 0 && <span className="text-success"> +{delta.toFixed(1)}</span>}
                    {delta < 0 && <span className="text-coral"> {delta.toFixed(1)}</span>}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* outcome profile */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{d.reading.diagnoseProfile}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(["full", "almost", "partial_guess", "evidence_only", "wrong"] as Outcome[]).map((o) => (
              <div key={o} className="flex items-center gap-2">
                <span className="text-xs w-40 shrink-0">
                  {o === "full"
                    ? d.reading.outcomeFull
                    : o === "almost"
                      ? d.reading.outcomeAlmost
                      : o === "partial_guess"
                        ? d.reading.outcomePartialGuess
                        : o === "evidence_only"
                          ? d.reading.outcomeEvidenceOnly
                          : d.reading.outcomeWrong}
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-paper-deep overflow-hidden" aria-hidden>
                  <div
                    className={`h-full rounded-full ${o === "full" ? "bg-success" : o === "wrong" ? "bg-coral" : "bg-amber-ink"}`}
                    style={{ width: `${(outcomeProfile[o] / Math.max(1, result.outcomes.length)) * 100}%` }}
                  />
                </div>
                <span className="font-code text-xs w-6 text-right">{outcomeProfile[o]}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* personal traps */}
        {topTraps.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{d.reading.yourTraps}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {topTraps.map(([trap, n]) => (
                <div key={trap} className="rounded-lg border-2 border-coral/60 bg-coral/10 p-3">
                  <p className="font-bold text-sm text-coral">
                    {TRAP_NAMES[trap]?.[lang]} <span className="font-code">×{n}</span>
                  </p>
                  <p className="text-sm mt-1">{trapTip(trap, lang)}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* diagnostics growth view */}
        {result.diagnostic && diagnosticBefore && diagnosticAfter && (
          <Card className="border-2 border-secondary">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{d.reading.growthTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {SKILL_KEYS.map((s) => (
                <div key={s} className="flex items-center gap-2 text-sm">
                  <span className={`font-semibold w-36 ${SKILL_COLORS[s]}`}>{d.reading.skills[s]}</span>
                  <span className="font-code">{Math.round(diagnosticBefore.scores[s] * 100)}%</span>
                  <span aria-hidden>→</span>
                  <span className="font-code font-bold text-success">
                    {Math.round(diagnosticAfter.scores[s] * 100)}%
                  </span>
                  <span className="text-xs text-ink-faint">
                    ({d.teacher.delta}: +
                    {Math.round((diagnosticAfter.scores[s] - diagnosticBefore.scores[s]) * 100)} п.п.)
                  </span>
                </div>
              ))}
              <p className="text-xs text-muted-foreground border-l-4 border-amber-ink pl-3 py-1">
                {d.reading.diagnosticCaution}
              </p>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-2 flex-wrap">
          <Button className="btn-hard bg-primary text-primary-foreground font-bold flex-1 min-h-12" onClick={() => { setResult(null); setActivePack(null); }}>
            <BookOpen className="h-4 w-4 mr-2" aria-hidden />
            {d.reading.libraryTitle}
          </Button>
          <Button variant="outline" className="btn-hard bg-card min-h-12" onClick={() => setQrOpen(true)}>
            <QrCode className="h-4 w-4 mr-2" aria-hidden />
            {d.reading.shareProgress}
          </Button>
          {proofCardData && (
            <Button variant="outline" className="btn-hard bg-card min-h-12" onClick={openProofCard}>
              <FileText className="h-4 w-4 mr-2" aria-hidden />
              {PROOF_STRINGS[lang].title}
            </Button>
          )}
        </div>

        {/* v2.1 — proof card: only the evidence the student proved */}
        <Dialog open={proofOpen} onOpenChange={setProofOpen}>
          <DialogContent className="max-w-md print-root">
            <DialogHeader>
              <DialogTitle>{proofCardData?.title[lang]}</DialogTitle>
              <DialogDescription>{PROOF_STRINGS[lang].subtitle}</DialogDescription>
            </DialogHeader>
            {proofCardData && (
              <div className="print-page rounded-lg border-2 border-ink bg-card p-4 space-y-3">
                {proofCardData.lines.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {PROOF_STRINGS[lang].empty}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {proofCardData.lines.map((l) => (
                      <li
                        key={l.sid}
                        className="text-read rounded-md bg-marker-soft/50 border-l-4 border-amber-ink px-3 py-2"
                      >
                        {l.text[lang]}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="hand-note text-lg text-center pt-1">{proofCardData.footer[lang]}</p>
                <p className="font-code text-xs text-muted-foreground text-center">
                  {proofCardData.tag} · {proofCardData.date}
                </p>
              </div>
            )}
            <DialogFooter className="flex-row gap-2 no-print">
              <Button
                variant="outline"
                className="btn-hard bg-card flex-1 min-h-11"
                onClick={() => setProofOpen(false)}
              >
                {PROOF_STRINGS[lang].close}
              </Button>
              <Button
                className="btn-hard bg-primary text-primary-foreground flex-1 min-h-11"
                onClick={() => window.print()}
              >
                {PROOF_STRINGS[lang].print}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <QRShare
          d={d}
          lang={lang}
          open={qrOpen}
          onOpenChange={setQrOpen}
          tag={profile?.identity ?? ""}
          name={profile?.name ?? ""}
          grade={profile?.grade ?? 7}
          streak={streakDays}
          traceTotal={traceTotal}
          theta={theta}
          attempts={attempts}
        />
      </div>
    );
  }

  // ---------- session view ----------

  if (activePack && session && session.textId === activePack.id && qIndex >= 0) {
    const q = activePack.questions[qIndex];
    const reveal = session.evidenceRevealed && q.acceptedEvidenceSets ? q.acceptedEvidenceSets[0] : null;
    // anti-lazy guard lives in the parent — it owns the store
    const toggleUnit = (id: string) => {
      const accepted = q.acceptedEvidenceSets ?? [];
      const has = session.selected.includes(id);
      const next = has ? session.selected.filter((x) => x !== id) : [...session.selected, id];
      if (accepted.length > 0 && isLazySelection(next, accepted)) {
        setLazySheet(true);
        patchSession({ selected: [] });
        return;
      }
      patchSession({ selected: next });
    };
    return (
      <div className="space-y-4 pb-8">
        <div className="flex items-start gap-2">
          <Button
            variant="outline"
            size="sm"
            className="btn-hard bg-card min-h-11"
            onClick={() => {
              clearSession();
              setActivePack(null);
            }}
            aria-label={d.common.back}
          >
            <X className="h-4 w-4" aria-hidden />
          </Button>
          <div className="flex-1 min-w-0">
            <h2 className="font-bold leading-tight">{activePack.title[lang]}</h2>
            <p className="text-xs text-muted-foreground font-code">
              {qIndex + 1} / {activePack.questions.length}
              {session.diagnostic && (
                <span className="ml-2 text-secondary font-bold">· {d.reading.diagnostic}</span>
              )}
            </p>
          </div>
          <ReadAloud
            pack={activePack}
            lang={lang}
            labelPlay={d.reading.ttsPlay}
            labelStop={d.reading.ttsStop}
          />
        </div>

        {/* v2.1 — SmartRead slider + tap dictionary (offline aids) */}
        <div className="flex flex-wrap items-center gap-1.5 no-print">
          <span className="text-xs font-semibold text-ink-soft mr-1">
            {SMART_STRINGS[lang].title}:
          </span>
          {([1, 2, 3] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSmart(lvl)}
              aria-pressed={smartLevel === lvl}
              className={`btn-hard rounded-lg px-3 min-h-11 text-sm font-semibold border-2 border-ink ${
                smartLevel === lvl ? "bg-primary text-primary-foreground" : "bg-card"
              }`}
            >
              {lvl === 1
                ? SMART_STRINGS[lang].basic
                : lvl === 2
                  ? SMART_STRINGS[lang].standard
                  : SMART_STRINGS[lang].advanced}
            </button>
          ))}
          <button
            onClick={() => setDictMode(!dictMode)}
            aria-pressed={dictMode}
            className={`btn-hard rounded-lg px-3 min-h-11 text-sm font-semibold border-2 border-ink ml-auto flex items-center gap-1.5 ${
              dictMode ? "bg-secondary" : "bg-card"
            }`}
          >
            <BookOpen className="h-4 w-4" aria-hidden />
            {GLOSSARY_STRINGS[lang].title}
          </button>
        </div>

        <TextReader
          pack={activePack}
          lang={lang}
          selected={session.selected}
          onToggle={toggleUnit}
          revealEvidence={reveal}
          disabled={session.phase === "done"}
          smartLevel={smartLevel}
          dictMode={dictMode}
        />

        <div className="md:sticky md:bottom-4 z-10">
          <QuestionRunner
            key={`${activePack.id}-${session.questionId}`}
            question={q}
            packId={activePack.id}
            lang={lang}
            d={d}
            phase={session.phase}
            selected={session.selected}
            answer={session.answer}
            confidence={session.confidence}
            reason={session.reason}
            reasonDeferred={session.reasonDeferred}
            wrongOptions={session.wrongOptions}
            hintsUsed={session.hintsUsed}
            evidenceRevealed={session.evidenceRevealed}
            firstCheck={session.firstCheck}
            diagnostic={!!session.diagnostic}
            outcome={session.outcome}
            onPatch={(patch) => patchSession(patch)}
            onDone={onRunnerDone}
            onNext={nextQuestion}
            isLast={qIndex === activePack.questions.length - 1}
          />
        </div>

        {/* anti-lazy pedagogical sheet */}
        <Dialog open={lazySheet} onOpenChange={setLazySheet}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-coral">{d.reading.antiLazyTitle}</DialogTitle>
              <DialogDescription>{d.reading.antiLazyBody}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                className="btn-hard bg-primary text-primary-foreground font-bold w-full min-h-11"
                onClick={() => setLazySheet(false)}
              >
                {d.reading.antiLazyOk}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ---------- library view ----------

  const progressCard = (
    <Card>
      <CardContent className="pt-4 pb-4 px-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <div className="flex items-center gap-1.5">
          <Flame className="h-4 w-4 text-coral" aria-hidden />
          <span className="font-code font-bold">{streakDays}</span>
          <span className="text-xs text-muted-foreground">{d.clubs.days}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-code font-bold">{attempts.length}</span>
          <span className="text-xs text-muted-foreground">{d.reading.attemptsRecorded}</span>
        </div>
        {SKILL_KEYS.map((s) => (
          <div key={s} className="flex items-center gap-1.5">
            <span className={`text-xs font-semibold ${SKILL_COLORS[s]}`}>{d.reading.skills[s]}</span>
            <span className="font-code font-bold">θ{theta[s].toFixed(1)}</span>
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          className="btn-hard bg-card min-h-11 ml-auto"
          onClick={() => setQrOpen(true)}
        >
          <QrCode className="h-4 w-4 mr-1.5" aria-hidden />
          {d.qr.showQr}
        </Button>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-4 pb-4">
      {demoOffline && <OfflineDemo onClose={() => setDemoOffline(false)} />}

      <div className="flex items-center justify-between gap-2 pt-1">
        <h1 className="font-bold text-xl">{d.reading.libraryTitle}</h1>
        <span className="text-xs text-muted-foreground font-code">
          {REGULAR_PACKS.length} {d.reading.packs}
        </span>
      </div>

      {progressCard}

      {/* class strip: join · sync status · honest offline state */}
      <Card>
        <CardContent className="pt-3 pb-3 px-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {classCode ? (
            <>
              <Badge variant="outline" className="border-2 border-secondary text-secondary font-code">
                {d.common.classJoined}: {classCode}
              </Badge>
              {syncStatus.state === "synced" && (
                <span className="text-xs text-success font-code">
                  {d.common.syncedAt} {new Date(syncStatus.at).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
              {syncStatus.state === "sending" && (
                <span className="text-xs text-muted-foreground animate-pulse">…</span>
              )}
              {syncStatus.state === "error" && (
                <span className="text-xs text-coral font-semibold">{d.common.notSynced}</span>
              )}
              {useOqyLab.getState().outbox.length > 0 && syncStatus.state !== "sending" && (
                <Button variant="outline" size="sm" className="btn-hard bg-card min-h-11 h-9" onClick={() => void syncNow()}>
                  <CloudUpload className="h-4 w-4 mr-1.5" aria-hidden /> {d.common.syncNow}
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="btn-hard bg-card min-h-11 h-9 ml-auto"
                onClick={() => { setJoinOpen(true); setJoinCode(classCode); }}
                aria-label={d.common.joinClass}
              >
                <RefreshCw className="h-4 w-4" aria-hidden />
              </Button>
            </>
          ) : (
            <>
              <span className="text-xs text-muted-foreground">{d.teacher.classCode}:</span>
              <Button variant="outline" size="sm" className="btn-hard bg-card min-h-11" onClick={() => setJoinOpen(true)}>
                <LogIn className="h-4 w-4 mr-1.5" aria-hidden /> {d.common.joinClass}
              </Button>
              <span className="text-[11px] text-ink-faint ml-auto hidden sm:block">
                {d.common.offline}: {REGULAR_PACKS.length} {d.reading.packs}
              </span>
            </>
          )}
        </CardContent>
      </Card>

      {/* class-published packs (AI Studio, teacher-approved) */}
      {classPacks.length > 0 && (
        <div>
          <h2 className="font-bold text-sm mb-2 flex items-center gap-2">
            {d.teacher.published}
            <Badge className="bg-plum text-white">{d.reading.aiChecked}</Badge>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {classPacks.map((pack) => (
              <Card
                key={pack.id}
                className="border-2 border-plum/50 cursor-pointer hover:bg-marker-soft/30 transition-colors"
                onClick={() => beginPack(pack)}
              >
                <CardContent className="pt-4 pb-3 px-4">
                  <h3 className="font-bold text-sm">{pack.title[lang]}</h3>
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {pack.questions.map((q) => (
                      <span key={q.id} className="text-[10px] font-bold px-1.5 py-0.5 rounded border border-current/30 text-ink-soft">
                        {q.skill === "locate" ? "L" : q.skill === "interpret" ? "I" : "E"}
                        {q.level}
                      </span>
                    ))}
                  </div>
                  <Button size="sm" className="btn-hard bg-plum text-white font-bold mt-2 min-h-11">
                    <PlayCircle className="h-4 w-4 mr-1" aria-hidden /> {d.reading.startText}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* recommendation with transparency */}
      {rec && (
        <Card className="border-2 border-secondary">
          <CardContent className="pt-4">
            <p className="text-xs font-bold text-secondary uppercase tracking-wide mb-1 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> {d.reading.whyThis}
            </p>
            <p className="text-sm">
              <>«{d.reading.skills[rec.weakest.skill as Skill]}» — {tri(lang, d.teacher.kpi.toLowerCase(), "средний результат", "average result")} {Math.round(rec.weakest.avg * 100)}% · {pickBi(rec.pack.title, lang)}: {rec.why.n} {tri(lang, "сұрақ", "вопросов", "questions")} · {rec.why.skipped} {tri(lang, "мәтін қалды", "текстов доступно", "texts available")}</>
            </p>
            <Button
              className="btn-hard bg-secondary text-secondary-foreground font-bold mt-2 min-h-11"
              onClick={() => beginPack(rec.pack)}
            >
              <PlayCircle className="h-4 w-4 mr-1.5" aria-hidden />
              {d.reading.startText}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* diagnostics */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4" aria-hidden /> {d.reading.diagnostic}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button
              variant={diagnosticBefore ? "outline" : "default"}
              className="btn-hard min-h-11 font-semibold"
              onClick={() => DIAGNOSTIC_BEFORE && beginPack(DIAGNOSTIC_BEFORE, "before")}
              disabled={!DIAGNOSTIC_BEFORE}
            >
              {d.reading.diagnosticBefore}
              {diagnosticBefore && <Badge className="ml-2 bg-success">{d.reading.diagnosticDone}</Badge>}
            </Button>
            <Button
              variant={diagnosticAfter ? "outline" : "default"}
              className="btn-hard min-h-11 font-semibold"
              onClick={() => DIAGNOSTIC_AFTER && beginPack(DIAGNOSTIC_AFTER, "after")}
              disabled={!DIAGNOSTIC_AFTER}
            >
              {d.reading.diagnosticAfter}
              {diagnosticAfter && <Badge className="ml-2 bg-success">{d.reading.diagnosticDone}</Badge>}
            </Button>
          </div>
          {diagnosticBefore && diagnosticAfter && (
            <div className="rounded-lg bg-paper-deep/60 p-3 text-sm space-y-1">
              <p className="font-bold">{d.reading.growthTitle}</p>
              {SKILL_KEYS.map((s) => (
                <p key={s} className="font-code text-xs">
                  {d.reading.skills[s]}: {Math.round(diagnosticBefore.scores[s] * 100)}% →{" "}
                  <span className="text-success font-bold">{Math.round(diagnosticAfter.scores[s] * 100)}%</span>
                </p>
              ))}
              <p className="text-[11px] text-muted-foreground">{d.reading.diagnosticCaution}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* packs grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {REGULAR_PACKS.map((pack) => {
          const done = doneUnits.has(pack.id);
          const kinds = new Set(pack.questions.map((q) => q.kind));
          return (
            <Card
              key={pack.id}
              className={`cursor-pointer hover:bg-marker-soft/30 transition-colors ${done ? "opacity-70" : ""}`}
              onClick={() => beginPack(pack)}
            >
              <CardContent className="pt-4 pb-3 px-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-sm leading-snug">{pack.title[lang]}</h3>
                  {done && (
                    <Badge variant="outline" className="border-success text-success shrink-0">
                      ✓
                    </Badge>
                  )}
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {pack.questions.map((q) => (
                    <span
                      key={q.id}
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${SKILL_COLORS[q.skill]} border border-current/30`}
                      title={`${d.reading.skills[q.skill]} · L${q.level}`}
                    >
                      {q.skill === "locate" ? "L" : q.skill === "interpret" ? "I" : "E"}
                      {q.level}
                    </span>
                  ))}
                  {pack.blocks.some((b) => b.type === "table") && <span className="text-[10px] px-1.5 py-0.5 rounded border">▦</span>}
                  {pack.blocks.some((b) => b.type === "chart") && <span className="text-[10px] px-1.5 py-0.5 rounded border">▮</span>}
                  {pack.blocks.some((b) => b.type === "list") && <span className="text-[10px] px-1.5 py-0.5 rounded border">☰</span>}
                  {kinds.has("check") && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded border border-plum text-plum font-bold">
                      {tri(lang, "ЖИ", "ИИ", "AI")}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between mt-2">
                  <Button
                    size="sm"
                    className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
                    onClick={(e) => {
                      e.stopPropagation();
                      beginPack(pack);
                    }}
                  >
                    <PlayCircle className="h-4 w-4 mr-1" aria-hidden />
                    {done ? d.reading.continueText : d.reading.startText}
                  </Button>
                  <button
                    className="text-ink-faint hover:text-ink p-1.5 min-h-11 min-w-11"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPaperPack(pack);
                    }}
                    aria-label={d.common.print}
                    title={d.common.print}
                  >
                    <FileText className="h-4 w-4" aria-hidden />
                  </button>
                  {pack.passport && (
                    <button
                      className="text-ink-faint hover:text-ink p-1.5 min-h-11 min-w-11"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPassportFor(pack);
                      }}
                      aria-label="passport"
                    >
                      <ShieldQuestion className="h-4 w-4" aria-hidden />
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* offline demo replay entry */}
      <Card className="border-dashed">
        <CardContent className="pt-4 flex items-center gap-3">
          <RotateCcw className="h-5 w-5 text-secondary shrink-0" aria-hidden />
          <div className="flex-1">
            <p className="font-bold text-sm">{d.reading.demoOffline}</p>
            <p className="text-xs text-muted-foreground">{d.reading.demoOfflineBody}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="btn-hard bg-card min-h-11"
            onClick={() => setDemoOffline(true)}
          >
            {d.common.demo}
          </Button>
        </CardContent>
      </Card>

      {/* passport dialog */}
      <Dialog open={!!passportFor} onOpenChange={(o) => !o && setPassportFor(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">{passportFor?.title[lang]} — passport</DialogTitle>
            <DialogDescription>
              {tri(lang, "Мәтін паспорты: қалай жасалды және қалай тексерілді", "Паспорт текста: как создан и как проверен", "Text passport: how it was created and verified")}
            </DialogDescription>
          </DialogHeader>
          {passportFor?.passport && (
            <div className="text-sm space-y-1.5 font-code text-xs">
              <p>round: {passportFor.passport.round}</p>
              <p>method: {passportFor.passport.method}</p>
              {passportFor.passport.blindSolve && <p>blind-solve: {passportFor.passport.blindSolve}</p>}
              <p>
                issues: C{passportFor.passport.issues?.critical ?? 0}/M{passportFor.passport.issues?.major ?? 0}/m
                {passportFor.passport.issues?.minor ?? 0}
              </p>
              <p>proofread: {passportFor.passport.proofread}</p>
              {passportFor.source?.label && <p>source: {passportFor.source.label[lang]}</p>}
              {passportFor.passport.note && (
                <p className="font-sans text-xs">{passportFor.passport.note[lang]}</p>
              )}
            </div>
          )}
          <p className="text-xs text-muted-foreground border-l-4 border-secondary pl-3">
            {d.reading.aiNote}
          </p>
        </DialogContent>
      </Dialog>

      {/* resume dialog */}
      <Dialog open={resumeAsk} onOpenChange={(o) => {
        if (!o) setResumeDismissed(session?.textId ?? null);
      }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{d.reading.resumeTitle}</DialogTitle>
            <DialogDescription>{d.reading.resumeBody}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2">
            <Button
              className="btn-hard bg-primary text-primary-foreground font-bold flex-1 min-h-11"
              onClick={() => {
                const pack = PACKS.find((x) => x.id === session?.textId);
                if (pack) setActivePack(pack);
              }}
            >
              {d.reading.resumeYes}
            </Button>
            <Button
              variant="outline"
              className="btn-hard bg-card flex-1 min-h-11"
              onClick={() => {
                setResumeDismissed(session?.textId ?? null);
                clearSession();
              }}
            >
              {d.reading.resumeNo}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <QRShare
        d={d}
        lang={lang}
        open={qrOpen}
        onOpenChange={setQrOpen}
        tag={profile?.identity ?? ""}
        name={profile?.name ?? ""}
        grade={profile?.grade ?? 7}
        streak={streakDays}
        traceTotal={traceTotal}
        theta={theta}
        attempts={attempts}
      />

      {/* join class dialog */}
      <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{d.common.joinClass}</DialogTitle>
            <DialogDescription>
              {tri(
                lang,
                "Мұғалімнен сынып кодын сұра (мысалы: ABC-123). Жауаптарың автоматты синхрондалады.",
                "Спроси у учителя код класса (например: ABC-123). Твои ответы синхронизируются автоматически.",
                "Ask your teacher for the class code (e.g. ABC-123). Your answers sync automatically."
              )}
            </DialogDescription>
          </DialogHeader>
          <Input
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 7))}
            placeholder={d.common.classPh}
            className="bg-card font-code text-lg tracking-widest min-h-12"
            aria-label={d.teacher.classCode}
          />
          <DialogFooter className="flex-row gap-2">
            <Button
              className="btn-hard bg-primary text-primary-foreground font-bold flex-1 min-h-11"
              disabled={!/^[A-Z]{3}-\d{3}$/.test(joinCode)}
              onClick={() => {
                setClassCode(joinCode);
                setJoinOpen(false);
              }}
            >
              {d.common.done}
            </Button>
            {classCode && (
              <Button
                variant="outline"
                className="btn-hard bg-card min-h-11"
                onClick={() => {
                  setClassCode(null);
                  setJoinOpen(false);
                }}
              >
                {d.common.delete}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* paper mode — printable student sheet + teacher key */}
      {paperPack && (
        <PaperMode pack={paperPack} lang={lang} onClose={() => setPaperPack(null)} />
      )}
    </div>
  );
}
