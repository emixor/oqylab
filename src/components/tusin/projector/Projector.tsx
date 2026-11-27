"use client";
// Projector «Зал»: one laptop per class, giant type readable from the last desk,
// 15-minute lesson clock with phases, row voting, and the phone-free Duel.
// Legal under the 2026 phone-ban: no student screens needed.

import { useEffect, useMemo, useRef, useState } from "react";
import { useTusin } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import { packsForLang } from "@/lib/tusin/content/bank";
import { SKILL_LABELS } from "@/lib/tusin/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Timer, Play, Pause, RotateCcw, Swords, ArrowRight, ArrowLeft } from "lucide-react";

const PHASES = [
  { key: "phaseRead", min: 5 },
  { key: "phaseThink", min: 3 },
  { key: "phaseEvidence", min: 4 },
  { key: "phaseDiscuss", min: 3 },
] as const;

export function Projector() {
  const lang = useTusin((s) => s.lang);
  const customPacks = useTusin((s) => s.customPacks);
  const d = t(lang);
  const [packId, setPackId] = useState("");
  const [scene, setScene] = useState<"text" | "question">("text");
  const [taskIdx, setTaskIdx] = useState(0);
  const [revealLadder, setRevealLadder] = useState(0);
  const [rows, setRows] = useState({ A: 0, B: 0, C: 0, D: 0 });
  const [duel, setDuel] = useState(false);
  const [duelQ, setDuelQ] = useState(0);
  const [duelScore, setDuelScore] = useState({ A: 0, B: 0 });
  const [duelPick, setDuelPick] = useState<"A" | "B" | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [running, setRunning] = useState(false);
  const tickRef = useRef<NodeJS.Timeout | null>(null);

  const packs = useMemo(
    () => [...packsForLang(lang === "kk" ? "kk" : "ru"), ...customPacks.filter((p) => p.lang === (lang === "kk" ? "kk" : "ru"))],
    [lang, customPacks]
  );
  const pack = packs.find((p) => p.id === packId) ?? packs[0];
  const task = pack?.tasks[taskIdx];

  useEffect(() => {
    if (running) {
      tickRef.current = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    }
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [running]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const phaseProgress = 15 * 60 - secondsLeft;
  const activePhase = PHASES.find((_, i, arr) => {
    const cum = arr.slice(0, i + 1).reduce((s, p) => s + p.min * 60, 0);
    return phaseProgress <= cum;
  }) ?? PHASES[PHASES.length - 1];

  if (!pack) return <p className="text-muted-foreground">{d.noData}</p>;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display font-bold text-2xl">{d.hallTitle}</h1>
        <div className="flex flex-wrap gap-2">
          <Select value={pack.id} onValueChange={(v) => { setPackId(v); setTaskIdx(0); setScene("text"); }}>
            <SelectTrigger className="w-60" aria-label={d.planText}><SelectValue /></SelectTrigger>
            <SelectContent>{packs.map((p) => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant={duel ? "default" : "outline"} size="sm" className="gap-1" onClick={() => setDuel((x) => !x)}>
            <Swords className="h-4 w-4" /> {d.duelTitle}
          </Button>
        </div>
      </div>

      {/* lesson clock */}
      <Card className="no-print">
        <CardContent className="p-4 flex flex-wrap items-center gap-4">
          <p className="font-mono text-3xl font-bold tabular-nums" aria-live="off">{mm}:{ss}</p>
          <Button size="sm" variant="outline" onClick={() => setRunning((r) => !r)} className="gap-1">
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => { setSecondsLeft(15 * 60); setRunning(false); }} className="gap-1">
            <RotateCcw className="h-4 w-4" />
          </Button>
          <div className="flex flex-wrap gap-1.5">
            {PHASES.map((p) => (
              <Badge key={p.key} variant={p.key === activePhase.key ? "default" : "outline"}>
                {d[p.key]} · {p.min}′
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {duel ? (
        /* ---------------- DUEL: two rows, 4 questions, teacher keys tallies */
        <Card className="border-2">
          <CardContent className="p-6 md:p-10 text-center space-y-6">
            <p className="text-sm uppercase tracking-widest text-muted-foreground">{d.duelTitle} · {duelQ + 1}/4</p>
            {(() => {
              const q = pack.tasks[(duelQ * 2) % pack.tasks.length];
              if (!q) return null;
              return (
                <>
                  <p className="font-display font-bold text-2xl md:text-4xl leading-tight max-w-4xl mx-auto">{q.prompt}</p>
                  {q.options && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto">
                      {q.options.map((o) => (
                        <div key={o.id} className="rounded-xl border-2 border-border p-4">
                          <p className="font-display font-bold text-xl">{o.id}</p>
                          <p className="text-sm mt-1">{o.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground">{d.collectiveLadder}</p>
                  <div className="flex flex-wrap justify-center gap-4 items-center">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-lg">{d.duelTeamA}</span>
                      <Button variant="outline" size="sm" onClick={() => setDuelPick("A")}>→</Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-lg">{d.duelTeamB}</span>
                      <Button variant="outline" size="sm" onClick={() => setDuelPick("B")}>→</Button>
                    </div>
                    <span className="text-2xl font-mono font-bold" aria-label={d.duelScore}>
                      {duelScore.A} : {duelScore.B}
                    </span>
                  </div>
                  {duelPick && (
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground">{d.duelScore}?</p>
                      <div className="flex justify-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => { setDuelScore((s) => ({ ...s, [duelPick]: s[duelPick] + 1 })); setDuelPick(null); }}>
                          +1 ✓
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setDuelPick(null)}>—</Button>
                      </div>
                    </div>
                  )}
                  <Button
                    size="lg"
                    className="gap-1"
                    onClick={() => {
                      if (duelQ >= 3) { setDuelQ(0); setDuelScore({ A: 0, B: 0 }); }
                      else setDuelQ((q) => q + 1);
                      setDuelPick(null);
                    }}
                  >
                    {duelQ >= 3 ? d.duelFinish : d.duelNext} <ArrowRight className="h-4 w-4" />
                  </Button>
                </>
              );
            })()}
          </CardContent>
        </Card>
      ) : scene === "text" ? (
        /* ---------------- READING: giant text, one question at a time later */
        <Card>
          <CardContent className="p-6 md:p-10 space-y-6">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">{d.bigText}</p>
            <p className="font-display font-bold text-2xl md:text-3xl">{pack.title}</p>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto">
              {pack.sentences.map((s) => (
                <p key={s.id} className="text-xl md:text-2xl leading-relaxed flex gap-4">
                  <span className="font-mono text-sm text-ink-faint pt-2 w-8 shrink-0 text-right" aria-hidden>{s.id}</span>
                  <span>{s.text}</span>
                </p>
              ))}
            </div>
            <Button size="lg" onClick={() => setScene("question")} className="gap-1">
              {d.sheetTask} 1 <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      ) : (
        task && (
          /* ---------------- QUESTION: one at a time + row vote + collective ladder */
          <Card className="border-2">
            <CardContent className="p-6 md:p-10 space-y-6">
              <Badge>{SKILL_LABELS[lang][task.skill]}</Badge>
              <p className="font-display font-bold text-2xl md:text-4xl leading-tight">{task.prompt}</p>

              {task.options && (
                <div className="grid gap-3 md:grid-cols-2 max-w-4xl">
                  {task.options.map((o) => (
                    <div key={o.id} className="rounded-xl border-2 border-border p-5 flex gap-4 items-start">
                      <span className="grid place-items-center w-10 h-10 rounded-full border-2 font-display font-bold text-lg shrink-0" aria-hidden>{o.id}</span>
                      <p className="text-lg">{o.text}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* row voting */}
              <div className="no-print flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold">{d.rowVote}:</span>
                {(["A", "B", "C", "D"] as const).map((r) => (
                  <div key={r} className="flex items-center border rounded-lg overflow-hidden">
                    <span className="px-2.5 py-1.5 text-sm font-bold">{r}</span>
                    <button className="px-2 py-1.5 text-sm hover:bg-muted" onClick={() => setRows((x) => ({ ...x, [r]: x[r] + 1 }))} aria-label={`+1 ${r}`}>+</button>
                    <span className="px-2.5 py-1.5 text-sm font-mono font-bold w-8 text-center">{rows[r]}</span>
                    <button className="px-2 py-1.5 text-sm hover:bg-muted" onClick={() => setRows((x) => ({ ...x, [r]: Math.max(0, x[r] - 1) }))} aria-label={`-1 ${r}`}>−</button>
                  </div>
                ))}
              </div>

              {/* collective ladder */}
              <div className="no-print space-y-2">
                <p className="text-sm font-semibold">{d.collectiveLadder}:</p>
                {task.ladder.slice(0, revealLadder).map((rung, i) => (
                  <p key={i} className="rung-in rounded-lg bg-accent p-3 text-sm">{rung.text}</p>
                ))}
                {revealLadder < task.ladder.length && (
                  <Button variant="outline" size="sm" onClick={() => setRevealLadder((r) => r + 1)}>
                    {d.ladderRung} {revealLadder + 1}
                  </Button>
                )}
              </div>

              <div className="no-print flex justify-between">
                <Button variant="outline" onClick={() => { setScene("text"); setRevealLadder(0); setRows({ A: 0, B: 0, C: 0, D: 0 }); }} className="gap-1">
                  <ArrowLeft className="h-4 w-4" /> {d.phaseRead}
                </Button>
                <Button
                  onClick={() => {
                    setTaskIdx((i) => (i + 1) % pack.tasks.length);
                    setRevealLadder(0);
                    setRows({ A: 0, B: 0, C: 0, D: 0 });
                  }}
                  className="gap-1"
                >
                  {d.duelNext} <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )
      )}
    </div>
  );
}
