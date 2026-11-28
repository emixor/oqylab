"use client";

// ============================================================
// OfflineDemo — `?demo=offline` archived-session replay (W7).
// A scripted full session (wrong answer → trap card → hint →
// prove-it → stamp) that plays against the CACHED aral-sea pack
// using the REAL trainer components. The live demo never depends
// on the network: this uses no fetches at all. No attempts are
// recorded (the demo writes to local state only).
// ============================================================

import { useEffect, useRef, useState } from "react";
import { packById } from "@/data/packs";
import { t } from "@/lib/oqylab/i18n";
import { tri, type Lang, type Outcome } from "@/lib/oqylab/schema";
import { useOqyLab, type QSession } from "@/lib/oqylab/store";
import { shuffleDeterministic } from "@/lib/oqylab/engine";
import { Button } from "@/components/ui/button";
import { X, Play, Pause } from "lucide-react";
import { TextReader } from "./TextReader";
import { QuestionRunner } from "./QuestionRunner";

// The script: which evidence is first (wrongly) tapped, which
// distractor is picked, then the rescue path.
const SCRIPT = {
  firstEvidence: ["s2"], // wrong evidence (1960 sentence)
  distractorTextKk: "1960",
  distractorTextRu: "1960",
  goodEvidence: ["s4"], // the dam sentence
} as const;

export function OfflineDemo({ onClose }: { onClose: () => void }) {
  const lang: Lang = useOqyLab((s) => s.profile?.lang) ?? "kk";
  const d = t(lang);
  const pack = packById("aral-sea");
  const q = pack?.questions.find((x) => x.id === "q1");

  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);
  const [session, setSession] = useState<QSession>(() => ({
    textId: pack?.id ?? "",
    questionId: q?.id ?? "",
    phase: "trace",
    selected: [],
    answer: null,
    confidence: null,
    reason: null,
    reasonDeferred: false,
    wrongOptions: [],
    hintsUsed: 0,
    evidenceRevealed: false,
    withHelp: false,
    firstCheck: null,
    outcome: null,
    evidenceProvenFinal: false,
    startedTs: Date.now(),
    updatedTs: Date.now(),
  }));
  const [caption, setCaption] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  if (!pack || !q || !session) return null;

  const patch = (p: Partial<QSession>) =>
    setSession((s) => (s ? { ...s, ...p, updatedTs: Date.now() } : s));

  const shuffled = shuffleDeterministic(q.options ?? [], `${pack.id}/${q.id}`);
  const distractor = shuffled.find(
    (o) => o.text.kk.startsWith(SCRIPT.distractorTextKk) || o.text.ru.startsWith(SCRIPT.distractorTextRu)
  );
  const correctOpt = shuffled.find((o) => o.id === q.correct);

  // scripted steps
  const steps: Array<{ cap: string; run: () => void }> = [
    {
      cap: tri(lang,
          "1) Оқушы дәлел іздейді… (1960 жылы туралы сөйлем — тұзақ!)",
          "1) Ученик ищет доказательство… (предложение про 1960 год — ловушка!)",
          "1) The student looks for evidence… (the sentence about 1960 — a trap!)"),
      run: () => patch({ selected: [...SCRIPT.firstEvidence] }),
    },
    {
      cap: tri(lang, "2) Жауапқа өтеді", "2) Переходит к ответу", "2) Moves on to the answer"),
      run: () => patch({ phase: "answer" }),
    },
    {
      cap: tri(lang,
          "3) Қате нұсқа таңдалды (тұзақ: жақын деталь)",
          "3) Выбран неверный вариант (ловушка: близкая деталь)",
          "3) The wrong option is picked (trap: near detail)"),
      run: () => distractor && patch({ answer: distractor.id, confidence: 3 }),
    },
    {
      cap: tri(lang,
          "4) Тексеру: жауап қате → тұзақ түсіндірмесі + жолдама ашылады, нұсқа өшеді (жауап ашылмайды!)",
          "4) Проверка: ответ неверен → объяснение ловушки + подсказка, вариант отключается (ответ не раскрывается!)",
          "4) Check: the answer is wrong → the trap is explained + a hint unlocks, the option locks (the answer is never revealed!)"),
      run: () => {
        if (!distractor) return;
        // mimic doCheck: found_wrong path
        patch({
          firstCheck: {
            answerCorrect: false,
            evidenceOk: 1,
            diagnosis: "not_found",
          },
          wrongOptions: [distractor.id],
          answer: null,
          hintsUsed: 1,
          withHelp: true,
        });
      },
    },
    {
      cap: tri(lang, "5) Дұрыс нұсқа таңдалды", "5) Выбран верный вариант", "5) The correct option is picked"),
      run: () => correctOpt && patch({ answer: correctOpt.id, confidence: 2 }),
    },
    {
      cap: tri(lang,
          "6) Тексеру: жауап дұрыс, бірақ дәлел жоқ → «Енді нақты үзіндіні тап»",
          "6) Проверка: ответ верен, но доказательства нет → «Теперь найди точный фрагмент»",
          "6) Check: the answer is right but there is no proof → “Now find the exact fragment”"),
      run: () =>
        patch({
          firstCheck: { answerCorrect: true, evidenceOk: 1, diagnosis: "guessed" },
          phase: "prove",
        }),
    },
    {
      cap: tri(lang,
          "7) Дәлел таңдалды — 4-сөйлем (бөгет жылы)",
          "7) Найдено доказательство — 4-е предложение (год плотины)",
          "7) Evidence selected — sentence 4 (the dam year)"),
      run: () => patch({ selected: [...SCRIPT.goodEvidence] }),
    },
    {
      cap: tri(lang, "8) «Енді дәлелденді!» → себеп сұрағы", "8) «Теперь доказано!» → вопрос-причина", "8) “Now it is proved!” → the reason question"),
      run: () => patch({ phase: "reason", evidenceProvenFinal: true }),
    },
    {
      cap: tri(lang,
          "9) Себеп дұрыс → ДӘЛЕЛДЕНДІ мөрі. Модель: дәлелсіз дұрыс жауап 25% несие алды",
          "9) Причина верна → штамп ДОКАЗАНО. Модель: верный ответ без доказательства получил 25% кредита",
          "9) The reason is right → the PROVED stamp. Model: a correct answer without proof earned 25% credit"),
      run: () => patch({ phase: "done", outcome: "full" }),
    },
  ];

  const playNext = (from: number) => {
    if (from >= steps.length) {
      setPlaying(false);
      setOutcome("full");
      return;
    }
    setStep(from);
    setCaption(steps[from].cap);
    steps[from].run();
    timers.current.push(setTimeout(() => playNext(from + 1), 2200));
  };

  const resetSession = (): QSession => ({
    textId: pack.id,
    questionId: q.id,
    phase: "trace",
    selected: [],
    answer: null,
    confidence: null,
    reason: null,
    reasonDeferred: false,
    wrongOptions: [],
    hintsUsed: 0,
    evidenceRevealed: false,
    withHelp: false,
    firstCheck: null,
    outcome: null,
    evidenceProvenFinal: false,
    startedTs: Date.now(),
    updatedTs: Date.now(),
  });

  const togglePlay = () => {
    if (playing) {
      timers.current.forEach(clearTimeout);
      setPlaying(false);
      return;
    }
    // reset
    setSession(resetSession());
    setOutcome(null);
    setPlaying(true);
    playNext(0);
  };

  return (
    <div className="rounded-2xl border-2 border-secondary bg-card p-4 space-y-3">
      <div className="flex items-center gap-2">
        <span className="hand-note text-lg font-bold" aria-hidden>
          {d.reading.demoOffline}
        </span>
        <span className="text-xs text-muted-foreground flex-1">
          {d.reading.demoOfflineBody}
        </span>
        <Button
          size="sm"
          className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
          onClick={togglePlay}
        >
          {playing ? <Pause className="h-4 w-4 mr-1.5" aria-hidden /> : <Play className="h-4 w-4 mr-1.5" aria-hidden />}
          {playing ? d.pitch.stopTour : d.pitch.startTour}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="btn-hard bg-card min-h-11"
          onClick={onClose}
          aria-label={d.common.close}
        >
          <X className="h-4 w-4" aria-hidden />
        </Button>
      </div>

      {caption && (
        <p className="text-sm font-semibold text-secondary bg-secondary/10 rounded-lg px-3 py-2 border-l-4 border-secondary" role="status">
          {caption}
        </p>
      )}

      {outcome && (
        <p className="text-center">
          <span className="stamp-proved">{d.reading.stampProved}</span>
        </p>
      )}

      <TextReader
        pack={pack}
        lang={lang}
        selected={session.selected}
        onToggle={() => {}}
        disabled
      />

      <QuestionRunner
        key={`demo-${session.phase}-${session.selected.length}`}
        question={q}
        packId={pack.id}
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
        outcome={session.outcome}
        onPatch={() => {}}
        onDone={() => {}}
        onNext={() => {}}
        isLast
      />

      <div className="flex gap-1.5" aria-hidden>
        {steps.map((_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i <= step && playing ? "bg-secondary" : "bg-paper-deep"}`}
          />
        ))}
      </div>
    </div>
  );
}
