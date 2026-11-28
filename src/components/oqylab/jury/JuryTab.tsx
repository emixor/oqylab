"use client";

// ============================================================
// JuryTab — «Жюри» THE STAGE KIT for a live demo in front of a
// jury (akimat / ministry / fund). Everything is deterministic
// and offline: the manifesto hero, a 32-pseudonym class (never
// real names), the printable Astana sheet (3 tasks / 2 minutes),
// the "as if photographed" honest OMR stand-in, the judge
// challenge with live scoring, the Contrast Theatre (why a plain
// AI chatbot fails the same text OqyLab trains) and the stage
// console with the 5:00 countdown + airplane-mode proof.
// ============================================================

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useOqyLab } from "@/lib/oqylab/store";
import { useOqyX } from "@/lib/oqylab/xstore";
import { t } from "@/lib/oqylab/i18n";
import { SKILL_KEYS } from "@/lib/oqylab/engine";
import { pickBi, type Lang, type Pack } from "@/lib/oqylab/schema";
import {
  CONTRAST_THEATRE,
  JURY_STRINGS,
  asIfPhotographed,
  judgeChallengeCard,
  juryClass,
  scoreJudgeChallenge,
  type JudgeTask,
  type JuryStudent,
} from "@/lib/oqylab/jury";
import { packById } from "@/data/packs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import {
  Camera,
  CheckCircle2,
  FileText,
  Gavel,
  ListChecks,
  MessageSquare,
  Pause,
  Plane,
  Play,
  Printer,
  RotateCcw,
  Sparkles,
  Timer,
  Users,
} from "lucide-react";

const STAGE_SECONDS = 5 * 60; // the 5:00 stage countdown

// the four Órleu-Hack plot packs approved for the stage sheet
const JURY_PACK_IDS = ["stove-co", "water-shutdown", "heating-bill", "akimat-fair"] as const;

/** mm:ss with zero-padded minutes (clock face, HallTab pattern). */
function mmss(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

type SheetState = { pack: Pack; tasks: JudgeTask[] };

/** Chunky pack chip used by both the sheet picker and the challenge picker. */
function PackChip({
  pack,
  active,
  lang,
  onPick,
}: {
  pack: Pack;
  active: boolean;
  lang: Lang;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-label={pack.title[lang]}
      className={`btn-hard min-h-11 rounded-lg border-2 px-3 py-2 text-sm font-semibold leading-snug ${
        active
          ? "border-ink bg-secondary text-secondary-foreground"
          : "border-ink bg-card text-ink hover:bg-marker-soft/40 transition-colors"
      }`}
    >
      {pack.title[lang]}
    </button>
  );
}

export function JuryTab() {
  const profile = useOqyLab((s) => s.profile);
  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);
  const s = JURY_STRINGS[lang];

  // extension store — the jury run history (as-if + challenge)
  const juryRuns = useOqyX((st) => st.juryRuns);
  const addJuryRun = useOqyX((st) => st.addJuryRun);

  const packs = useMemo(
    () =>
      JURY_PACK_IDS.map((id) => packById(id)).filter((p): p is Pack => Boolean(p)),
    []
  );

  // ----- the jury class (deterministic 32 pseudonyms) -----
  // two independent calls prove determinism on stage: same seed →
  // same roster, every time (the note under the roster shows it)
  const [roster, setRoster] = useState<{ a: JuryStudent[]; b: JuryStudent[] } | null>(null);

  // ----- the Astana sheet (print-page) -----
  const [sheetPackId, setSheetPackId] = useState<string>("stove-co");
  const [sheet, setSheet] = useState<SheetState | null>(null);

  // ----- "as if photographed" (honest OMR stand-in) -----
  const [asIf, setAsIf] = useState<ReturnType<typeof asIfPhotographed> | null>(null);

  // ----- the judge challenge (live scoring) -----
  const [chPackId, setChPackId] = useState<string>("stove-co");
  const [challenge, setChallenge] = useState<SheetState | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [verdict, setVerdict] = useState<ReturnType<typeof scoreJudgeChallenge> | null>(null);

  // ----- the stage console: 5:00 countdown -----
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(STAGE_SECONDS);
  const timerDone = left <= 0;

  // ONE interval, cleaned up on pause / done / unmount; the
  // updater self-clamps at 0 so the clock can never run past
  // 5:00 — the `timerDone` flip re-runs the effect and clears
  // the interval without creating a new one (HallTab pattern)
  useEffect(() => {
    if (!running || timerDone) return;
    const id: ReturnType<typeof setInterval> = setInterval(() => {
      setLeft((sec) => Math.max(0, sec - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [running, timerDone]);

  // ----- quick scene jumps (anchor-less scrollIntoView) -----
  const classRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const omrRef = useRef<HTMLDivElement>(null);
  const theatreRef = useRef<HTMLDivElement>(null);
  const scrollTo = (ref: RefObject<HTMLDivElement | null>) =>
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  // ----- actions -----

  const createJuryClass = () => setRoster({ a: juryClass(), b: juryClass() });

  const makeSheet = () => {
    const pack = packById(sheetPackId);
    if (!pack) return;
    setSheet({ pack, tasks: judgeChallengeCard(pack) });
  };

  const runAsIf = () => {
    const r = asIfPhotographed();
    setAsIf(r);
    // one jury run per click — the stage log
    addJuryRun({
      ts: Date.now(),
      mode: "as-if",
      headline: pickBi(r.headline, lang),
      scores: {
        locate: r.perSkill.locate.correct,
        interpret: r.perSkill.interpret.correct,
        evaluate: r.perSkill.evaluate.correct,
      },
    });
  };

  const startChallenge = () => {
    const pack = packById(chPackId);
    if (!pack) return;
    setChallenge({ pack, tasks: judgeChallengeCard(pack) });
    setAnswers([]);
    setVerdict(null);
  };

  const pickAnswer = (i: number, letter: string) => {
    setAnswers((a) => {
      const next = [...a];
      next[i] = letter;
      return next;
    });
  };

  const allAnswered =
    !!challenge && challenge.tasks.every((_, i) => (answers[i] ?? "").trim().length > 0);

  const submitChallenge = () => {
    if (!challenge || !allAnswered) return;
    const r = scoreJudgeChallenge(answers, challenge.tasks, challenge.pack);
    setVerdict(r);
    addJuryRun({
      ts: Date.now(),
      mode: "challenge",
      headline: pickBi(r.headline, lang),
      scores: { correct: r.correct, total: r.total },
    });
  };

  return (
    <div className="space-y-4 pb-8">
      {/* 1 — manifesto hero: kk is always the hero line, ru below */}
      <section className="no-print rounded-xl border-2 border-ink bg-paper-deep/40 px-4 py-6 text-center space-y-3">
        <Badge variant="outline" className="border-2 border-ink font-code font-semibold">
          <Gavel className="h-3.5 w-3.5" aria-hidden /> {s.title}
        </Badge>
        <h1 className="text-2xl md:text-4xl font-bold leading-tight">{s.manifesto}</h1>
        <p className="text-base md:text-xl text-ink-soft">{s.manifestRu}</p>
        <p className="text-sm text-ink-faint">{s.subtitle}</p>
      </section>

      {/* 2 — create the jury class: 32 pseudonyms, deterministic */}
      <div ref={classRef} className="no-print">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4" aria-hidden />
              {s.createClass}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {!roster ? (
              <Button
                className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
                onClick={createJuryClass}
                aria-label={s.createClass}
              >
                <Users className="h-4 w-4 mr-1.5" aria-hidden /> {s.createClass}
              </Button>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-primary text-primary-foreground font-bold">
                    {s.students32}
                  </Badge>
                  <Button
                    variant="outline"
                    className="btn-hard bg-card min-h-11 font-semibold"
                    onClick={() => setRoster(null)}
                    aria-label={s.reset}
                  >
                    <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden /> {s.reset}
                  </Button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-64 overflow-y-auto oqy-scroll p-1">
                  {roster.a.map((st) => (
                    <Badge
                      key={st.id}
                      variant="outline"
                      className="w-full justify-center border-2 border-ink py-1.5 font-code font-semibold"
                    >
                      {st.pseudonym}
                    </Badge>
                  ))}
                </div>
                <p className="font-code text-xs text-ink-faint">
                  juryClass(2026) ×2 → {roster.a[0]?.pseudonym} = {roster.b[0]?.pseudonym} ·{" "}
                  {roster.a.length}/{roster.b.length}
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 3 — the Astana sheet: 3 tasks, printable */}
      <div ref={sheetRef}>
        <Card>
          <CardHeader className="pb-2 no-print">
            <CardTitle className="text-base flex items-center gap-2">
              <Printer className="h-4 w-4" aria-hidden />
              {s.astanaSheet}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="no-print flex flex-wrap gap-2">
              {packs.map((p) => (
                <PackChip
                  key={p.id}
                  pack={p}
                  lang={lang}
                  active={sheetPackId === p.id}
                  onPick={() => {
                    setSheetPackId(p.id);
                    setSheet(null);
                  }}
                />
              ))}
            </div>
            {!sheet ? (
              <div className="no-print">
                <Button
                  className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
                  onClick={makeSheet}
                  aria-label={s.astanaSheet}
                >
                  <FileText className="h-4 w-4 mr-1.5" aria-hidden /> {s.astanaSheet}
                </Button>
              </div>
            ) : (
              <>
                <div className="no-print flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    className="btn-hard bg-card min-h-11 font-semibold"
                    onClick={() => window.print()}
                    aria-label={d.common.print}
                  >
                    <Printer className="h-4 w-4 mr-1.5" aria-hidden /> {d.common.print}
                  </Button>
                  <Button
                    variant="outline"
                    className="btn-hard bg-card min-h-11 font-semibold"
                    onClick={() => setSheet(null)}
                    aria-label={s.reset}
                  >
                    <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden /> {s.reset}
                  </Button>
                </div>
                {/* the printable sheet itself (prints alone: everything
                    else on this tab carries no-print) */}
                <div className="print-page rounded-xl border-2 border-ink bg-card p-4 md:p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b-2 border-ink pb-3">
                    <div className="min-w-0">
                      <p className="font-bold text-base md:text-lg leading-snug">
                        {sheet.pack.title[lang]}
                      </p>
                      <p className="text-xs font-code text-ink-soft mt-0.5">{s.astanaSheet}</p>
                    </div>
                    <Badge
                      variant="outline"
                      className="border-2 border-ink font-code font-bold shrink-0"
                    >
                      {sheet.tasks.length}
                    </Badge>
                  </div>
                  {sheet.tasks.map((task, i) => (
                    <div key={task.qid} className="space-y-1.5">
                      <p className="font-semibold leading-snug">
                        <span className="font-code font-bold mr-2">{i + 1}.</span>
                        {task.prompt[lang]}
                      </p>
                      {task.options.length > 0 && (
                        <ul className="space-y-1 pl-5">
                          {task.options.map((o) => (
                            <li key={o.letter} className="text-sm text-ink-soft leading-snug">
                              <span className="font-code font-bold mr-1.5">{o.letter})</span>
                              {o.text[lang]}
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="font-code text-ink-soft pl-1 pt-1">___</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 4 — "as if photographed": the honest OMR stand-in */}
      <div ref={omrRef} className="no-print">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Camera className="h-4 w-4" aria-hidden />
              {s.asIf}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
              onClick={runAsIf}
              aria-label={s.asIf}
            >
              <Camera className="h-4 w-4 mr-1.5" aria-hidden /> {s.asIf}
            </Button>
            {asIf && (
              <div className="btn-hard rounded-xl border-2 border-ink bg-paper-deep/40 p-4 space-y-3">
                <p className="font-bold text-2xl md:text-4xl leading-tight">{asIf.headline[lang]}</p>
                <div className="space-y-2">
                  {SKILL_KEYS.map((k) => {
                    const r = asIf.perSkill[k];
                    const full = r.correct === r.total;
                    return (
                      <div key={k} className="flex items-center gap-3">
                        <span className="text-xs md:text-sm font-semibold w-32 md:w-40 shrink-0">
                          {d.reading.skills[k]}
                        </span>
                        <div
                          className="h-2.5 flex-1 rounded-full bg-paper-deep overflow-hidden border border-ink/20"
                          aria-hidden
                        >
                          <div
                            className={`h-full ${full ? "bg-success" : "bg-coral"}`}
                            style={{ width: `${(r.correct / r.total) * 100}%` }}
                          />
                        </div>
                        <span
                          className={`font-code font-bold text-lg w-12 text-right ${
                            full ? "text-success" : "text-coral"
                          }`}
                        >
                          {r.correct}/{r.total}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-ink-faint">
                  <span className="font-code">OMR</span> → {d.tabs.teacher}
                </p>
              </div>
            )}
            {juryRuns.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {juryRuns.slice(0, 3).map((r, i) => (
                  <Badge
                    key={`${r.ts}-${i}`}
                    variant="outline"
                    className="border-2 border-ink/40 font-code text-xs text-ink-soft"
                  >
                    {r.mode} · {r.headline}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 5 — the judge challenge: paper answers go back in live */}
      <Card className="no-print">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <ListChecks className="h-4 w-4" aria-hidden />
            {s.challenge}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {packs.map((p) => (
              <PackChip
                key={p.id}
                pack={p}
                lang={lang}
                active={chPackId === p.id}
                onPick={() => {
                  setChPackId(p.id);
                  setChallenge(null);
                  setAnswers([]);
                  setVerdict(null);
                }}
              />
            ))}
          </div>
          {!challenge ? (
            <Button
              className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
              onClick={startChallenge}
              aria-label={s.challenge}
            >
              <ListChecks className="h-4 w-4 mr-1.5" aria-hidden /> {s.challenge}
            </Button>
          ) : (
            <>
              <div className="space-y-4">
                {challenge.tasks.map((task, i) => (
                  <div key={task.qid} className="space-y-2">
                    <p className="font-semibold text-sm md:text-base leading-snug">
                      <span className="font-code font-bold mr-2">{i + 1}.</span>
                      {task.prompt[lang]}
                    </p>
                    {task.options.length > 0 ? (
                      <div className="grid gap-2" role="radiogroup" aria-label={task.prompt[lang]}>
                        {task.options.map((o) => {
                          const picked = (answers[i] ?? "") === o.letter;
                          return (
                            <button
                              key={o.letter}
                              type="button"
                              role="radio"
                              aria-checked={picked}
                              aria-label={`${i + 1} · ${o.letter}`}
                              onClick={() => pickAnswer(i, o.letter)}
                              className={`btn-hard min-h-11 rounded-lg border-2 px-3 py-2.5 flex items-start gap-2.5 text-left transition-colors ${
                                picked
                                  ? "border-ink bg-primary text-primary-foreground"
                                  : "border-ink bg-card hover:bg-marker-soft/40"
                              }`}
                            >
                              <span className="font-code font-bold w-7 h-7 shrink-0 rounded-md bg-paper-deep text-ink flex items-center justify-center">
                                {o.letter}
                              </span>
                              <span className="text-sm font-semibold leading-snug pt-1">
                                {o.text[lang]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      // numeric top-up (no letters) — a free-answer line
                      <Input
                        value={answers[i] ?? ""}
                        onChange={(e) => pickAnswer(i, e.target.value)}
                        aria-label={task.prompt[lang]}
                        className="border-2 border-ink bg-card min-h-11"
                      />
                    )}
                  </div>
                ))}
              </div>
              <Button
                className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
                disabled={!allAnswered}
                onClick={submitChallenge}
                aria-label={s.submit}
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" aria-hidden /> {s.submit}
              </Button>
              {verdict && (
                <div className="btn-hard rounded-xl border-2 border-ink bg-paper-deep/50 p-4 space-y-2 text-center">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">
                    {s.verdict}
                  </p>
                  <p
                    className={`font-code font-bold text-3xl md:text-4xl leading-none ${
                      verdict.correct === verdict.total ? "text-success" : "text-coral"
                    }`}
                  >
                    {verdict.correct}/{verdict.total}
                  </p>
                  <p className="text-sm text-ink-soft">{verdict.headline[lang]}</p>
                  <Badge className="bg-success text-white font-semibold">
                    <CheckCircle2 className="h-3 w-3" aria-hidden /> {s.juryScored}
                  </Badge>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* 6 — contrast theatre: instant answer vs guiding question */}
      <div ref={theatreRef} className="no-print">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="h-4 w-4" aria-hidden />
              {s.theatre}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              {/* LEFT — a simulated "ordinary AI": summarises and hands
                  over the answer; no training happens */}
              <div className="rounded-xl border-2 border-ink/50 bg-paper-deep/40 p-3 md:p-4 space-y-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">
                    {CONTRAST_THEATRE.label[lang]}
                  </p>
                  <p className="text-sm font-bold">{CONTRAST_THEATRE.shortcutIntro[lang]}</p>
                </div>
                <div className="space-y-2">
                  <div className="rounded-lg border-2 border-ink/30 bg-card px-3 py-2">
                    <p className="text-sm leading-snug">
                      {CONTRAST_THEATRE.shortcutSummary[lang]}
                    </p>
                  </div>
                  <div className="rounded-lg border-2 border-coral bg-coral/10 px-3 py-2">
                    <p className="text-sm font-semibold text-coral leading-snug">
                      {CONTRAST_THEATRE.shortcutAnswer[lang]}
                    </p>
                  </div>
                </div>
              </div>
              {/* RIGHT — OqyLab: the guiding question only, never the answer */}
              <div className="rounded-xl border-2 border-ink bg-card p-3 md:p-4 space-y-3">
                <p className="text-lg font-bold flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-primary" aria-hidden />
                  {CONTRAST_THEATRE.ourIntro[lang]}
                </p>
                <div className="space-y-2">
                  <div className="rounded-lg border-2 border-ink bg-card px-3 py-2">
                    <p className="text-sm font-semibold leading-snug">
                      {CONTRAST_THEATRE.ourQuestion[lang]}
                    </p>
                  </div>
                  <div className="rounded-lg border-2 border-success bg-success/10 px-3 py-2">
                    <p className="text-sm font-semibold text-success leading-snug">
                      {CONTRAST_THEATRE.ourHint[lang]}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <p className="hand-note text-base md:text-lg text-center">{s.manifesto}</p>
          </CardContent>
        </Card>
      </div>

      {/* 7 — stage console: 5:00 countdown + scene jumps + airplane */}
      <Card className="no-print">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2 flex-wrap">
            <Timer className="h-4 w-4" aria-hidden />
            {s.stage}
            {timerDone && (
              <Badge className="bg-success text-white font-bold">{d.common.done}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">
                {s.countdown}
              </p>
              <p
                className={`font-code font-bold tabular-nums leading-none text-5xl md:text-7xl pt-1 ${
                  timerDone ? "text-success" : ""
                }`}
              >
                {mmss(left)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {running && !timerDone ? (
                <Button
                  variant="outline"
                  className="btn-hard bg-card min-h-11 font-semibold"
                  onClick={() => setRunning(false)}
                  aria-label={s.stop}
                >
                  <Pause className="h-4 w-4 mr-1.5" aria-hidden /> {s.stop}
                </Button>
              ) : (
                <Button
                  className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
                  onClick={() => setRunning(true)}
                  disabled={timerDone}
                  aria-label={s.start}
                >
                  <Play className="h-4 w-4 mr-1.5" aria-hidden /> {s.start}
                </Button>
              )}
              <Button
                variant="outline"
                className="btn-hard bg-card min-h-11 font-semibold"
                onClick={() => {
                  setRunning(false);
                  setLeft(STAGE_SECONDS);
                }}
                aria-label={s.reset2}
              >
                <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden /> {s.reset2}
              </Button>
            </div>
          </div>
          <Separator />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="btn-hard bg-card min-h-11 font-semibold"
              onClick={() => scrollTo(classRef)}
              aria-label={s.createClass}
            >
              <Users className="h-4 w-4 mr-1.5" aria-hidden /> {s.createClass}
            </Button>
            <Button
              variant="outline"
              className="btn-hard bg-card min-h-11 font-semibold"
              onClick={() => scrollTo(sheetRef)}
              aria-label={s.astanaSheet}
            >
              <FileText className="h-4 w-4 mr-1.5" aria-hidden /> {s.astanaSheet}
            </Button>
            <Button
              variant="outline"
              className="btn-hard bg-card min-h-11 font-semibold"
              onClick={() => scrollTo(omrRef)}
              aria-label="OMR"
            >
              <Camera className="h-4 w-4 mr-1.5" aria-hidden />
              <span className="font-code">OMR</span>
            </Button>
            <Button
              variant="outline"
              className="btn-hard bg-card min-h-11 font-semibold"
              onClick={() => scrollTo(theatreRef)}
              aria-label={s.theatre}
            >
              <MessageSquare className="h-4 w-4 mr-1.5" aria-hidden /> {s.theatre}
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-2 border-amber-ink bg-marker-soft/40 text-ink font-semibold"
            >
              <Plane className="h-3.5 w-3.5" aria-hidden /> {s.airplane}
            </Badge>
            <span className="text-xs text-ink-faint">→ {d.tabs.install}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
