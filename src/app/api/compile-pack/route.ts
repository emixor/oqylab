// POST /api/compile-pack — Studio «Құрал» (intelligence level 2).
// The cloud LLM drafts a pack from the teacher's text. A teacher MUST accept it
// (Iron Law 8); drafts are never 'approved'. Output is validated with zod; any
// failure → the client's rule-based drafter takes over honestly.

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const OptionSchema = z.object({
  id: z.enum(["A", "B", "C", "D"]),
  text: z.string().min(1),
  correct: z.boolean().optional(),
  trapId: z.string().optional(),
  whyTempting: z.string().optional(),
});

const TaskSchema = z.object({
  id: z.string(),
  skill: z.enum(["find", "infer", "evaluate", "math"]),
  kind: z.enum(["mcq", "open", "numeric", "evidence_pick"]),
  prompt: z.string().min(4),
  options: z.array(OptionSchema).optional(),
  evidenceSentenceIds: z.array(z.number()).default([]),
  rubric: z.record(z.string(), z.string()).optional(),
  ladder: z.array(z.union([z.string(), z.object({ text: z.string() }).passthrough()])).optional(),
  debrief: z.string().optional(),
  difficulty: z.number().min(600).max(1800).default(1000),
}).passthrough();

const PackSchema = z.object({
  title: z.string().min(2),
  sentences: z.array(z.object({ id: z.number(), text: z.string().min(2) })).min(4),
  tasks: z.array(TaskSchema).min(3),
}).passthrough();

const PROMPTS = {
  kk: `Сен «Түсін» платформасының әдіскер-көмекшісісі. Мұғалімнің мәтінінен 7-9 сыныпқа арналған тапсырма пакетінің ЖОБАСЫН жаса.

ЕРЕЖЕЛЕР:
- Тапсырмалар find (нақты ақпарат табу), infer (қорытынды), evaluate (факт/пікір) дағдыларын қамтуы тиіс.
- Әр mcq тапсырмада 4 нұсқа, дұрысы БІРЕУ (correct: true), әр бұрыс нұсқада trapId (number_magnet, wrong_paragraph, half_truth, opinion_in_fact_costume, unit_slip, first_match_stop, negation_miss, advert_as_rule, author_voice_blur).
- evidenceSentenceIds — дұрыс жауапты дәлелдейтін сөйлем нөмірлері.
- Әр тапсырмаға 3 «кеңес сатысы» (ladder): ЖАУАП ЖОҚ, тек бағыттаушы сұрақтар!
- ladder — бұл [{ "text": "..." }] тізімі.
- Бір open тапсырма: rubric { "0": "...", "1": "...", "2": "..." }.
- Мәтінді өзгертпе — sentences ретінде мәтінді нөмірленген сөйлемдерге бөл.
- Тек JSON қайтар: { "title": "...", "sentences": [...], "tasks": [...] }`,
  ru: `Ты — помощник-методист платформы «Түсін». Из текста учителя сделай ЧЕРНОВИК пакета заданий для 7–9 класса.

ПРАВИЛА:
- Задания должны покрывать навыки find (поиск информации), infer (вывод), evaluate (факт/мнение).
- В каждом mcq 4 варианта, правильный ОДИН (correct: true), у каждого неверного — trapId (number_magnet, wrong_paragraph, half_truth, opinion_in_fact_costume, unit_slip, first_match_stop, negation_miss, advert_as_rule, author_voice_blur).
- evidenceSentenceIds — номера предложений, доказывающих правильный ответ.
- К каждому заданию 3 «ступени лестницы» (ladder): БЕЗ ответа, только наводящие вопросы!
- ladder — это массив [{ "text": "..." }].
- Одно задание open с rubric { "0": "...", "1": "...", "2": "..." }.
- Текст не меняй — разбей его на нумерованные предложения в sentences.
- Верни ТОЛЬКО JSON: { "title": "...", "sentences": [...], "tasks": [...] }`,
  en: `You are the methodist assistant of the TÜSIN platform. Turn the teacher's text into a DRAFT task pack for grades 7–9.

RULES:
- Tasks must cover skills find, infer, evaluate.
- Each mcq: 4 options, exactly ONE correct (correct: true), every wrong option carries a trapId (number_magnet, wrong_paragraph, half_truth, opinion_in_fact_costume, unit_slip, first_match_stop, negation_miss, advert_as_rule, author_voice_blur).
- evidenceSentenceIds: sentence numbers proving the correct answer.
- 3 ladder rungs per task: NO answers, guiding questions only!
- ladder is an array of [{ "text": "..." }].
- One open task with rubric { "0": "...", "1": "...", "2": "..." }.
- Do not change the text — split it into numbered sentences.
- Return ONLY JSON: { "title": "...", "sentences": [...], "tasks": [...] }`,
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text: string = String(body.text ?? "").slice(0, 4000);
    const lang: "kk" | "ru" | "en" = body.lang === "kk" ? "kk" : body.lang === "en" ? "en" : "ru";
    const title: string = String(body.title ?? "").slice(0, 80);
    if (text.trim().length < 120) {
      return NextResponse.json({ pack: null, reason: "text_too_short" }, { status: 200 });
    }

    const { default: ZAI } = await import("z-ai-web-dev-sdk");
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({
      messages: [
        { role: "assistant", content: PROMPTS[lang] },
        { role: "user", content: text },
      ],
      thinking: { type: "disabled" },
    });
    const raw = completion.choices[0]?.message?.content ?? "";
    // extract JSON from a possibly fenced reply
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ pack: null, reason: "no_json" }, { status: 200 });
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonMatch[0]);
    } catch {
      return NextResponse.json({ pack: null, reason: "bad_json" }, { status: 200 });
    }
    const check = PackSchema.safeParse(parsed);
    if (!check.success) {
      return NextResponse.json({ pack: null, reason: "schema" }, { status: 200 });
    }
    const p = check.data;
    // normalize ladders: accept both [{text}] and ["string"] shapes from the model
    const tasks = p.tasks.map((t, i) => ({
      ...t,
      id: `ai-${i}-${Date.now().toString(36)}`,
      tags: ["explicit_info"],
      ladder: (Array.isArray((t as { ladder?: unknown }).ladder)
        ? ((t as { ladder: unknown[] }).ladder as Array<Record<string, string>>)
        : []).map((r) => ({ text: String(r.text ?? r) })).slice(0, 3),
    }));
    const pack = {
      id: `ai-${Date.now().toString(36)}`,
      plotId: "custom",
      lang: body.lang === "kk" ? "kk" : "ru",
      title: p.title || title,
      genre: "notice",
      sentences: p.sentences,
      tasks,
      glossary: [],
      meta: {
        author: "ai_draft" as const,
        reviewedBy: "cloud-llm",
        reviewStatus: "needs_native_review" as const,
        readingLevel: 8 as const,
        words: text.split(/\s+/).length,
        track: "education" as const,
        license: "teacher-owned",
      },
    };
    return NextResponse.json({ pack, fallback: false });
  } catch {
    return NextResponse.json({ pack: null, fallback: true }, { status: 200 });
  }
}
