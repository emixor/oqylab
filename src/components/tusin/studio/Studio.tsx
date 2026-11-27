"use client";
// Studio «Құрал»: paste any text → a DRAFT pack (rule-based templates offline;
// LLM draft when online) → the teacher MUST press "I accept" (human in the loop,
// Iron Law 8) → the pack lands in the bank and can be printed/projected.

import { useMemo, useState } from "react";
import { useTusin } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import type { ContentLang, Pack } from "@/lib/tusin/types";
import { uid, hashString } from "@/lib/tusin/engine";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Wrench, Sparkles, Check, X, Wand2, Plane } from "lucide-react";

/** Rule-based drafter — no AI key needed, honest label "draft by rules". */
function draftByRules(text: string, lang: ContentLang, title: string): Pack {
  const sentences = text
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12)
    .slice(0, 10)
    .map((s, i) => ({ id: i + 1, text: s }));
  const mid = Math.max(1, Math.ceil(sentences.length / 2));
  const last = Math.max(1, sentences.length);
  const L = <T,>(kk: T, ru: T) => (lang === "kk" ? kk : ru);
  return {
    id: uid("draft"),
    plotId: "custom",
    lang,
    title,
    genre: "notice",
    region: "custom",
    sentences,
    tasks: [
      {
        id: uid("t"), skill: "find", tags: ["explicit_info"], kind: "mcq",
        prompt: L("Мәтіндегі бірінші нақты фактіні тап.", "Найди один точный факт из текста."),
        options: [
          { id: "A", text: sentences[0]?.text.slice(0, 60) ?? "", correct: true },
          { id: "B", text: L("Мәтінде жоқ мәлімет", "Информация, которой нет в тексте"), trapId: "half_truth" },
          { id: "C", text: L("Автордың бағасы", "Оценка автора"), trapId: "opinion_in_fact_costume" },
          { id: "D", text: L("Басқа сөйлемнен сан", "Число из другого предложения"), trapId: "number_magnet" },
        ],
        evidenceSentenceIds: [1],
        ladder: [
          { text: L("Бірінші сөйлемді қайта оқы.", "Перечитай первое предложение.") },
          { text: L("Сұрақта не сұралған: сан, уақыт па, әлде көзқарас па?", "Что спрашивают: число, время или мнение?") },
          { text: L("Дәлел сөйлемін өзің таңда.", "Выбери предложение-доказательство сам.") },
        ],
        difficulty: 900,
      },
      {
        id: uid("t"), skill: "infer", tags: ["inference"], kind: "mcq",
        prompt: L("Мәтіннен шығатын қорытынды қандай?", "Какой вывод следует из текста?"),
        options: [
          { id: "A", text: L("Екі сөйлемді қосқанда шыққан қорытынды", "Вывод, который получается при соединении двух предложений"), correct: true },
          { id: "B", text: L("Мәтінде тікелей айтылған сөйлем", "Предложение, сказанное прямо"), trapId: "half_truth" },
          { id: "C", text: L("Жалпы білетін факт", "Общеизвестный факт"), trapId: "wrong_paragraph" },
          { id: "D", text: L("Автор наразы болатын нәрсе", "То, чему автор противоречит"), trapId: "author_voice_blur" },
        ],
        evidenceSentenceIds: [mid, last],
        ladder: [
          { text: L(`Ортаңғы сөйлемдерді қайта оқы (${mid}).`, `Перечитай середину текста (предложение ${mid}).`) },
          { text: L("Екі сөйлемді қоса айт: «…, себебі …».", "Соедини два предложения: «…, потому что …».") },
          { text: L("Қай сөйлем сұраққа жауап береді?", "Какое предложение отвечает на вопрос?") },
        ],
        difficulty: 1150,
      },
      {
        id: uid("t"), skill: "evaluate", tags: ["fact_vs_opinion"], kind: "mcq",
        prompt: L("Мәтіндегі қай сөйлем — пікір, факт емес?", "Какое предложение текста — мнение, а не факт?"),
        options: [
          { id: "A", text: L("Бағалау сөзі бар сөйлем", "Предложение с оценочным словом"), correct: true },
          { id: "B", text: L("Сан мен өлшемі бар сөйлем", "Предложение с числом и единицей"), trapId: "opinion_in_fact_costume" },
          { id: "C", text: L("Оқиға туралы сөйлем", "Предложение о событии"), trapId: "author_voice_blur" },
          { id: "D", text: L("Көрсетілген уақыт", "Указанное время"), trapId: "number_magnet" },
        ],
        evidenceSentenceIds: [last],
        ladder: [
          { text: L("«Ең», «жаман», «керек» сияқты сөздерді ізде.", "Ищи слова вроде «самый», «плохой», «нужно».") },
          { text: L("Бұл сөйлемді өлшеуге бола ма?", "Можно ли это предложение измерить?") },
          { text: L("Факт тексеріледі, пікір — жоқ.", "Факт проверяется, мнение — нет.") },
        ],
        difficulty: 1250,
      },
      {
        id: uid("t"), skill: "evaluate", tags: ["apply_to_life"], kind: "open",
        prompt: L("Дәлелде: мәтіндегі бір сөйлемді келтіріп, өз қорытындыңды жаз.", "Докажи: приведя одно предложение из текста, напиши свой вывод."),
        options: undefined,
        evidenceSentenceIds: [1],
        rubric: {
          0: L("Мәтінге сүйену жоқ", "Нет опоры на текст"),
          1: L("Сөйлем бар, байланыс жоқ", "Предложение есть, связи нет"),
          2: L("Сөйлем + өз қорытынды", "Предложение + свой вывод"),
        },
        ladder: [
          { text: L("Сұраққа қай сөйлем жауап береді?", "Какое предложение отвечает на вопрос?") },
          { text: L("Оны өз сөзіңмен қайта айт.", "Перескажи его своими словами.") },
          { text: L("«Себебі…» деп жалғастыр.", "Продолжи: «потому что…».") },
        ],
        difficulty: 1300,
      },
    ],
    glossary: [],
    meta: {
      author: "human",
      reviewedBy: "rule-drafter",
      reviewStatus: "draft",
      readingLevel: 8,
      words: text.split(/\s+/).length,
      track: "education",
      license: "teacher-owned",
    },
  };
}

export function Studio() {
  const lang = useTusin((s) => s.lang);
  const airplane = useTusin((s) => s.airplane);
  const drafts = useTusin((s) => s.drafts);
  const addDraft = useTusin((s) => s.actions.addDraft);
  const removeDraft = useTusin((s) => s.actions.removeDraft);
  const acceptDraft = useTusin((s) => s.actions.acceptDraft);
  const d = t(lang);
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [usedAI, setUsedAI] = useState(false);

  const canGenerate = text.trim().length > 120;

  async function generate() {
    if (!canGenerate) return;
    setBusy(true);
    setUsedAI(false);
    const contentLang: ContentLang = lang === "kk" ? "kk" : "ru";
    const t1 = title.trim() || text.trim().slice(0, 40);
    let pack = draftByRules(text.trim(), contentLang, t1);
    // optional cloud draft (level 2) — honest fallback to rules
    if (!airplane) {
      try {
        const res = await fetch("/api/compile-pack", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: text.trim(), lang: contentLang, title: t1 }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.pack?.tasks?.length >= 3) {
            pack = { ...data.pack, id: uid("draft"), meta: { ...data.pack.meta, reviewStatus: "needs_native_review" } };
            setUsedAI(true);
          }
        }
      } catch { /* offline → rules draft stays */ }
    }
    addDraft(pack);
    setBusy(false);
    toast({ title: d.studioDraft, description: usedAI ? d.studioDraftAI : d.studioDraftRules });
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl flex items-center gap-2"><Wrench className="h-6 w-6 text-seal" /> {d.studioTitle}</h1>
        <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
          <Plane className="h-3.5 w-3.5" /> {airplane ? d.studioDraftRules : d.level2}
        </p>
      </div>

      <Card>
        <CardContent className="p-5 space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={d.planText}
            className="w-full rounded-lg border bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            aria-label={d.planText}
          />
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={d.studioPastePh}
            rows={8}
            aria-label={d.studioPaste}
          />
          <p className="text-xs text-muted-foreground">{d.studioPaste} · ≥120 {d.words}</p>
          <Button onClick={generate} disabled={!canGenerate || busy} className="gap-2">
            <Wand2 className="h-4 w-4" />
            {busy ? d.scanProcessing : d.studioGenerate}
          </Button>
        </CardContent>
      </Card>

      {/* methodist queue — AI drafts, humans approve */}
      {drafts.length > 0 && (
        <Card>
          <CardContent className="p-5 space-y-4">
            <p className="font-display font-bold text-lg flex items-center gap-2"><Sparkles className="h-5 w-5 text-seal" /> {d.methodistQueue}</p>
            {drafts.map((p) => (
              <div key={p.id} className="rounded-xl border p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{p.title}</p>
                  <Badge variant={p.meta.reviewStatus === "needs_native_review" ? "outline" : "secondary"} className="text-[10px] shrink-0">
                    {p.meta.reviewStatus === "needs_native_review" ? d.reviewStatusNeeds : d.reviewStatusDraft}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {d.authorDraft}: {p.meta.author === "ai_draft" ? "AI" : d.studioDraftRules.split("(")[0]} · {p.tasks.length} {d.sheetTask.toLowerCase()} · {p.meta.words} {d.words}
                </p>
                <ul className="text-xs space-y-1">
                  {p.tasks.map((task) => (
                    <li key={task.id} className="flex gap-2">
                      <span className="text-muted-foreground w-14 shrink-0">{task.skill}</span>
                      <span className="line-clamp-1">{task.prompt}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2 pt-1">
                  <Button size="sm" className="gap-1" onClick={() => { acceptDraft(p.id); toast({ description: d.studioAccept }); }}>
                    <Check className="h-4 w-4" /> {d.studioAccept}
                  </Button>
                  <Button size="sm" variant="outline" className="gap-1" onClick={() => removeDraft(p.id)}>
                    <X className="h-4 w-4" /> {d.studioReject}
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
