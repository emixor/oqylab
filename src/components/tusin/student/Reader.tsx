"use client";
// Reader: numbered sentences → evidence tap → answer → hint ladder (never the answer)
// → carry-forward or success → debrief. Confidence calibration before feedback.
// Optional online Socratic chat with a client-side leak validator.

import { useMemo, useRef, useState } from "react";
import { useTusin } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import type { Pack, Task, TaskResult, Attempt, Option } from "@/lib/tusin/types";
import { SKILL_LABELS } from "@/lib/tusin/types";
import { uid, evidenceFeedback, socraticReplyLeaks } from "@/lib/tusin/engine";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import {
  Plane, ArrowLeft, ArrowRight, CheckCircle2, XCircle, TrendingUp, MessageCircle, Send, Quote, Users,
} from "lucide-react";
import { SocraticChat } from "./SocraticChat";

type Phase =
  | { kind: "read" }
  | { kind: "task"; index: number }
  | { kind: "wrong"; index: number; rung: number; chosenTrap?: Option["trapId"] }
  | { kind: "carried"; index: number }
  | { kind: "success"; index: number; viaLadder: boolean };

interface AttemptRecord { task: Task; result: TaskResult }

export function Reader({ pack, profileId, onExit }: { pack: Pack; profileId: string; onExit: () => void }) {
  const lang = useTusin((s) => s.lang);
  const airplane = useTusin((s) => s.airplane);
  const pushHomeAttempt = useTusin((s) => s.actions.pushHomeAttempt);
  const profiles = useTusin((s) => s.profiles);
  const createProfileRef = useRef(profiles.find((p) => p.id === profileId));
  const d = t(lang);
  const { toast } = useToast();

  const [phase, setPhase] = useState<Phase>({ kind: "read" });
  const [evidence, setEvidence] = useState<number[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<"unsure" | "ok" | "sure" | null>(null);
  const [openAnswer, setOpenAnswer] = useState("");
  const [records, setRecords] = useState<AttemptRecord[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [glossWord, setGlossWord] = useState<string | null>(null);

  const tasks = useMemo(() => [...pack.tasks, ...(pack.familyQuestion ? [pack.familyQuestion] : [])], [pack]);
  const glossaryWords = useMemo(() => new Set(pack.glossary.map((g) => g.word)), [pack]);
  const currentTask = phase.kind !== "read" ? tasks[phase.index] : null;
  const isFamily = currentTask?.family === true;

  const contentLang = pack.lang;
  const L = <T,>(kk: T, ru: T) => (contentLang === "kk" ? kk : ru);

  function beginTask(i: number) {
    setPhase({ kind: "task", index: i });
    setPicked(null);
    setConfidence(null);
    setOpenAnswer("");
    setEvidence([]);
    setChatOpen(false);
  }

  function check() {
    if (!currentTask) return;
    const i = phase.kind === "task" ? phase.index : -1;
    let correct = false;
    let trapId: TaskResult["trapId"] | undefined;
    if (currentTask.kind === "mcq" && currentTask.options) {
      const opt = currentTask.options.find((o) => o.id === picked);
      correct = opt?.correct === true;
      trapId = opt?.trapId;
    } else {
      // open/numeric: deterministic keyword anchoring against the rubric/evidence
      const words = openAnswer.toLowerCase();
      const citesSentence = currentTask.evidenceSentenceIds.some((id) => words.includes(String(id)));
      const longEnough = words.trim().split(/\s+/).length >= 6;
      correct = citesSentence && longEnough;
    }
    const rec: AttemptRecord = {
      task: currentTask,
      result: {
        taskId: currentTask.id, skill: currentTask.skill, correct, trapId,
        ladderUsed: false, selfCorrected: false, evidencePicked: [...evidence],
        confidence: confidence ?? undefined,
      },
    };
    setRecords((r) => {
      const without = r.filter((x) => x.task.id !== currentTask.id);
      return [...without, rec];
    });
    if (correct) {
      setPhase({ kind: "success", index: i, viaLadder: false });
    } else {
      setPhase({ kind: "wrong", index: i, rung: 0, chosenTrap: trapId });
    }
  }

  function retry() {
    if (!currentTask) return;
    const i = (phase as { index: number }).index;
    setPhase({ kind: "task", index: i });
    setPicked(null);
    setOpenAnswer("");
    setConfidence(null);
  }

  function climb() {
    // wrong → show next rung; after last rung → carry forward
    if (phase.kind !== "wrong") return;
    setRecords((r) => r.map((x) => (x.task.id === currentTask?.id ? { ...x, result: { ...x.result, ladderUsed: true } } : x)));
    if (phase.rung + 1 >= (currentTask?.ladder.length ?? 0)) {
      setPhase({ kind: "carried", index: phase.index });
    } else {
      setPhase({ ...phase, rung: phase.rung + 1 });
    }
  }

  function succeededViaLadder() {
    if (!currentTask || phase.kind !== "task") return;
    const i = phase.index;
    setRecords((r) => r.map((x) => (x.task.id === currentTask.id
      ? { ...x, result: { ...x.result, correct: true, selfCorrected: true, ladderUsed: true } }
      : x)));
    setPhase({ kind: "success", index: i, viaLadder: true });
  }

  function next() {
    const i = (phase as { index: number }).index;
    if (i + 1 >= tasks.length) {
      // finish: write the attempt, update ratings locally
      const attempt: Attempt = {
        id: uid("att"), pseudo: createProfileRef.current?.pseudo ?? "student",
        packId: pack.id, results: records.map((r) => r.result), source: "home", ts: Date.now(),
      };
      pushHomeAttempt(profileId, attempt);
      toast({ title: d.skillMap, description: d.trainTomorrow + " · " + (records.filter((r) => r.result.correct).length + "/" + records.length) });
      onExit();
    } else {
      beginTask(i + 1);
    }
  }

  // ------------------------------------------------ read phase
  if (phase.kind === "read") {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="outline" size="sm" onClick={onExit} className="gap-1"><ArrowLeft className="h-4 w-4" /> {d.chooseText}</Button>
          <Badge variant="outline" className="border-seal/40 text-seal gap-1"><Plane className="h-3 w-3" /> {d.offlineBadge}</Badge>
        </div>
        <div>
          <h1 className="font-display font-bold text-2xl md:text-3xl">{pack.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{pack.meta.words} {d.words} · {pack.genre}</p>
        </div>

        {pack.familyQuestion && (
          <Badge variant="outline" className="gap-1 border-seal/40 text-seal"><Users className="h-3 w-3" /> {d.familyQuestion}</Badge>
        )}

        <Card className="reading-body">
          <CardContent className="p-5 md:p-8">
            <div className="space-y-3 text-[15px] md:text-base leading-relaxed">
              {pack.sentences.map((s) => (
                <p key={s.id} className="flex gap-3">
                  <span className="select-none font-mono text-xs text-ink-faint pt-1 w-6 shrink-0 text-right" aria-hidden>{s.id}</span>
                  <span>
                    {s.text.split(/\s+/).map((w, wi) => {
                      const clean = w.replace(/[^\p{L}\p{M}]-?/gu, "");
                      const isGloss = glossaryWords.has(clean.replace(/-.*$/, "")) || glossaryWords.has(clean);
                      return isGloss ? (
                        <button
                          key={wi}
                          onClick={() => setGlossWord(clean)}
                          className="underline decoration-seal/50 decoration-dotted underline-offset-4 hover:bg-accent transition-colors"
                        >
                          {w}{" "}
                        </button>
                      ) : <span key={wi}>{w} </span>;
                    })}
                  </span>
                </p>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground max-w-md">
            {contentLang === "kk" ? "Тапсырмада алдымен дәлел сөйлемін өзің таңдайсың. Біз жауап айтпаймыз." : "В задании сначала отметь предложение-доказательство сам. Ответ мы не скажем."}
          </p>
          <Button size="lg" onClick={() => beginTask(0)} className="gap-2">
            {tasks[0] && <>{SKILL_LABELS[lang][tasks[0].skill]} · {tasks[0].id.includes("fam") ? d.familyQuestion : d.nextTask}</>} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        {glossWord && (() => {
          const g = pack.glossary.find((x) => x.word === glossWord || glossWord.startsWith(x.word));
          if (!g) return null;
          return (
            <div className="fixed inset-x-4 bottom-4 md:left-1/2 md:right-auto md:w-[28rem] md:-translate-x-1/2 z-40 rounded-xl border-2 border-seal/30 bg-card p-4 shadow-lg">
              <p className="font-display font-bold">{g.word}</p>
              <p className="mt-1 text-sm">{g.gloss}</p>
              <p className="mt-2 text-xs text-muted-foreground italic">«{g.exampleFromText}»</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => setGlossWord(null)}>OK</Button>
            </div>
          );
        })()}
      </div>
    );
  }

  const i = phase.index;
  const progress = ((i + 1) / tasks.length) * 100;
  const rungVisible = phase.kind === "wrong" ? currentTask?.ladder[Math.min(phase.rung, currentTask.ladder.length - 1)] : null;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => setPhase({ kind: "read" })} className="gap-1"><ArrowLeft className="h-4 w-4" /> {d.navStudent}</Button>
        <Progress value={progress} className="flex-1" aria-label={`Task ${i + 1} of ${tasks.length}`} />
        <span className="text-xs text-muted-foreground shrink-0">{i + 1}/{tasks.length}</span>
      </div>

      {/* the passage stays visible — the child reads, the system doesn't read for them */}
      <details className="rounded-xl border bg-card" open={phase.kind === "task" && !isFamily}>
        <summary className="px-4 py-3 cursor-pointer text-sm font-semibold select-none">
          {pack.title} <span className="text-muted-foreground font-normal">({d.evidenceHint})</span>
        </summary>
        <CardContent className="px-4 pb-4 pt-0">
          <div className="max-h-72 overflow-y-auto scroll-ink space-y-2 text-sm leading-relaxed pr-2">
            {pack.sentences.map((s) => {
              const marked = evidence.includes(s.id);
              const isKey = false; // never highlight the key for the student
              return (
                <button
                  key={s.id}
                  onClick={() => setEvidence((e) => (e.includes(s.id) ? e.filter((x) => x !== s.id) : [...e, s.id]))}
                  className={`w-full text-left flex gap-2 rounded px-2 py-1.5 transition-colors ${marked ? "bg-accent ring-1 ring-seal/40" : "hover:bg-muted"}`}
                  aria-pressed={marked}
                >
                  <span className="font-mono text-xs text-ink-faint pt-0.5 w-5 shrink-0 text-right" aria-hidden>{s.id}</span>
                  <span className={isKey ? "" : ""}>{s.text}</span>
                  {marked && <Quote className="h-3.5 w-3.5 text-seal shrink-0 self-center" aria-hidden />}
                </button>
              );
            })}
          </div>
        </CardContent>
      </details>

      {/* TASK CARD */}
      {(phase.kind === "task" || phase.kind === "wrong") && currentTask && (
        <Card>
          <CardContent className="p-5 md:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <Badge className="gap-1"><span aria-hidden>◆</span> {SKILL_LABELS[lang][currentTask.skill]}</Badge>
              {isFamily && <Badge variant="outline" className="border-seal/40 text-seal gap-1"><Users className="h-3 w-3" /> {d.familyQuestion}</Badge>}
              {phase.kind === "wrong" && (
                <Badge variant="outline" className="gap-1 text-destructive border-destructive/40"><XCircle className="h-3 w-3" /> {d.wrong}</Badge>
              )}
            </div>

            <p className="font-display font-bold text-lg leading-snug">{currentTask.prompt}</p>

            {evidence.length > 0 && (
              <p className="text-xs text-seal flex items-center gap-1"><Quote className="h-3 w-3" /> {d.evidencePicked}: {evidence.join(", ")}</p>
            )}

            {currentTask.kind === "mcq" && currentTask.options && (
              <div className="grid gap-2" role="radiogroup" aria-label={d.sheetTask}>
                {currentTask.options.map((o) => (
                  <button
                    key={o.id}
                    role="radio"
                    aria-checked={picked === o.id}
                    onClick={() => setPicked(o.id)}
                    className={`flex items-center gap-3 rounded-lg border-2 p-3.5 text-left transition-all ${picked === o.id ? "border-seal bg-accent" : "border-border hover:border-seal/40"}`}
                  >
                    <span className={`grid place-items-center w-7 h-7 rounded-full border-2 font-bold text-sm shrink-0 ${picked === o.id ? "border-seal text-seal" : "border-border"}`} aria-hidden>{o.id}</span>
                    <span className="text-sm md:text-base">{o.text}</span>
                  </button>
                ))}
              </div>
            )}

            {currentTask.kind !== "mcq" && (
              <div className="space-y-2">
                <Textarea
                  value={openAnswer}
                  onChange={(e) => setOpenAnswer(e.target.value)}
                  placeholder={d.openTaskPrompt}
                  rows={3}
                  aria-label={d.openTask}
                />
                <p className="text-xs text-muted-foreground">0 — {d.rubric0} · 1 — {d.rubric1} · 2 — {d.rubric2}</p>
              </div>
            )}

            {/* confidence calibration */}
            {confidence === null && (phase.kind === "task") && (
              <div>
                <p className="text-sm font-semibold mb-2">{d.howSure}</p>
                <div className="flex gap-2">
                  {([["unsure", "😬 " + d.unsure], ["ok", "🙂 " + d.ok], ["sure", "😎 " + d.sure]] as const).map(([v, label]) => (
                    <button
                      key={v}
                      onClick={() => setConfidence(v)}
                      className="rounded-lg border-2 border-border hover:border-seal/50 px-4 py-2.5 text-sm transition-colors"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {confidence !== null && phase.kind === "task" && (
              <Button size="lg" className="w-full" disabled={currentTask.kind === "mcq" ? !picked : openAnswer.trim().length < 3} onClick={check}>
                {d.check}
              </Button>
            )}

            {/* LADDER — no answers here, ever */}
            {phase.kind === "wrong" && (
              <div className="space-y-4">
                <div className="rounded-lg border-2 border-dashed border-seal/40 p-4 bg-background">
                  <p className="flex items-center gap-2 font-display font-bold text-seal"><TrendingUp className="h-4 w-4" /> {d.ladderTitle} · {d.ladderRung} {phase.rung + 1}/{currentTask.ladder.length}</p>
                  <p className="mt-2 text-sm">{rungVisible?.text}</p>
                  <p className="mt-3 text-xs text-muted-foreground italic">{d.ladderDisclaimer}</p>
                </div>
                {evidence.length > 0 && (
                  <p className="text-sm rounded-lg bg-muted p-3">{evidenceFeedback(evidence, currentTask, lang)}</p>
                )}
                <div className="grid sm:grid-cols-2 gap-2">
                  <Button onClick={climb} variant="outline" className="gap-1">
                    {d.ladderRung} {phase.rung + 2} <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button onClick={retry} className="gap-1"><ArrowRight className="h-4 w-4" /> {d.check}</Button>
                </div>
                <Button
                  variant="ghost"
                  className="w-full gap-1 text-muted-foreground"
                  onClick={() => setChatOpen((o) => !o)}
                >
                  <MessageCircle className="h-4 w-4" />
                  {airplane ? d.chatBlocked : d.chatTitle}
                </Button>
                {chatOpen && (
                  <SocraticChat
                    task={currentTask}
                    pack={pack}
                    disabled={airplane}
                    onSolved={succeededViaLadder}
                  />
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* CARRY FORWARD — needs a human, no reveal */}
      {phase.kind === "carried" && currentTask && (
        <Card className="border-2 border-dashed">
          <CardContent className="p-6 space-y-3 text-center">
            <p className="font-display font-bold text-xl">{d.carryForward}</p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">{d.carryForwardDesc}</p>
            <Button size="lg" onClick={next} className="gap-1">{d.nextTask} <ArrowRight className="h-4 w-4" /></Button>
          </CardContent>
        </Card>
      )}

      {/* SUCCESS + DEBRIEF (only after the child succeeds) */}
      {phase.kind === "success" && currentTask && (
        <Card className="border-2 border-seal/50">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-seal" />
              <p className="font-display font-bold text-xl">{d.correct}{phase.viaLadder ? " · " + d.selfCorrectedStreak : ""}</p>
            </div>
            {currentTask.debrief && (
              <div className="rounded-lg bg-accent p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-accent-foreground/70">{d.debriefTitle}</p>
                <p className="mt-1.5 text-sm leading-relaxed">{currentTask.debrief}</p>
                {currentTask.evidenceSentenceIds.length > 0 && (
                  <p className="mt-2 text-xs text-accent-foreground/80">
                    {contentLang === "kk" ? "Дәлел:" : "Доказательство:"} {d.evidencePicked.toLowerCase()} {currentTask.evidenceSentenceIds.join(", ")}
                  </p>
                )}
              </div>
            )}
            <Button size="lg" className="w-full gap-1" onClick={next}>{d.nextTask} <ArrowRight className="h-4 w-4" /></Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
