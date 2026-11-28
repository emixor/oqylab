"use client";

// ============================================================
// TeacherTab — the command center v2 (W5):
//   KPI · heat map students×skills + guessed-without-trace column ·
//   confidently-wrong (top) · tomorrow groups · trap ranking ·
//   «что делать завтра» + printable mini-sheet · demo class ·
//   CSV (BOM + ; + injection guard) · invite/class panel ·
//   scan panel · insights (rule-based always + AI aggregates-only).
// All analytics consume a UNIFORM Learner pipeline: local, demo,
// class-synced, scanned — same AttemptLite shape.
// ============================================================

import { useEffect, useMemo, useState } from "react";
import { useOqyLab, type AttemptRec } from "@/lib/oqylab/store";
import { t, TRAP_NAMES } from "@/lib/oqylab/i18n";
import { tri, type Lang, type Skill, type Trap } from "@/lib/oqylab/schema";
import { PACKS, REGULAR_PACKS, packById } from "@/data/packs";
import {
  SKILL_KEYS,
  trapFalls,
  isConfidentlyWrong,
  type AttemptLite,
} from "@/lib/oqylab/engine";
import { generateDemoClass, type DemoLearner } from "@/lib/oqylab/demo";
import { trapCard, trapPlan} from "@/lib/oqylab/traps";
import { downloadCsv } from "@/lib/oqylab/csv";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck,
  Download,
  Flame,
  GraduationCap,
  Printer,
  QrCode,
  Radar,
  Sparkles,
  Users,
  Wrench,
} from "lucide-react";
import { ScanPanel, type ScannedLearner } from "./ScanPanel";
import { ClassPanel } from "./ClassPanel";
import { InsightsPanel } from "./InsightsPanel";
import { StudioPanel } from "./StudioPanel";
import { OmrPanel } from "./OmrPanel";
import { PairsPanel } from "./PairsPanel";

// ---------- uniform learner pipeline ----------

export interface Learner {
  id: string;
  name: string;
  identity: string;
  grade?: number;
  attempts: AttemptLite[];
  source: "local" | "demo" | "class" | "scan";
  demo?: boolean;
}

function skillAvg(attempts: AttemptLite[], skill: Skill): { pct: number; n: number } {
  const rows = attempts.filter((a) => a.skill === skill && a.firstTry !== false);
  const n = rows.length;
  if (n === 0) return { pct: 0, n: 0 };
  return { pct: Math.round((rows.reduce((s, a) => s + (a.score ?? 0), 0) / n) * 100), n };
}

function guessedShare(attempts: AttemptLite[]): number {
  const rows = attempts.filter((a) => a.outcome);
  if (rows.length === 0) return 0;
  const guessed = rows.filter(
    (a) => a.outcome === "partial_guess" || (a.outcome === "almost" && a.evidenceOk !== 2)
  ).length;
  return Math.round((guessed / rows.length) * 100);
}

function topTrapOf(attempts: AttemptLite[]): Trap | null {
  const falls = trapFalls(attempts);
  const entries = Object.entries(falls).filter(([, n]) => n > 0);
  if (entries.length === 0) return null;
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0] as Trap;
}

function heatClass(pct: number, n: number): string {
  if (n === 0) return "bg-muted text-ink-faint";
  if (pct < 50) return "bg-coral/25 text-ink";
  if (pct < 75) return "bg-marker/60 text-ink";
  return "bg-success/30 text-ink";
}

export function TeacherTab() {
  const profile = useOqyLab((s) => s.profile);
  const localAttempts = useOqyLab((s) => s.attempts);
  const theta = useOqyLab((s) => s.theta);
  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);

  const [demoOn, setDemoOn] = useState(false);
  const [scanned, setScanned] = useState<ScannedLearner[]>([]);
  const [classLearners, setClassLearners] = useState<Learner[]>([]);
  const [miniSheetTrap, setMiniSheetTrap] = useState<Trap | null>(null);

  // scoped printing: only the mini-sheet dialog prints (W5)
  useEffect(() => {
    if (miniSheetTrap) document.body.classList.add("printing-only");
    else document.body.classList.remove("printing-only");
    return () => document.body.classList.remove("printing-only");
  }, [miniSheetTrap]);

  const learners: Learner[] = useMemo(() => {
    const list: Learner[] = [];
    if (localAttempts.length > 0 && profile) {
      list.push({
        id: "local",
        name: profile.name,
        identity: profile.identity,
        grade: profile.grade,
        attempts: localAttempts as AttemptLite[],
        source: "local",
      });
    }
    if (demoOn) {
      for (const dl of generateDemoClass()) {
        list.push({
          id: dl.id,
          name: dl.name,
          identity: dl.identity,
          grade: dl.grade,
          attempts: dl.attempts as AttemptLite[],
          source: "demo",
          demo: true,
        });
      }
    }
    for (const s of scanned) {
      list.push({
        id: `scan-${s.identity}`,
        name: s.name,
        identity: s.identity,
        grade: s.grade,
        attempts: s.attempts as AttemptLite[],
        source: "scan",
      });
    }
    list.push(...classLearners);
    return list;
  }, [localAttempts, profile, demoOn, scanned, classLearners]);

  // ---------- aggregates ----------

  const allAttempts = useMemo(() => learners.flatMap((l) => l.attempts), [learners]);

  const confidentlyWrong = useMemo(
    () =>
      learners.flatMap((l) =>
        l.attempts
          .filter((a) => isConfidentlyWrong(a))
          .map((a) => ({ learner: l, attempt: a }))
      ),
    [learners]
  );

  const trapStats = useMemo(() => {
    const falls = trapFalls(allAttempts);
    // exposure: per attempt, count the trap-tagged distractors of its question
    const exposure: Record<Trap, number> = {
      word_match: 0,
      near_detail: 0,
      outside_knowledge: 0,
      overgeneralize: 0,
      opposite: 0,
      misread_table: 0,
    };
    for (const a of allAttempts) {
      const pack = packById(a.textId ?? "");
      const q = pack?.questions.find((x) => x.id === a.questionId);
      if (!q?.options) continue;
      for (const o of q.options) {
        if (o.trap) exposure[o.trap]++;
      }
    }
    const rows = (Object.keys(falls) as Trap[]).map((trap) => ({
      trap,
      falls: falls[trap],
      exposure: exposure[trap],
    }));
    return rows.sort((a, b) => b.falls - a.falls || b.exposure - a.exposure);
  }, [allAttempts]);

  const tomorrowGroups = useMemo(() => {
    return SKILL_KEYS.map((skill) => {
      const members = learners.filter((l) => {
        const avg = skillAvg(l.attempts, skill);
        return avg.n > 0 && avg.pct < 50;
      });
      if (members.length === 0) return null;
      // 3 recommended tasks: packs with this skill, not-done first, easier first
      const doneBy = new Set(
        members.flatMap((m) => m.attempts.map((a) => a.textId))
      );
      const recs = REGULAR_PACKS.filter((p) =>
        p.questions.some((q) => q.skill === skill)
      )
        .map((p) => ({
          pack: p,
          done: doneBy.has(p.id),
          minLevel: Math.min(...p.questions.filter((q) => q.skill === skill).map((q) => q.level)),
        }))
        .sort((a, b) => Number(a.done) - Number(b.done) || a.minLevel - b.minLevel)
        .slice(0, 3);
      return { skill, members, recs };
    }).filter((x): x is NonNullable<typeof x> => x !== null);
  }, [learners]);

  const topTrap = trapStats[0]?.falls > 0 ? trapStats[0] : null;

  // mini-sheet: the unit with most distractors of the top trap
  const miniSheet = useMemo(() => {
    if (!topTrap) return null;
    let best: { packId: string; qId: string; count: number } | null = null;
    for (const p of REGULAR_PACKS) {
      for (const q of p.questions) {
        const count = q.options?.filter((o) => o.trap === topTrap.trap).length ?? 0;
        if (count > 0 && (!best || count > best.count)) best = { packId: p.id, qId: q.id, count };
      }
    }
    if (!best) return null;
    const pack = packById(best.packId)!;
    const q = pack.questions.find((x) => x.id === best!.qId)!;
    return { pack, q, count: best.count };
  }, [topTrap]);

  const kpi = {
    learners: learners.length,
    answers: allAttempts.length,
    avgTheta:
      learners.length === 0
        ? 0
        : Math.round(
            (learners.reduce(
              (s, l) => s + SKILL_KEYS.reduce((ss, k) => ss + skillAvg(l.attempts, k).pct, 0) / 3,
              0
            ) /
              learners.length) *
              10
          ) / 10,
    guessed: guessedShare(allAttempts),
  };

  const exportCsv = () => {
    const rows: Array<Array<string | number | null>> = [
      [
        tri(lang, "Оқушы", "Ученик", "Student"),
        "Код",
        tri(lang, "Сынып", "Класс", "Grade"),
        `${tri(lang, "Іздеу", "Поиск", "Finding information")} %`,
        `${tri(lang, "Түсіну", "Понимание", "Making sense")} %`,
        `${tri(lang, "Бағалау", "Оценка", "Evaluating")} %`,
        tri(lang, "Жауаптар", "Ответов", "Answers"),
        d.teacher.guessedCol + " %",
        tri(lang, "Сенімді қате", "Уверенных ошибок", "Confident errors"),
        tri(lang, "Топ тұзақ", "Топ ловушка", "Top trap"),
        tri(lang, "Дереккөз", "Источник", "Source"),
      ],
      ...learners.map((l) => {
        const avgs = SKILL_KEYS.map((s) => skillAvg(l.attempts, s));
        const cw = l.attempts.filter(isConfidentlyWrong).length;
        return [
          l.name,
          l.identity,
          l.grade ?? "",
          avgs[0].n ? avgs[0].pct : "",
          avgs[1].n ? avgs[1].pct : "",
          avgs[2].n ? avgs[2].pct : "",
          l.attempts.length,
          guessedShare(l.attempts),
          cw,
          topTrapOf(l.attempts) ? TRAP_NAMES[topTrapOf(l.attempts)!]?.[lang] : "",
          l.demo ? d.teacher.demoFlag : l.source,
        ];
      }),
    ];
    downloadCsv(`oqylab-class-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };

  return (
    <div className="space-y-4 pb-4">
      <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
        <h1 className="font-bold text-xl flex items-center gap-2">
          <GraduationCap className="h-6 w-6 text-primary" aria-hidden />
          {d.teacher.title}
        </h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="btn-hard bg-card min-h-11" onClick={exportCsv}>
            <Download className="h-4 w-4 mr-1.5" aria-hidden /> {d.teacher.csv}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="btn-hard bg-card min-h-11 no-print"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4 mr-1.5" aria-hidden /> {d.teacher.print}
          </Button>
        </div>
      </div>

      {/* sources */}
      <Card>
        <CardContent className="pt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-ink-soft uppercase">{d.teacher.sources}:</span>
          <Badge variant="outline" className="border-2">
            {d.teacher.srcLocal}: {localAttempts.length > 0 ? 1 : 0}
          </Badge>
          <Button
            size="sm"
            variant={demoOn ? "default" : "outline"}
            className="btn-hard min-h-11 font-semibold"
            onClick={() => setDemoOn(!demoOn)}
          >
            <Flame className="h-4 w-4 mr-1.5" aria-hidden /> {d.teacher.demoClass}
            {demoOn && <Badge className="ml-2">{d.teacher.demoFlag}</Badge>}
          </Button>
          <Badge variant="outline" className="border-2">
            {d.teacher.srcScan}: {scanned.length}
          </Badge>
          <Badge variant="outline" className="border-2">
            {d.teacher.srcClass}: {classLearners.length}
          </Badge>
        </CardContent>
      </Card>

      {/* confidently wrong — top of the page */}
      <Card className={confidentlyWrong.length > 0 ? "border-2 border-coral" : ""}>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-coral" aria-hidden />
            {d.teacher.confidentlyWrong}
            {confidentlyWrong.length > 0 && (
              <Badge className="bg-coral text-white">{confidentlyWrong.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground mb-2">{d.teacher.confidentlyWrongHint}</p>
          {confidentlyWrong.length === 0 ? (
            <p className="text-sm text-success font-semibold">{d.teacher.noConfidentlyWrong}</p>
          ) : (
            <div className="max-h-40 overflow-y-auto oqy-scroll space-y-1">
              {confidentlyWrong.slice(0, 20).map(({ learner, attempt }, i) => (
                <div key={i} className="flex items-center gap-2 text-sm border-b border-border pb-1">
                  <span className="font-semibold">{learner.name}</span>
                  <span className="font-code text-xs text-ink-faint">{learner.identity}</span>
                  <span className="font-code text-xs">
                    {attempt.textId}/{attempt.questionId}
                  </span>
                  <Badge variant="outline" className="border-coral text-coral ml-auto">
                    {tri(lang, "сенімді × қате", "уверен × неверно", "confident × wrong")}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* KPI */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { icon: Users, label: d.teacher.learners, value: kpi.learners },
          { icon: BookOpen, label: d.teacher.answers, value: kpi.answers },
          { icon: GraduationCap, label: d.teacher.avgTheta, value: `${kpi.avgTheta}%` },
          { icon: Radar, label: d.teacher.guessedShare, value: `${kpi.guessed}%` },
        ].map(({ icon: Icon, label, value }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-4 px-4">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
              </p>
              <p className="font-code font-bold text-2xl mt-1">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* heat map */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{d.teacher.heat}</CardTitle>
          <p className="text-xs text-muted-foreground font-code">
            {d.teacher.heatLegend} · {d.teacher.guessedCol}
          </p>
        </CardHeader>
        <CardContent>
          {learners.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {d.teacher.littleData} · {d.teacher.demoClass}
            </p>
          ) : (
            <div className="overflow-x-auto oqy-scroll">
              <table className="w-full text-sm border-separate border-spacing-y-1 min-w-[540px]">
                <thead>
                  <tr className="text-xs text-ink-soft">
                    <th className="text-left pr-2">{d.teacher.roster}</th>
                    {SKILL_KEYS.map((s) => (
                      <th key={s} className="px-1 font-semibold">
                        {d.reading.skills[s]}
                      </th>
                    ))}
                    <th className="px-1">{d.teacher.guessedCol}</th>
                  </tr>
                </thead>
                <tbody>
                  {learners.map((l) => {
                    const guessed = guessedShare(l.attempts);
                    return (
                      <tr key={l.id}>
                        <td className="pr-2 whitespace-nowrap">
                          <span className="font-semibold">{l.name}</span>
                          {l.demo && (
                            <Badge variant="outline" className="ml-1.5 text-[9px] py-0">
                              {d.teacher.demoFlag}
                            </Badge>
                          )}
                          <span className="block font-code text-[10px] text-ink-faint">
                            {l.identity}
                          </span>
                        </td>
                        {SKILL_KEYS.map((s) => {
                          const { pct, n } = skillAvg(l.attempts, s);
                          return (
                            <td key={s} className="px-1">
                              <div
                                className={`rounded-md text-center font-code text-xs py-1.5 ${heatClass(pct, n)}`}
                                title={`n=${n}`}
                              >
                                {n === 0 ? "—" : `${pct}`}
                              </div>
                            </td>
                          );
                        })}
                        <td className="px-1">
                          <div
                            className={`rounded-md text-center font-code text-xs py-1.5 ${
                              guessed >= 40
                                ? "bg-plum/25 border-2 border-plum font-bold"
                                : "bg-muted text-ink-faint"
                            }`}
                          >
                            {l.attempts.length === 0 ? "—" : `${guessed}%`}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* tomorrow groups */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <CalendarCheck className="h-4 w-4" aria-hidden /> {d.teacher.tomorrowGroups}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {tomorrowGroups.length === 0 ? (
            <p className="text-sm text-muted-foreground">{d.teacher.noGroups}</p>
          ) : (
            tomorrowGroups.map((g) => (
              <div key={g.skill} className="rounded-lg border-2 border-border p-3">
                <p className="font-bold text-sm">
                  {d.reading.skills[g.skill]}: {g.members.map((m) => m.name).join(", ")}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {g.recs.map(({ pack, done }) => (
                    <span
                      key={pack.id}
                      className={`text-xs rounded-md border px-2 py-1 ${done ? "opacity-60 border-border" : "border-ink bg-marker-soft font-semibold"}`}
                    >
                      {pack.title[lang]}
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* trap ranking */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{d.teacher.trapRanking}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {trapStats.map(({ trap, falls, exposure }) => {
              const rate = exposure === 0 ? 0 : Math.round((falls / exposure) * 100);
              return (
                <div key={trap} className="flex items-center gap-2 text-sm">
                  <span className="w-40 shrink-0 font-semibold">{TRAP_NAMES[trap]?.[lang]}</span>
                  <div className="flex-1 h-3 rounded-full bg-paper-deep overflow-hidden" aria-hidden>
                    <div
                      className="h-full bg-coral rounded-full"
                      style={{ width: `${Math.min(100, rate)}%` }}
                    />
                  </div>
                  <span className="font-code text-xs w-32 text-right">
                    {falls} / {exposure} · {rate}%
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* what to do tomorrow */}
      {topTrap && topTrap.falls > 0 && (
        <Card className="border-2 border-secondary">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Wrench className="h-4 w-4" aria-hidden /> {d.teacher.whatTomorrow}:{" "}
              {TRAP_NAMES[topTrap.trap]?.[lang]}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg bg-paper-deep/60 p-3">
              <p className="text-xs font-bold uppercase text-ink-soft mb-1">
                {d.teacher.whatTomorrowPlan} (1+3+3+3)
              </p>
              <p className="text-sm">
                {trapPlan(topTrap.trap, lang).intro}
              </p>
              <ol className="list-decimal pl-5 mt-1 space-y-0.5">
                {trapPlan(topTrap.trap, lang).steps.map((s, i) => (
                  <li key={i} className="text-sm">{s}</li>
                ))}
              </ol>
              <p className="text-sm mt-1 font-semibold">
                {trapPlan(topTrap.trap, lang).close}
              </p>
            </div>
            {miniSheet && (
              <Button
                variant="outline"
                className="btn-hard bg-card min-h-11"
                onClick={() => setMiniSheetTrap(topTrap.trap)}
              >
                <Printer className="h-4 w-4 mr-1.5" aria-hidden /> {d.teacher.printMiniSheet}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* scan + invite */}
      <div className="grid md:grid-cols-2 gap-3 items-start">
        <ScanPanel lang={lang} onScanned={setScanned} />
        <ClassPanel lang={lang} onClassLearners={setClassLearners} />
      </div>

      {/* insights */}
      <InsightsPanel lang={lang} learners={learners} allAttempts={allAttempts} />

      {/* v2.1 — OMR paper grading station (deterministic, no neural net) */}
      <OmrPanel />

      {/* v2.1 — KomekPeer complementary pairs from the demo class */}
      <PairsPanel />

      {/* AI Studio v2 */}
      <StudioPanel lang={lang} />

      {/* mini-sheet print dialog */}
      <AlertDialog open={!!miniSheetTrap} onOpenChange={(o) => !o && setMiniSheetTrap(null)}>
        <AlertDialogContent className="max-w-md print-root">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {miniSheetTrap ? TRAP_NAMES[miniSheetTrap]?.[lang] : ""}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {d.teacher.printMiniSheet}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {miniSheet && (
            <div className="text-sm space-y-2 border-2 border-dashed border-ink rounded-lg p-4 bg-card">
              <p className="text-read font-bold">{miniSheet.pack.title[lang]}</p>
              <p className="font-semibold">{miniSheet.q.prompt[lang]}</p>
              {miniSheet.q.options && (
                <ol className="list-[upper-latin] pl-5 space-y-1">
                  {miniSheet.q.options.map((o) => (
                    <li key={o.id}>{o.text[lang]}</li>
                  ))}
                </ol>
              )}
              <p className="text-xs text-muted-foreground">
                {tri(
                  lang,
                  "Тапсырма: дұрыс әріпті және дәлел сөйлемінің нөмірін жаз.",
                  "Задание: запиши верную букву и номер предложения-доказательства.",
                  "Task: write the correct letter and the number of the evidence sentence."
                )}
              </p>
              <div className="font-code text-xs border-t border-dashed border-ink pt-2 mt-2">
                {tri(lang, "Жауап:", "Ответ:", "Answer:")} ____ {tri(lang, "Дәлел:", "Доказательство:", "Evidence:")} № ____
              </div>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel className="btn-hard min-h-11">{d.common.close}</AlertDialogCancel>
            <AlertDialogAction className="btn-hard bg-primary text-primary-foreground min-h-11" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-1.5" aria-hidden /> {d.common.print}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
