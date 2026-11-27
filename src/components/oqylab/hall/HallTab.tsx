"use client";

// ============================================================
// HallTab — «Зал» projector mode for the one-computer
// classroom: a fixed 15-minute lesson arc (read → think →
// evidence → discuss) on the big screen, class evidence
// highlighting on the shared text, one giant question at a
// time (the answer key NEVER appears on the projector — it
// stays with the teacher), a collective hint ladder, row
// voting and the row duel. One big letter — legible from
// the last desk.
// ============================================================

import { useEffect, useState } from "react";
import { useOqyLab } from "@/lib/oqylab/store";
import { t } from "@/lib/oqylab/i18n";
import type { Lang, Pack, Skill } from "@/lib/oqylab/schema";
import { REGULAR_PACKS } from "@/data/packs";
import {
  HALL_STRINGS,
  LESSON_PHASES,
  phaseAt,
  phaseTotal,
  tallyVotes,
} from "@/lib/oqylab/hall";
import type { PhaseId } from "@/lib/oqylab/hall";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  ListChecks,
  Monitor,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Swords,
  Users,
  X,
} from "lucide-react";
import { TextReader } from "../reading/TextReader";
import { DuelMode } from "./DuelMode";

const LETTERS = "ABCDEFGH".split("");

const SKILL_COLORS: Record<Skill, string> = {
  locate: "text-skill-locate",
  interpret: "text-skill-interpret",
  evaluate: "text-skill-evaluate",
};

/** mm:ss with zero-padded minutes (clock face). */
function mmss(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function HallTab() {
  const profile = useOqyLab((s) => s.profile);
  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);
  const s = HALL_STRINGS[lang];

  const PHASE_LABELS: Record<PhaseId, string> = {
    read: s.phaseRead,
    think: s.phaseThink,
    evidence: s.phaseEvidence,
    discuss: s.phaseDiscuss,
  };

  // pack + projector state
  const [activePack, setActivePack] = useState<Pack | null>(null);
  const [showDuel, setShowDuel] = useState(false);
  // the 15-minute lesson clock
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  // question stage
  const [qIndex, setQIndex] = useState(0);
  const [classEvidence, setClassEvidence] = useState<string[]>([]);
  const [rungsShown, setRungsShown] = useState(0); // collective ladder 0..3
  const [row1Votes, setRow1Votes] = useState<number[]>([]);
  const [row2Votes, setRow2Votes] = useState<number[]>([]);

  // 15:00 reached — the whole arc is over (phaseAt → id null)
  const done = elapsed >= phaseTotal() * 60;

  // ---- the lesson clock: ONE interval, cleaned up on pause /
  // pack change / unmount — and hard-stopped once the 15 minutes
  // are up (the `done` flip re-runs this effect, which clears the
  // interval without creating a new one). The updater is pure
  // and self-clamps at 15:00 so the clock can never run past
  // the arc.
  useEffect(() => {
    if (!activePack || !running || done) return;
    const total = phaseTotal() * 60;
    const id: ReturnType<typeof setInterval> = setInterval(() => {
      setElapsed((e) => Math.min(total, e + 1));
    }, 1000);
    return () => clearInterval(id);
  }, [activePack, running, done]);

  const resetQuestionState = () => {
    setRungsShown(0);
    setRow1Votes([]);
    setRow2Votes([]);
  };

  const beginPack = (p: Pack) => {
    setActivePack(p);
    setShowDuel(false);
    setRunning(false);
    setElapsed(0);
    setQIndex(0);
    setClassEvidence([]);
    resetQuestionState();
  };

  const exitProjector = () => {
    setActivePack(null);
    setShowDuel(false);
    setRunning(false);
    setElapsed(0);
    setQIndex(0);
    setClassEvidence([]);
    resetQuestionState();
  };

  // prev/next — ladder rungs and row votes reset per question
  const gotoQuestion = (next: number) => {
    if (!activePack) return;
    setQIndex(Math.max(0, Math.min(activePack.questions.length - 1, next)));
    resetQuestionState();
  };

  // class evidence highlighting — the teacher taps sentences on
  // the big screen; the marker sweep is the class board
  const toggleEvidence = (id: string) => {
    setClassEvidence((sel) =>
      sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]
    );
  };

  const bumpVote = (row: 1 | 2, i: number) => {
    const upd = (arr: number[]) => {
      const next = [...arr];
      next[i] = (next[i] ?? 0) + 1;
      return next;
    };
    if (row === 1) setRow1Votes((v) => upd(v));
    else setRow2Votes((v) => upd(v));
  };

  // ---------- duel mode (rendered inside this tab) ----------

  if (activePack && showDuel) {
    return <DuelMode pack={activePack} lang={lang} onExit={() => setShowDuel(false)} />;
  }

  // ---------- pack picker (default view) ----------

  if (!activePack) {
    return (
      <div className="space-y-4 pb-4">
        <div>
          <h1 className="font-bold text-xl md:text-2xl flex items-center gap-2">
            <Monitor className="h-6 w-6" aria-hidden />
            {s.title}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{s.lessonPlan}</p>
          <p className="hand-note text-base text-ink-faint">{s.projectorHint}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {REGULAR_PACKS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => beginPack(p)}
              className="btn-hard bg-card border-2 border-ink rounded-lg p-4 text-left min-h-11 hover:bg-marker-soft/40 transition-colors"
            >
              <span className="flex items-start justify-between gap-2">
                <span className="font-bold text-sm md:text-base leading-snug">
                  {p.title[lang]}
                </span>
                <Badge variant="outline" className="border-2 border-ink font-code shrink-0">
                  {p.questions.length}
                </Badge>
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ---------- projector view ----------

  const phase = phaseAt(elapsed);
  const totalSec = phaseTotal() * 60;
  const q = activePack.questions[qIndex];
  const opts = q.options ?? [];
  const tally = tallyVotes(row1Votes, row2Votes);
  // rung 3 of the ladder is the evidence-pointer: soft-highlight
  // the accepted evidence on the shared text («с помощью»)
  const revealUnits = rungsShown >= 3 ? (q.acceptedEvidenceSets?.[0] ?? null) : null;
  const placeholder =
    q.kind === "numeric"
      ? d.reading.numericPh
      : q.kind === "open"
        ? d.reading.openAnswerPh
        : s.evidenceTap;

  return (
    <div className="space-y-4 pb-8">
      {/* top bar: pack title + duel + exit */}
      <Card>
        <CardContent className="pt-3 pb-3 px-4 flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="btn-hard bg-card min-h-11"
            onClick={exitProjector}
            aria-label={d.common.back}
          >
            <X className="h-4 w-4" aria-hidden />
          </Button>
          <div className="flex-1 min-w-0">
            <h2 className="font-bold leading-tight truncate">{activePack.title[lang]}</h2>
            <p className="text-xs text-ink-faint font-code truncate">{s.lessonPlan}</p>
          </div>
          <Button
            className="btn-hard bg-coral text-white font-bold min-h-11"
            onClick={() => setShowDuel(true)}
          >
            <Swords className="h-4 w-4 mr-1.5" aria-hidden />
            {s.duel}
          </Button>
        </CardContent>
      </Card>

      {/* the 15-minute lesson clock */}
      <Card>
        <CardContent className="pt-4 pb-4 px-4 space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">{s.clock}</p>
              <p
                className={`text-2xl md:text-4xl font-bold leading-tight ${
                  phase.id ? "" : "text-success"
                }`}
              >
                {phase.id ? PHASE_LABELS[phase.id] : d.common.done}
              </p>
              <p className="font-code text-sm text-ink-soft mt-1">
                {mmss(Math.min(elapsed, totalSec))} / {mmss(totalSec)}
              </p>
            </div>
            <p
              className={`font-code font-bold tabular-nums leading-none text-4xl md:text-6xl ${
                phase.id ? "" : "text-success"
              }`}
            >
              {mmss(phase.id ? phase.remaining : 0)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {running && !done ? (
              <Button
                variant="outline"
                className="btn-hard bg-card min-h-11 font-semibold"
                onClick={() => setRunning(false)}
              >
                <Pause className="h-4 w-4 mr-1.5" aria-hidden />
                {s.pause}
              </Button>
            ) : (
              <Button
                className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
                onClick={() => setRunning(true)}
                disabled={done}
              >
                <Play className="h-4 w-4 mr-1.5" aria-hidden />
                {s.start}
              </Button>
            )}
            <Button
              variant="outline"
              className="btn-hard bg-card min-h-11 font-semibold"
              onClick={() => {
                setRunning(false);
                setElapsed(0);
              }}
            >
              <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden />
              {s.reset}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* phase ribbon: 4 chips with per-phase minutes */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {LESSON_PHASES.map((p, i) => {
          const active = phase.index === i;
          const done = phase.index > i || phase.index === -1;
          return (
            <div
              key={p.id}
              className={`btn-hard rounded-lg border-2 px-3 py-2 flex items-center justify-between gap-2 ${
                active
                  ? "bg-primary text-primary-foreground border-ink"
                  : done
                    ? "bg-paper-deep text-ink-faint border-ink/40"
                    : "bg-card text-ink-soft border-ink"
              }`}
            >
              <span className="font-bold text-sm md:text-base leading-tight">
                {PHASE_LABELS[p.id]}
              </span>
              <span className="font-code text-xs md:text-sm shrink-0">{p.min}′</span>
            </div>
          );
        })}
      </div>

      {/* TEXT — class evidence highlighting on the big screen */}
      <section className="space-y-2">
        <p className="hand-note text-base md:text-lg flex items-center gap-2">
          <BookOpen className="h-4 w-4" aria-hidden />
          {s.evidenceTap}
        </p>
        <TextReader
          pack={activePack}
          lang={lang}
          selected={classEvidence}
          onToggle={toggleEvidence}
          revealEvidence={revealUnits}
          disabled={false}
        />
      </section>

      {/* QUESTION — giant prompt; the key stays with the teacher */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2 flex-wrap">
            <ListChecks className="h-4 w-4" aria-hidden />
            <span className="font-code">
              {qIndex + 1} / {activePack.questions.length}
            </span>
            <span className={`text-xs font-bold ${SKILL_COLORS[q.skill]}`}>
              {d.reading.skills[q.skill]}
            </span>
            <Badge
              variant="outline"
              aria-hidden
              className="border-2 border-ink font-code font-bold text-ink-soft"
            >
              ?
            </Badge>
            <span className="ml-auto flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="btn-hard bg-card min-h-11"
                onClick={() => gotoQuestion(qIndex - 1)}
                disabled={qIndex === 0}
                aria-label={d.common.back}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="btn-hard bg-card min-h-11"
                onClick={() => gotoQuestion(qIndex + 1)}
                disabled={qIndex === activePack.questions.length - 1}
                aria-label={s.nextQuestion}
              >
                <ChevronRight className="h-4 w-4" aria-hidden />
              </Button>
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {q.kind === "check" && q.aiClaim && (
            <div className="rounded-lg border-2 border-plum/50 bg-plum/10 px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-wide text-plum">
                {d.reading.aiClaimLabel}
              </p>
              <p className="text-lg md:text-2xl font-semibold mt-1 leading-snug">
                «{q.aiClaim[lang]}»
              </p>
            </div>
          )}
          <p className="text-2xl md:text-4xl lg:text-5xl font-bold leading-snug">
            {q.prompt[lang]}
          </p>

          {opts.length >= 2 ? (
            <div className="grid gap-2 md:gap-3">
              {opts.map((o, i) => (
                <div
                  key={o.id}
                  className="btn-hard bg-card border-2 border-ink rounded-xl px-4 py-3 md:py-4 flex items-start gap-3 md:gap-4"
                >
                  <span className="font-code font-bold text-xl md:text-3xl w-10 h-10 md:w-12 md:h-12 shrink-0 rounded-lg bg-paper-deep flex items-center justify-center">
                    {LETTERS[i] ?? String(i + 1)}
                  </span>
                  <span className="text-lg md:text-2xl font-semibold leading-snug pt-1">
                    {o.text[lang]}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="border-2 border-dashed border-ink/50 rounded-xl px-4 py-6 md:py-8 text-center space-y-1">
              <p className="text-lg md:text-2xl text-ink-soft">{placeholder}</p>
              {q.kind === "numeric" && q.numeric && q.numeric.unit && (
                <p className="font-code text-sm text-ink-faint">{q.numeric.unit[lang]}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* COLLECTIVE LADDER — one rung at a time */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="h-4 w-4" aria-hidden />
            {d.reading.hint}
            {rungsShown > 0 && (
              <span className="font-code text-xs text-ink-faint">{rungsShown}/3</span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            variant="outline"
            className="btn-hard bg-card min-h-11 font-semibold"
            onClick={() => setRungsShown((r) => Math.min(3, r + 1))}
            disabled={rungsShown >= 3}
          >
            <Lightbulb className="h-4 w-4 mr-1.5" aria-hidden />
            {s.revealLadder} {rungsShown > 0 && `(${rungsShown}/3)`}
          </Button>
          {rungsShown > 0 && (
            <ol className="space-y-2">
              {q.hints.slice(0, rungsShown).map((h, i) => (
                <li
                  key={i}
                  className="bg-paper-deep/70 border-l-4 border-secondary rounded-r-lg px-4 py-3"
                >
                  <p className="text-xs font-bold text-secondary uppercase tracking-wide">
                    {d.reading.hintStep} {i + 1}
                  </p>
                  <p className="text-xl md:text-3xl font-semibold leading-snug mt-0.5">
                    {h[lang]}
                  </p>
                </li>
              ))}
            </ol>
          )}
          {rungsShown >= 3 && (
            <p className="text-xs text-ink-faint">
              {d.reading.revealEvidence} · {d.reading.withHelp}
            </p>
          )}
        </CardContent>
      </Card>

      {/* ROW VOTING — +1 per option per row; engagement duel */}
      {opts.length >= 2 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2 flex-wrap">
              <Users className="h-4 w-4" aria-hidden />
              {tally.winner === 1 && (
                <Badge className="bg-primary text-primary-foreground font-bold">
                  {s.winnerRow1}
                </Badge>
              )}
              {tally.winner === 2 && (
                <Badge className="bg-secondary text-secondary-foreground font-bold">
                  {s.winnerRow2}
                </Badge>
              )}
              {tally.winner === 0 && tally.total > 0 && (
                <Badge variant="outline" className="border-2 border-ink font-bold">
                  {s.tie}
                </Badge>
              )}
              {tally.total === 0 && (
                <span className="text-sm font-normal text-ink-soft">
                  {s.voteRow1} · {s.voteRow2}
                </span>
              )}
              <span className="ml-auto font-code text-sm text-ink-soft">{tally.total}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 overflow-x-auto oqy-scroll">
              {/* option letters header */}
              <div className="flex items-center gap-2 min-w-max">
                <span className="w-24 shrink-0" aria-hidden />
                {opts.map((o, i) => (
                  <span
                    key={o.id}
                    className="w-14 shrink-0 text-center font-code font-bold text-lg"
                  >
                    {LETTERS[i] ?? String(i + 1)}
                  </span>
                ))}
              </div>
              {([1, 2] as const).map((row) => (
                <div key={row} className="flex items-center gap-2 min-w-max">
                  <span className="w-24 shrink-0 font-bold text-sm md:text-base">
                    {row === 1 ? s.row1 : s.row2}
                  </span>
                  {opts.map((o, i) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => bumpVote(row, i)}
                      aria-label={`${row === 1 ? s.voteRow1 : s.voteRow2} · ${
                        LETTERS[i] ?? String(i + 1)
                      }`}
                      className="btn-hard bg-card border-2 border-ink rounded-lg w-14 shrink-0 min-h-11 py-1.5 flex flex-col items-center justify-center gap-0.5"
                    >
                      <span className="font-code text-xl md:text-2xl font-bold leading-none">
                        {(row === 1 ? row1Votes[i] : row2Votes[i]) ?? 0}
                      </span>
                      <Plus className="h-3.5 w-3.5 text-ink-faint" aria-hidden />
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
