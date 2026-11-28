"use client";

// ============================================================
// GamesTab — «Дағдылар / Навыки»: the student engagement lane.
// Seven offline sections behind one scrollable nav:
//   1. Skill Tree    — θ + numeric tasks → tree stages
//   2. Badges        — LIVE evalBadges over the real store
//   3. Trap Museum   — wrong-then-corrected traps collected
//   4. WordTrain     — calm 8-round glossary drill
//   5. MazeReader    — branching fact → choice scenarios
//   6. Debate Arena  — defend an answer by citing evidence
//   7. TilDose       — 30-second retelling (typed or mic)
// Every effect that writes to a store converges (dedupe guards);
// every string comes from a strings object, never hardcoded.
// ============================================================

import { useEffect, useMemo, useRef, useState } from "react";
import { useOqyLab } from "@/lib/oqylab/store";
import { useOqyX } from "@/lib/oqylab/xstore";
import { t, TRAP_NAMES } from "@/lib/oqylab/i18n";
import { pickBi, tri, type Bi, type Block, type Lang, type Pack } from "@/lib/oqylab/schema";
import { REGULAR_PACKS, packById } from "@/data/packs";
import { TREE_PARTS, TREE_STRINGS, treeState } from "@/lib/oqylab/skilltree";
import { BADGES, BADGE_STRINGS, evalBadges, type BadgeInput } from "@/lib/oqylab/badges";
import { TRAP_CARDS, trapCard } from "@/lib/oqylab/traps";
import { GLOSSARY, GLOSSARY_STRINGS, type GlossEntry } from "@/lib/oqylab/glossary";
import { MAZES, MAZE_STRINGS, chooseNode, mazeById, startMaze } from "@/lib/oqylab/maze";
import { DEBATE_STRINGS, judgeDefense, startDebate, type DebateOpening } from "@/lib/oqylab/debate";
import { RETELL_STRINGS, scoreRetell, type RetellScore } from "@/lib/oqylab/retell";
import { GAMES_STRINGS } from "@/lib/oqylab/games";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  AlertCircle,
  Apple,
  ArrowLeft,
  ArrowRight,
  Award,
  BookCheck,
  BookMarked,
  Check,
  ClipboardCheck,
  Crosshair,
  Crown,
  Flame,
  Landmark,
  Lock,
  Map as MapIcon,
  MessageSquare,
  MessagesSquare,
  Mic,
  Moon,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sprout,
  Square,
  TrendingUp,
  TreePine,
  Trophy,
  X,
  type LucideIcon,
} from "lucide-react";

// ---------- tiny shared helpers ----------

type SectionId = "tree" | "badges" | "museum" | "wordtrain" | "maze" | "debate" | "retell";

const SECTION_ORDER: SectionId[] = [
  "tree",
  "badges",
  "museum",
  "wordtrain",
  "maze",
  "debate",
  "retell",
];

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="flex items-baseline gap-2 flex-wrap">
      <h3 className="text-lg font-black">{title}</h3>
      {subtitle ? <span className="hand-note text-sm">{subtitle}</span> : null}
    </div>
  );
}

function shuffle<T>(xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- main tab ----------

export function GamesTab() {
  const profile = useOqyLab((s) => s.profile);
  const lang: Lang = profile?.lang ?? "kk";
  const g = GAMES_STRINGS[lang];
  const [section, setSection] = useState<SectionId>("tree");
  // v2.1 — Quiet Mode: no counters, no ratings, no pressure
  const quietMode = useOqyX((s) => s.quietMode);
  const setQuiet = useOqyX((s) => s.setQuiet);

  const navMeta: Record<SectionId, { label: string; icon: LucideIcon }> = {
    tree: { label: g.navTree, icon: TreePine },
    badges: { label: g.navBadges, icon: Award },
    museum: { label: g.navMuseum, icon: Landmark },
    wordtrain: { label: g.navTrain, icon: BookMarked },
    maze: { label: g.navMaze, icon: MapIcon },
    debate: { label: g.navDebate, icon: MessagesSquare },
    retell: { label: g.navRetell, icon: Mic },
  };

  return (
    <div className="space-y-4">
      <div className="flex items-baseline gap-2 flex-wrap">
        <h2 className="text-xl font-black">{g.title}</h2>
        <span className="hand-note text-base">{g.subtitle}</span>
        <button
          onClick={() => setQuiet(!quietMode)}
          aria-pressed={quietMode}
          title={quietMode ? g.quietOff : g.quietOn}
          className={`btn-hard rounded-lg px-3 min-h-11 text-sm font-bold border-2 border-ink ml-auto ${
            quietMode ? "bg-secondary text-secondary-foreground" : "bg-card text-ink-soft"
          }`}
        >
          {quietMode ? g.quietOn : g.quietOff}
        </button>
      </div>

      <nav className="flex gap-2 overflow-x-auto oqy-scroll pb-2" aria-label={g.title}>
        {SECTION_ORDER.map((id) => {
          const meta = navMeta[id];
          const Icon = meta.icon;
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={active ? "true" : undefined}
              onClick={() => setSection(id)}
              className={`btn-hard shrink-0 rounded-lg px-3 min-h-11 font-bold text-sm flex items-center gap-1.5 whitespace-nowrap ${
                active ? "bg-ink text-paper" : "bg-card text-ink"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {meta.label}
            </button>
          );
        })}
      </nav>

      {quietMode && section !== "tree" && section !== "maze" ? (
        <Card className="border-2 border-dashed border-ink">
          <CardContent className="p-6 text-center space-y-2">
            <Moon className="h-8 w-8 mx-auto text-ink-soft" aria-hidden />
            <p className="font-semibold">{g.quietOn}</p>
            <p className="text-sm text-muted-foreground">{g.subtitle}</p>
          </CardContent>
        </Card>
      ) : (
        <>
      {section === "tree" && <SkillTreeSection lang={lang} />}
      {section === "badges" && <BadgesSection lang={lang} />}
      {section === "museum" && <MuseumSection lang={lang} />}
      {section === "wordtrain" && <WordTrainSection lang={lang} />}
      {section === "maze" && <MazeSection lang={lang} />}
      {section === "debate" && <DebateSection lang={lang} />}
      {section === "retell" && <RetellSection lang={lang} />}
        </>
      )}
    </div>
  );
}

// ============================================================
// 1. Skill Tree — roots (locate), trunk (interpret), crown
//    (evaluate), fruit (numeric). Stages from θ via treeState.
// ============================================================

type TreePartSkill = "locate" | "interpret" | "evaluate" | "fruit";

const PART_ICON: Record<TreePartSkill, LucideIcon> = {
  locate: Sprout,
  interpret: TrendingUp,
  evaluate: Crown,
  fruit: Apple,
};

const PART_COLOR: Record<TreePartSkill, string> = {
  locate: "text-skill-locate",
  interpret: "text-skill-interpret",
  evaluate: "text-skill-evaluate",
  fruit: "text-coral",
};

function SkillTreeSection({ lang }: { lang: Lang }) {
  const theta = useOqyLab((s) => s.theta);
  const attempts = useOqyLab((s) => s.attempts);
  const d = t(lang);
  const ts = TREE_STRINGS[lang];

  // numeric tasks done = attempts whose pack question kind is numeric
  const numericDone = useMemo(
    () =>
      attempts.filter((a) => {
        const q = packById(a.textId)?.questions.find((x) => x.id === a.questionId);
        return q?.kind === "numeric";
      }).length,
    [attempts]
  );

  const tree = treeState(theta, numericDone);

  // a tree, top to bottom: crown → trunk → roots, fruit on the side
  const order: TreePartSkill[] = ["evaluate", "interpret", "locate", "fruit"];

  return (
    <div className="space-y-3">
      <SectionHeader title={ts.title} subtitle={ts.subtitle} />
      <Card className="border-2 border-ink">
        <CardContent className="p-4">
          <div className="max-w-md mx-auto">
            {order.map((skill, i) => {
              const part = TREE_PARTS.find((p) => p.skill === skill);
              if (!part) return null;
              const Icon = PART_ICON[skill];
              const stage = tree[skill];
              const meta =
                skill === "fruit" ? `${numericDone} ${ts.fruitDone}` : `θ ${theta[skill].toFixed(1)}`;
              return (
                <div key={skill}>
                  {i > 0 && <div className="ml-[21px] h-4 w-0.5 bg-ink/30" aria-hidden />}
                  <div className="flex items-start gap-3">
                    <div
                      className={`h-11 w-11 shrink-0 rounded-full border-2 border-ink bg-card flex items-center justify-center ${PART_COLOR[skill]}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <span className="font-bold">
                          {part.name[lang]}
                          {skill !== "fruit" && (
                            <span className="text-ink-soft font-normal">
                              {" · "}
                              {d.reading.skills[skill]}
                            </span>
                          )}
                        </span>
                        <span className="font-code text-sm text-ink-soft">{stage}/5</span>
                      </div>
                      <p className="text-xs text-ink-soft mt-0.5">{part.hint[lang]}</p>
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        {Array.from({ length: 5 }, (_, i) => (
                          <span
                            key={i}
                            aria-hidden
                            className={`h-3.5 w-3.5 rounded-full border-2 border-ink ${
                              i < stage ? "bg-success" : "bg-paper-deep"
                            }`}
                          />
                        ))}
                        <span className="text-xs text-ink-faint font-code ml-1">{meta}</span>
                      </div>
                      {stage === 0 && <p className="text-xs text-ink-faint mt-1">{ts.locked}</p>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
      <p className="text-center hand-note text-sm">{ts.grow}</p>
    </div>
  );
}

// ============================================================
// 2. Badges — LIVE evaluation: evalBadges over the real store;
//    newly earned ids are written once (earnBadge dedupes, so
//    the effect converges on the next render).
// ============================================================

const BADGE_ICONS: Record<string, LucideIcon> = {
  ShieldCheck,
  TrendingUp,
  Crosshair,
  Flame,
  BookCheck,
  Map: MapIcon,
  BookMarked,
  MessageSquare,
  Mic,
  ClipboardCheck,
};

function BadgesSection({ lang }: { lang: Lang }) {
  const attempts = useOqyLab((s) => s.attempts);
  const streakDays = useOqyLab((s) => s.streakDays);
  const diagnosticBefore = useOqyLab((s) => s.diagnosticBefore);
  const diagnosticAfter = useOqyLab((s) => s.diagnosticAfter);
  const badges = useOqyX((s) => s.badges);
  const maze = useOqyX((s) => s.maze);
  const dictTaps = useOqyX((s) => s.dictTaps);
  const debateStats = useOqyX((s) => s.debateStats);
  const retells = useOqyX((s) => s.retells);
  const earnBadge = useOqyX((s) => s.earnBadge);

  const bs = BADGE_STRINGS[lang];

  const input: BadgeInput = useMemo(
    () => ({
      attempts: attempts.map((a) => ({
        outcome: a.outcome,
        evidenceOk: a.evidenceOk,
        hints: a.hints,
        trap: a.trap,
      })),
      streakDays,
      diagnosticBefore,
      diagnosticAfter,
      mazeFinished: maze.filter((m) => m.finished).length,
      dictTaps: dictTaps.length,
      debateWon: debateStats.won,
      retellScores: retells.map((r) => r.score),
    }),
    [attempts, streakDays, diagnosticBefore, diagnosticAfter, maze, dictTaps, debateStats, retells]
  );

  const earnedIds = badges.map((b) => b.id);
  const fresh = evalBadges(input, earnedIds);
  const freshKey = fresh.join(",");
  useEffect(() => {
    if (!freshKey) return;
    // earnBadge returns false for already-earned ids → converges
    for (const id of fresh) earnBadge(id);
  }, [freshKey]);

  const earnedMap = new Map(badges.map((b) => [b.id, b] as const));

  return (
    <div className="space-y-3">
      <SectionHeader title={bs.title} subtitle={bs.subtitle} />
      <p className="font-code text-xs text-ink-faint">
        {badges.length} {bs.of} {BADGES.length}
      </p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {BADGES.map((b) => {
          const rec = earnedMap.get(b.id);
          const Icon = BADGE_ICONS[b.icon] ?? ShieldCheck;
          return (
            <Card
              key={b.id}
              className={`relative ${rec ? "border-2 border-success" : "border-2 border-ink opacity-50"}`}
            >
              <CardContent className="p-3 space-y-1.5">
                {!rec && (
                  <Lock className="absolute top-2 right-2 h-4 w-4 text-ink-faint" aria-hidden />
                )}
                <Icon
                  className={`h-6 w-6 ${rec ? "text-success" : "text-ink-faint"}`}
                  aria-hidden
                />
                <p className="font-bold text-sm leading-snug">{b.name[lang]}</p>
                <p className="text-xs text-ink-soft leading-snug">{b.desc[lang]}</p>
                {rec ? (
                  <Badge variant="outline" className="border-success text-success text-[10px]">
                    {bs.earned} ·{" "}
                    {new Date(rec.earnedAt).toLocaleDateString(tri(lang, "kk-KZ", "ru-RU", "en-US"))}
                  </Badge>
                ) : (
                  <p className="text-[10px] text-ink-faint font-code">{bs.locked}</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================
// 3. Trap Museum — a trap is «caught» when the student answered
//    wrong on a question and later solved that same question
//    (full/almost). Detection is LIVE; catchTrap dedupes so the
//    effect converges.
// ============================================================

const ALL_TRAP_IDS = TRAP_CARDS.map((c) => c.trap);

function MuseumSection({ lang }: { lang: Lang }) {
  const attempts = useOqyLab((s) => s.attempts);
  const museumTraps = useOqyX((s) => s.museumTraps);
  const catchTrap = useOqyX((s) => s.catchTrap);

  const g = GAMES_STRINGS[lang];
  const bs = BADGE_STRINGS[lang];

  // wrong now, corrected later on the SAME question → caught
  const toCatch = useMemo(() => {
    const out = new Set<string>();
    for (const w of attempts) {
      if (w.outcome !== "wrong" || !w.trap) continue;
      const corrected = attempts.some(
        (a) =>
          a.textId === w.textId &&
          a.questionId === w.questionId &&
          (a.outcome === "full" || a.outcome === "almost") &&
          a.ts >= w.ts
      );
      if (corrected) out.add(w.trap);
    }
    return [...out].filter((id) => !museumTraps.includes(id));
  }, [attempts, museumTraps]);

  const toCatchKey = toCatch.join(",");
  useEffect(() => {
    if (!toCatchKey) return;
    // catchTrap ignores already-caught ids → converges
    for (const id of toCatch) catchTrap(id);
  }, [toCatchKey]);

  return (
    <div className="space-y-3">
      <SectionHeader title={g.museumTitle} subtitle={g.museumSubtitle} />
      <p className="font-code text-xs text-ink-faint">
        {museumTraps.length} {bs.of} {TRAP_CARDS.length}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ALL_TRAP_IDS.map((trapId) => {
          const c = trapCard(trapId);
          if (!c) return null;
          const caught = museumTraps.includes(trapId);
          return caught ? (
            <Card key={trapId} className="border-2 border-success">
              <CardContent className="p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-sm">{c.title[lang]}</p>
                  <Badge
                    variant="outline"
                    className="border-success text-success text-[10px] shrink-0"
                  >
                    {g.museumCaught}
                  </Badge>
                </div>
                <p className="text-[10px] font-bold uppercase text-ink-faint tracking-wide">
                  {g.museumWhy}
                </p>
                <p className="text-sm">{c.why[lang] ?? c.why.ru}</p>
                <Separator />
                <p className="text-[10px] font-bold uppercase text-ink-faint tracking-wide">
                  {g.museumTip}
                </p>
                <p className="text-sm hand-note">{c.tip[lang] ?? c.tip.ru}</p>
              </CardContent>
            </Card>
          ) : (
            <Card key={trapId} className="border-2 border-ink opacity-50 relative">
              <CardContent className="p-3 space-y-1 text-center">
                <Lock className="absolute top-2 right-2 h-4 w-4 text-ink-faint" aria-hidden />
                <p className="font-code text-3xl font-black py-1 text-ink-faint">?</p>
                <p className="font-bold text-sm">{TRAP_NAMES[trapId]?.[lang] ?? trapId}</p>
                <p className="text-[10px] text-ink-faint font-code">{g.museumLocked}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================
// 4. WordTrain — calm vocabulary drill, no timer. 8 rounds,
//    one headword + 4 glosses from the offline glossary.
// ============================================================

const ROUNDS = 8;

interface TrainRound {
  entry: GlossEntry;
  options: GlossEntry[];
}

interface TrainGame {
  rounds: TrainRound[];
  idx: number;
  picked: string | null;
  score: number;
  finished: boolean;
  newBest: boolean;
}

function buildRounds(): TrainRound[] {
  return shuffle(GLOSSARY)
    .slice(0, ROUNDS)
    .map((entry) => ({
      entry,
      options: shuffle([
        entry,
        ...shuffle(GLOSSARY.filter((e) => e.key !== entry.key)).slice(0, 3),
      ]),
    }));
}

function WordTrainSection({ lang }: { lang: Lang }) {
  const wordTrainBest = useOqyX((s) => s.wordTrainBest);
  const setWordTrainBest = useOqyX((s) => s.setWordTrainBest);
  const d = t(lang);
  const g = GAMES_STRINGS[lang];
  const gl = GLOSSARY_STRINGS[lang];

  const [game, setGame] = useState<TrainGame | null>(null);

  const start = () =>
    setGame({
      rounds: buildRounds(),
      idx: 0,
      picked: null,
      score: 0,
      finished: false,
      newBest: false,
    });

  // ---------- start screen ----------
  if (!game) {
    return (
      <div className="space-y-3">
        <SectionHeader title={g.trainTitle} subtitle={g.trainSubtitle} />
        <Card className="border-2 border-ink">
          <CardContent className="p-4 space-y-3">
            <p className="font-code text-sm text-ink-soft">
              {g.trainRound} 1–{ROUNDS} · {g.trainBest}: {wordTrainBest}/{ROUNDS}
            </p>
            <Button
              className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
              onClick={start}
            >
              <Play className="h-4 w-4 mr-2" aria-hidden />
              {g.play}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const pick = (key: string) => {
    if (game.picked !== null) return;
    setGame({
      ...game,
      picked: key,
      score: key === game.rounds[game.idx].entry.key ? game.score + 1 : game.score,
    });
  };

  const next = () => {
    if (game.idx + 1 < ROUNDS) {
      setGame({ ...game, idx: game.idx + 1, picked: null });
    } else {
      setWordTrainBest(game.score);
      setGame({ ...game, finished: true, newBest: game.score > wordTrainBest });
    }
  };

  // ---------- end screen ----------
  if (game.finished) {
    return (
      <div className="space-y-3">
        <SectionHeader title={g.trainTitle} subtitle={g.trainSubtitle} />
        <Card className="border-2 border-ink">
          <CardContent className="p-4 space-y-3 text-center">
            <p className="text-xs text-ink-faint">{g.trainFinish}</p>
            <p className="font-code text-4xl font-black">
              {game.score}/{ROUNDS}
            </p>
            <p
              className={`font-code text-sm ${
                game.newBest ? "text-success font-bold" : "text-ink-soft"
              }`}
            >
              {g.trainBest}: {wordTrainBest}/{ROUNDS}
            </p>
            <Button
              className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
              onClick={start}
            >
              <RotateCcw className="h-4 w-4 mr-2" aria-hidden />
              {d.common.retry}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ---------- live round ----------
  const round = game.rounds[game.idx];
  const correctKey = round.entry.key;
  const answered = game.picked !== null;

  return (
    <div className="space-y-3">
      <SectionHeader title={g.trainTitle} subtitle={g.trainSubtitle} />
      <p className="font-code text-xs text-ink-faint">
        {g.trainRound} {game.idx + 1}/{ROUNDS} · {game.score}
      </p>
      <Card className="border-2 border-ink">
        <CardContent className="p-4 space-y-3">
          <p className="text-2xl font-black text-center py-1">{round.entry[lang].word}</p>
          <div className="space-y-2">
            {round.options.map((o) => {
              let cls = "btn-hard bg-card min-h-11 w-full justify-start text-left font-normal";
              if (answered) {
                if (o.key === correctKey)
                  cls = "btn-hard bg-success/20 min-h-11 w-full justify-start text-left font-semibold";
                else if (o.key === game.picked)
                  cls = "btn-hard bg-coral/15 min-h-11 w-full justify-start text-left font-semibold";
              }
              return (
                <Button
                  key={o.key}
                  variant="outline"
                  className={cls}
                  disabled={answered}
                  onClick={() => pick(o.key)}
                >
                  {o[lang].gloss}
                </Button>
              );
            })}
          </div>
          {answered && (
            <>
              <p
                className={`text-sm font-bold flex items-center gap-1.5 ${
                  game.picked === correctKey ? "text-success" : "text-coral"
                }`}
              >
                {game.picked === correctKey ? (
                  <Check className="h-4 w-4" aria-hidden />
                ) : (
                  <X className="h-4 w-4" aria-hidden />
                )}
                {game.picked === correctKey ? g.trainCorrect : g.trainWrong}
              </p>
              <p className="text-sm">
                <span className="font-bold">{round.entry[lang].word}: </span>
                {round.entry[lang].gloss}
              </p>
              <p className="text-sm text-ink-soft">
                <span className="font-bold">{gl.example}: </span>
                {round.entry[lang].example}
              </p>
              <Button
                className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
                onClick={next}
              >
                {game.idx + 1 < ROUNDS ? d.common.next : d.common.done}
                <ArrowRight className="h-4 w-4 ml-2" aria-hidden />
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================
// 5. MazeReader — two branching scenarios. Progress persists
//    via setMaze on every transition (node / dead end / win).
// ============================================================

function MazeSection({ lang }: { lang: Lang }) {
  const maze = useOqyX((s) => s.maze);
  const setMaze = useOqyX((s) => s.setMaze);
  const d = t(lang);
  const ms = MAZE_STRINGS[lang];

  const [activeId, setActiveId] = useState<string | null>(null);
  const [deadEnd, setDeadEnd] = useState<{ explanation: Bi; factSid: string } | null>(null);

  const scenario = activeId != null ? mazeById(activeId) : null;
  const prog = activeId != null ? maze.find((m) => m.scenarioId === activeId) ?? null : null;

  const openScenario = (id: string) => {
    const sc = mazeById(id);
    if (!sc) return;
    const existing = maze.find((m) => m.scenarioId === id);
    if (!existing) {
      const st = startMaze(id);
      if (st) setMaze({ scenarioId: st.scenarioId, node: st.node, deadEnds: [], finished: false });
    } else if (existing.finished) {
      // replay from the start
      setMaze({ scenarioId: sc.id, node: sc.start, deadEnds: [], finished: false });
    }
    setDeadEnd(null);
    setActiveId(id);
  };

  // ---------- picker ----------
  if (!scenario || !prog) {
    return (
      <div className="space-y-3">
        <SectionHeader title={ms.title} subtitle={ms.subtitle} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MAZES.map((sc) => {
            const p = maze.find((m) => m.scenarioId === sc.id) ?? null;
            const visited = p
              ? p.finished
                ? sc.nodes.length
                : Math.max(0, sc.nodes.findIndex((n) => n.id === p.node) + 1)
              : 0;
            return (
              <Card key={sc.id} className="border-2 border-ink">
                <CardContent className="p-4 space-y-2">
                  <p className="font-bold">{sc.title[lang]}</p>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {sc.nodes.map((n, i) => (
                      <span
                        key={n.id}
                        aria-hidden
                        className={`h-2.5 w-2.5 rounded-full border border-ink ${
                          i < visited ? "bg-success" : "bg-paper-deep"
                        }`}
                      />
                    ))}
                    <span className="font-code text-xs text-ink-faint ml-1">
                      {ms.progress} {visited}/{sc.nodes.length}
                    </span>
                  </div>
                  <Button
                    className="btn-hard bg-primary text-primary-foreground font-bold min-h-11 w-full"
                    onClick={() => openScenario(sc.id)}
                  >
                    {p?.finished ? (
                      <RotateCcw className="h-4 w-4 mr-2" aria-hidden />
                    ) : (
                      <Play className="h-4 w-4 mr-2" aria-hidden />
                    )}
                    {p ? (p.finished ? ms.start : d.reading.continueText) : ms.start}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  const total = scenario.nodes.length;
  const visited = prog.finished
    ? total
    : Math.max(0, scenario.nodes.findIndex((n) => n.id === prog.node) + 1);
  const node = scenario.nodes.find((n) => n.id === prog.node) ?? null;

  // the fact a dead end cites: factSid "fN" → node "nN"
  const deadFact = deadEnd
    ? (scenario.nodes.find((n) => n.id === `n${deadEnd.factSid.slice(1)}`)?.fact[lang] ?? null)
    : null;

  const onChoose = (choiceId: string) => {
    if (!node) return;
    const r = chooseNode(scenario, node.id, choiceId);
    const deadEnds = [...prog.deadEnds];
    if (r.kind === "deadEnd" && !deadEnds.includes(choiceId)) deadEnds.push(choiceId);
    if (r.kind === "node" && r.node) {
      setDeadEnd(null);
      setMaze({ scenarioId: scenario.id, node: r.node, deadEnds, finished: false });
    } else if (r.kind === "deadEnd" && r.deadEnd) {
      setDeadEnd(r.deadEnd);
      setMaze({ scenarioId: scenario.id, node: node.id, deadEnds, finished: false });
    } else {
      setDeadEnd(null);
      setMaze({ scenarioId: scenario.id, node: node.id, deadEnds, finished: true });
    }
  };

  // ---------- won ----------
  if (prog.finished) {
    return (
      <div className="space-y-3">
        <SectionHeader title={pickBi(scenario.title, lang)} subtitle={ms.subtitle} />
        <Card className="border-2 border-success bg-success/10">
          <CardContent className="p-6 space-y-3 text-center">
            <Trophy className="h-10 w-10 mx-auto text-success" aria-hidden />
            <p className="font-black text-lg">{ms.win}</p>
            <div className="flex gap-2 justify-center flex-wrap">
              <Button
                className="btn-hard bg-card font-bold min-h-11"
                onClick={() => openScenario(scenario.id)}
              >
                <RotateCcw className="h-4 w-4 mr-2" aria-hidden />
                {ms.start}
              </Button>
              <Button
                className="btn-hard bg-card font-bold min-h-11"
                onClick={() => setActiveId(null)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" aria-hidden />
                {d.common.back}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ---------- broken progress (unknown node) ----------
  if (!node) {
    return (
      <div className="space-y-3">
        <SectionHeader title={pickBi(scenario.title, lang)} subtitle={ms.subtitle} />
        <Button
          className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
          onClick={() => openScenario(scenario.id)}
        >
          <RotateCcw className="h-4 w-4 mr-2" aria-hidden />
          {ms.start}
        </Button>
      </div>
    );
  }

  // ---------- live node ----------
  return (
    <div className="space-y-3">
      <SectionHeader title={pickBi(scenario.title, lang)} subtitle={ms.subtitle} />
      <div className="flex items-center gap-1.5 flex-wrap">
        {scenario.nodes.map((n, i) => (
          <span
            key={n.id}
            aria-hidden
            className={`h-2.5 w-2.5 rounded-full border border-ink ${
              i < visited ? "bg-success" : "bg-paper-deep"
            }`}
          />
        ))}
        <span className="font-code text-xs text-ink-faint ml-1">
          {ms.progress} {visited}/{total}
        </span>
        <Button
          variant="ghost"
          className="ml-auto h-8 min-h-8 text-xs text-ink-soft"
          onClick={() => setActiveId(null)}
        >
          {d.common.back}
        </Button>
      </div>

      <Card className="border-2 border-ink bg-marker-soft">
        <CardContent className="p-4 space-y-1">
          <p className="text-[10px] font-bold uppercase text-ink-faint tracking-wide">{ms.fact}</p>
          <p className="text-lg font-bold leading-snug">{node.fact[lang]}</p>
        </CardContent>
      </Card>

      <p className="font-bold">{node.question[lang]}</p>

      <div className="space-y-2">
        {node.choices.map((c) => (
          <Button
            key={c.id}
            variant="outline"
            className="btn-hard bg-card min-h-11 w-full justify-start text-left font-normal"
            onClick={() => onChoose(c.id)}
          >
            {c.text[lang]}
          </Button>
        ))}
      </div>

      {deadEnd && (
        <Card className="border-2 border-coral bg-coral/10">
          <CardContent className="p-4 space-y-2">
            <p className="font-bold text-coral">{ms.deadEnd}</p>
            <p className="text-sm">{deadEnd.explanation[lang]}</p>
            {deadFact && (
              <div className="rounded-lg bg-marker-soft border-l-4 border-amber-ink p-2 space-y-0.5">
                <p className="text-[10px] font-bold uppercase text-ink-faint tracking-wide">
                  {ms.why}
                </p>
                <p className="text-sm font-semibold">{deadFact}</p>
              </div>
            )}
            <Button
              className="btn-hard bg-card font-bold min-h-11"
              onClick={() => setDeadEnd(null)}
            >
              <RotateCcw className="h-4 w-4 mr-2" aria-hidden />
              {ms.retry}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// 6. Debate Arena — pick a pack + a choice question; the offline
//    opponent challenges with distractor «why» texts (never the
//    correct option). Defense = citing an accepted evidence set.
// ============================================================

interface EvidenceUnit {
  id: string;
  label: string;
}

function dataUnits(block: Block, lang: Lang): EvidenceUnit[] {
  if (block.type === "table") {
    return block.rows.map((r) => ({
      id: r.rid,
      label: `${block.title[lang]}: ${r.cells.map((c) => c.text[lang]).join(" · ")}`,
    }));
  }
  if (block.type === "list") {
    return block.items.map((i) => ({
      id: i.iid,
      label: `${block.title[lang]}: ${i.text[lang]}`,
    }));
  }
  if (block.type === "chart") {
    return block.bars.map((b) => ({
      id: b.bid,
      label: `${block.title[lang]}: ${b.label[lang]} — ${b.value}`,
    }));
  }
  return [];
}

function EvidenceBoard({
  pack,
  lang,
  selected,
  onToggle,
}: {
  pack: Pack;
  lang: Lang;
  selected: string[];
  onToggle: (id: string) => void;
}) {
  const toggleProps = (id: string) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-pressed": selected.includes(id),
    onClick: () => onToggle(id),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onToggle(id);
      }
    },
  });

  return (
    <div className="max-h-96 overflow-y-auto oqy-scroll rounded-lg border-2 border-ink bg-card p-3 space-y-3">
      {pack.blocks.map((b) => {
        if (b.type === "prose") {
          return (
            <p key={b.id} className="leading-relaxed text-sm">
              {b.sentences.map((s) => (
                <span
                  key={s.sid}
                  {...toggleProps(s.sid)}
                  className={`cursor-pointer rounded-sm ${
                    selected.includes(s.sid) ? "bg-marker" : "hover:bg-marker-soft"
                  }`}
                >
                  {s.text[lang]}{" "}
                </span>
              ))}
            </p>
          );
        }
        const units = dataUnits(b, lang);
        if (units.length === 0) return null;
        return (
          <div key={b.id} className="space-y-1">
            <p className="text-[10px] font-bold uppercase text-ink-faint tracking-wide">
              {b.title[lang]}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {units.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  aria-pressed={selected.includes(u.id)}
                  onClick={() => onToggle(u.id)}
                  className={`rounded-full border-2 border-ink px-3 py-1 text-xs font-code text-left max-w-full truncate ${
                    selected.includes(u.id) ? "bg-marker" : "bg-card"
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DebateSection({ lang }: { lang: Lang }) {
  const debateStats = useOqyX((s) => s.debateStats);
  const addDebate = useOqyX((s) => s.addDebate);
  const d = t(lang);
  const ds = DEBATE_STRINGS[lang];
  const g = GAMES_STRINGS[lang];

  const [packId, setPackId] = useState(REGULAR_PACKS[0]?.id ?? "");
  const pack = packById(packId) ?? REGULAR_PACKS[0];
  const debateQs = useMemo(
    () => pack.questions.filter((q) => q.kind === "choice" || q.kind === "check"),
    [pack]
  );
  const [qidRaw, setQid] = useState(debateQs[0]?.id ?? "");
  // derived (no effect needed): if the pack changed and the raw id
  // went stale, fall back to the first eligible question
  const qid = debateQs.some((q) => q.id === qidRaw) ? qidRaw : debateQs[0]?.id ?? "";

  const [opening, setOpening] = useState<DebateOpening | null>(null);
  const [counterIdx, setCounterIdx] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [verdict, setVerdict] = useState<{
    verdict: "grounded" | "ungrounded";
    feedback: Bi;
  } | null>(null);
  const [over, setOver] = useState<null | "won" | "lost">(null);

  const question = pack.questions.find((q) => q.id === qid) ?? null;

  const units = useMemo(() => {
    const out: EvidenceUnit[] = [];
    for (const b of pack.blocks) {
      if (b.type === "prose") {
        b.sentences.forEach((s) => out.push({ id: s.sid, label: pickBi(s.text, lang) }));
      } else {
        out.push(...dataUnits(b, lang));
      }
    }
    return out;
  }, [pack, lang]);

  const start = () => {
    if (!question) return;
    const op = startDebate(pack, question.id);
    if (!op) return;
    setOpening(op);
    setCounterIdx(0);
    setSelected([]);
    setVerdict(null);
    setOver(null);
  };

  const toggle = (id: string) =>
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const respond = () => {
    if (!opening || !question || verdict || over) return;
    const v = judgeDefense(selected, question.acceptedEvidenceSets ?? [], true);
    setVerdict(v);
    if (v.verdict === "grounded") {
      addDebate(true);
      setOver("won");
    }
  };

  const again = () => {
    if (!opening) return;
    if (counterIdx + 1 < opening.counters.length) {
      setCounterIdx(counterIdx + 1);
      setSelected([]);
      setVerdict(null);
    } else {
      setOver("lost");
    }
  };

  // ---------- pick screen ----------
  if (!opening) {
    return (
      <div className="space-y-3">
        <SectionHeader title={ds.title} subtitle={ds.subtitle} />
        <Card className="border-2 border-ink">
          <CardContent className="p-4 space-y-3">
            <p className="font-code text-xs text-ink-faint">
              {debateStats.won} {g.debateWonLabel} · {debateStats.defended} {g.debateDefendedLabel}
            </p>
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase text-ink-faint tracking-wide">
                {g.pickPack}
              </p>
              <Select value={packId} onValueChange={setPackId}>
                <SelectTrigger className="w-full min-h-11 border-2 border-ink bg-card font-semibold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REGULAR_PACKS.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.title[lang]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase text-ink-faint tracking-wide">
                {g.pickQuestion}
              </p>
              <Select value={qid} onValueChange={setQid}>
                <SelectTrigger className="w-full min-h-11 border-2 border-ink bg-card font-semibold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {debateQs.map((q) => (
                    <SelectItem key={q.id} value={q.id}>
                      {`${q.id} · ${d.reading.skills[q.skill]} · ${pickBi(q.prompt, lang).slice(0, 70)}${
                        pickBi(q.prompt, lang).length > 70 ? "…" : ""
                      }`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
              disabled={!question}
              onClick={start}
            >
              <Play className="h-4 w-4 mr-2" aria-hidden />
              {g.play}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ---------- live debate ----------
  const quote = selected
    .map((sid) => units.find((u) => u.id === sid)?.label)
    .filter((x): x is string => Boolean(x))
    .join(" ");

  return (
    <div className="space-y-3">
      <SectionHeader title={ds.title} subtitle={ds.subtitle} />

      <Card className="border-2 border-ink">
        <CardContent className="p-4 space-y-2">
          <Badge variant="outline" className="border-amber-ink text-amber-ink font-normal">
            <AlertCircle className="h-3 w-3 mr-1" aria-hidden />
            {g.debateNoReveal}
          </Badge>
          <p className="text-base font-bold leading-snug">{opening.claim[lang]}</p>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {opening.counters.slice(0, counterIdx + 1).map((c, i) => (
          <div
            key={i}
            className={`rounded-lg p-3 border-2 ${
              i === counterIdx ? "border-ink bg-paper-deep" : "border-ink/30 bg-paper-deep/50"
            }`}
          >
            <p className="text-[10px] font-bold uppercase text-ink-faint tracking-wide">
              {ds.opponent}
            </p>
            <p className="text-sm">{c.text[lang]}</p>
          </div>
        ))}
      </div>

      {over === null && (
        <>
          <p className="text-xs text-ink-faint">{ds.citeHint}</p>
          <EvidenceBoard pack={pack} lang={lang} selected={selected} onToggle={toggle} />
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
              disabled={selected.length === 0 || verdict !== null}
              onClick={respond}
            >
              <MessageSquare className="h-4 w-4 mr-2" aria-hidden />
              {ds.respond}
            </Button>
            {selected.length > 0 && (
              <span className="font-code text-xs text-ink-soft">
                {ds.you}: {selected.length}
              </span>
            )}
          </div>
        </>
      )}

      {verdict && (
        <Card
          className={
            verdict.verdict === "grounded"
              ? "border-2 border-success bg-success/10"
              : "border-2 border-coral bg-coral/10"
          }
        >
          <CardContent className="p-4 space-y-2">
            <p className="font-bold">
              {ds.verdict}: {verdict.verdict === "grounded" ? ds.grounded : ds.ungrounded}
            </p>
            {quote && (
              <p className="text-sm text-ink-soft italic">
                {ds.you}: «{quote}»
              </p>
            )}
            <p className="text-sm">{verdict.feedback[lang]}</p>
            {verdict.verdict === "ungrounded" && over === null && (
              <Button className="btn-hard bg-card font-bold min-h-11" onClick={again}>
                <RotateCcw className="h-4 w-4 mr-2" aria-hidden />
                {ds.again}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {over !== null && (
        <Card className={over === "won" ? "border-2 border-success" : "border-2 border-ink"}>
          <CardContent className="p-4 space-y-3">
            <p className="font-black">{g.summaryTitle}</p>
            {over === "won" ? (
              <p className="font-bold text-success flex items-center gap-2">
                <Trophy className="h-5 w-5" aria-hidden />
                {ds.win}
              </p>
            ) : (
              <p className="font-bold text-coral flex items-center gap-2">
                <X className="h-5 w-5" aria-hidden />
                {ds.ungrounded}
              </p>
            )}
            <p className="font-code text-xs text-ink-faint">
              {debateStats.won} {g.debateWonLabel} · {debateStats.defended} {g.debateDefendedLabel}
            </p>
            <div className="flex gap-2 flex-wrap">
              <Button
                className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
                onClick={start}
              >
                <RotateCcw className="h-4 w-4 mr-2" aria-hidden />
                {ds.again}
              </Button>
              <Button
                className="btn-hard bg-card font-bold min-h-11"
                onClick={() => setOpening(null)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" aria-hidden />
                {d.common.back}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// 7. TilDose — the 30-second retelling coach. Typed input
//    always works; SpeechRecognition (kk-KZ / ru-RU) is a bonus
//    when the browser has it. Scoring is pure string work.
// ============================================================

interface SpeechAlt {
  transcript: string;
}
interface SpeechItem {
  0: SpeechAlt;
  isFinal: boolean;
}
interface SpeechEvent {
  resultIndex: number;
  results: ArrayLike<SpeechItem>;
}
interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: unknown) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type SpeechRecCtor = new () => SpeechRecLike;
interface SpeechRecWindow {
  SpeechRecognition?: SpeechRecCtor;
  webkitSpeechRecognition?: SpeechRecCtor;
}

function RetellSection({ lang }: { lang: Lang }) {
  const retells = useOqyX((s) => s.retells);
  const addRetell = useOqyX((s) => s.addRetell);
  const rs = RETELL_STRINGS[lang];
  const g = GAMES_STRINGS[lang];

  const [packId, setPackId] = useState(REGULAR_PACKS[0]?.id ?? "");
  const pack = packById(packId) ?? REGULAR_PACKS[0];

  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [usedMic, setUsedMic] = useState(false);
  const [result, setResult] = useState<RetellScore | null>(null);
  const [micOk, setMicOk] = useState(false);

  const recRef = useRef<SpeechRecLike | null>(null);
  const baseRef = useRef("");

  // mic availability after mount (keeps SSR markup stable)
  useEffect(() => {
    const SR = window as unknown as SpeechRecWindow;
    setMicOk(Boolean(SR.SpeechRecognition ?? SR.webkitSpeechRecognition));
  }, []);

  // stop the recognizer when the section unmounts
  useEffect(
    () => () => {
      recRef.current?.abort();
      recRef.current = null;
    },
    []
  );

  const stopRec = () => {
    recRef.current?.stop();
    setListening(false);
  };

  const toggleRec = () => {
    if (listening) {
      stopRec();
      return;
    }
    const SR = window as unknown as SpeechRecWindow;
    const Ctor = SR.SpeechRecognition ?? SR.webkitSpeechRecognition;
    if (!Ctor) return;
    try {
      const rec = new Ctor();
      rec.lang = tri(lang, "kk-KZ", "ru-RU", "en-US");
      rec.interimResults = true;
      rec.continuous = true;
      rec.onresult = (e) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) {
            baseRef.current = `${baseRef.current} ${r[0].transcript}`.trim();
          } else {
            interim += r[0].transcript;
          }
        }
        setText(interim ? `${baseRef.current} ${interim}`.trim() : baseRef.current);
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      baseRef.current = text;
      recRef.current = rec;
      setUsedMic(true);
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const finish = () => {
    if (listening) stopRec();
    const r = scoreRetell(text, pack, lang);
    setResult(r);
    addRetell({
      packId: pack.id,
      score: r.score,
      anchors: r.anchors,
      ts: Date.now(),
      mode: usedMic && text.trim() ? "mic" : "typed",
    });
  };

  const reset = () => {
    if (listening) stopRec();
    setText("");
    baseRef.current = "";
    setResult(null);
    setUsedMic(false);
  };

  // anchors → the prose sentences the retelling covered
  const anchorSents = (result?.anchors ?? [])
    .map((sid) => {
      for (const b of pack.blocks) {
        if (b.type !== "prose") continue;
        const hit = b.sentences.find((s) => s.sid === sid);
        if (hit) return hit;
      }
      return null;
    })
    .filter((s): s is { sid: string; text: Bi } => s !== null);

  return (
    <div className="space-y-3">
      <SectionHeader title={rs.title} subtitle={rs.subtitle} />

      <div className="space-y-1">
        <p className="text-xs font-bold uppercase text-ink-faint tracking-wide">{g.pickPack}</p>
        <Select value={packId} onValueChange={setPackId}>
          <SelectTrigger className="w-full min-h-11 border-2 border-ink bg-card font-semibold">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {REGULAR_PACKS.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.title[lang]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {result ? (
        <Card
          className={
            result.score >= 2
              ? "border-2 border-success"
              : result.score === 1
                ? "border-2 border-amber-ink"
                : "border-2 border-coral"
          }
        >
          <CardContent className="p-4 space-y-2">
            <p className="font-black text-lg">
              {result.score}/2 · {rs[`score${result.score}`]}
            </p>
            <p className="text-sm">{result.feedback[lang]}</p>
            <p className="text-xs font-bold text-ink-faint">
              {rs.anchorsFound}: {result.anchors.length}
            </p>
            {anchorSents.length > 0 && (
              <div className="space-y-1 max-h-48 overflow-y-auto oqy-scroll">
                {anchorSents.map((s) => (
                  <p
                    key={s.sid}
                    className="text-sm bg-marker-soft rounded-sm px-2 py-1 border-l-4 border-amber-ink"
                  >
                    {s.text[lang]}
                  </p>
                ))}
              </div>
            )}
            <Button
              className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
              onClick={reset}
            >
              <RotateCcw className="h-4 w-4 mr-2" aria-hidden />
              {rs.again}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-2 border-ink">
          <CardContent className="p-4 space-y-3">
            <p className="text-sm font-semibold">{pack.title[lang]}</p>
            {micOk ? (
              <div className="flex gap-2 flex-wrap items-center">
                <Button
                  className={`btn-hard font-bold min-h-11 ${
                    listening ? "bg-coral text-paper" : "bg-card"
                  }`}
                  onClick={toggleRec}
                >
                  {listening ? (
                    <Square className="h-4 w-4 mr-2" aria-hidden />
                  ) : (
                    <Mic className="h-4 w-4 mr-2" aria-hidden />
                  )}
                  {listening ? rs.stop : rs.record}
                </Button>
                {listening && (
                  <span className="hand-note text-sm flex items-center gap-1">
                    <Sparkles className="h-4 w-4" aria-hidden />
                    {rs.listening}
                  </span>
                )}
              </div>
            ) : (
              <p className="text-xs font-code text-ink-faint">{rs.micHidden}</p>
            )}
            <Textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                baseRef.current = e.target.value;
              }}
              placeholder={rs.type}
              className="border-2 border-ink bg-card min-h-28 text-base"
            />
            <Button
              className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
              disabled={!text.trim()}
              onClick={finish}
            >
              <Check className="h-4 w-4 mr-2" aria-hidden />
              {rs.done}
            </Button>
          </CardContent>
        </Card>
      )}

      {retells.length > 0 && (
        <div className="flex gap-1.5 flex-wrap items-center">
          {retells.slice(0, 5).map((r, i) => (
            <span
              key={`${r.ts}-${i}`}
              className="font-code text-xs rounded-full border-2 border-ink px-2 py-0.5 bg-card"
            >
              {r.score}/2
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
