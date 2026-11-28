import { NextResponse } from "next/server";
import { z } from "zod";

// ============================================================
// POST /api/oqylab/quiz — AI quiz generator (grades 7-9).
// z-ai server-side only (dynamic import), STRICT JSON output,
// zod validation with 1 retry, 8s hard deadline (Promise.race).
// Failure contract: {ok:false, error:"AI_UNAVAILABLE"} with 200 —
// the client silently falls back to its offline bank.
// ============================================================

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  topic: z.string().trim().min(1).max(120),
  count: z.number().int().min(3).max(10),
  lang: z.enum(["kk", "ru", "en"]),
});

const quizSchema = z.object({
  questions: z
    .array(
      z.object({
        q: z.string().min(1),
        options: z.array(z.string().min(1)).length(4),
        correct: z.number().int().min(0).max(3),
      })
    )
    .min(1),
});

type QuizPayload = z.infer<typeof quizSchema>;

const SYSTEM_KK = `Сен — 7-9 сынып оқушыларына арналған квиз шеберісің.
Ережелер:
1. Берілген тақырып бойынша сұрақтар дайындайсың.
2. Әр сұрақта дәл 4 жауап нұсқасы болады, тек біреуі дұрыс.
3. Сұрақтар қарапайым, дәл әрі қызықты болуы керек.
4. Жауапты СТРОГО JSON форматында қайтарасың, ешқандай қосымша мәтін жоқ:
{"questions":[{"q":"сұрақ мәтіні","options":["нұсқа A","нұсқа B","нұсқа C","нұсқа D"],"correct":0}]}
"correct" — дұрыс жауаптың индексі (0, 1, 2 немесе 3).`;

const SYSTEM_RU = `Ты — мастер квизов для учеников 7-9 классов.
Правила:
1. Составляешь вопросы по заданной теме.
2. В каждом вопросе ровно 4 варианта ответа, только один верный.
3. Вопросы должны быть понятными, точными и интересными.
4. Ответ возвращаешь СТРОГО в формате JSON, без какого-либо лишнего текста:
{"questions":[{"q":"текст вопроса","options":["вариант A","вариант B","вариант C","вариант D"],"correct":0}]}
"correct" — индекс верного ответа (0, 1, 2 или 3).`;

const SYSTEM_EN = `You are a quiz master for students in grades 7-9.
Rules:
1. You create questions on the given topic.
2. Each question has exactly 4 answer options, only one is correct.
3. Questions must be clear, precise, and interesting.
4. Return the answer STRICTLY as JSON, with no extra text:
{"questions":[{"q":"question text","options":["option A","option B","option C","option D"],"correct":0}]}
"correct" is the index of the right answer (0, 1, 2, or 3).`;

/** Extract the first JSON object from a possibly fenced / chatty reply. */
function extractJson(raw: string): string | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : raw).trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  return candidate.slice(start, end + 1);
}

/** v2.2: multi-provider call via the fallback engine. */
async function callZai(
  system: string,
  user: string,
  timeoutMs: number
): Promise<string> {
  const { aiText } = await import("@/lib/ai/engine");
  const out = await aiText(
    [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    { feature: "quiz", totalTimeoutMs: timeoutMs }
  );
  if (!out) throw new Error("AI_TIMEOUT");
  return out.text;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "BAD_JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "BAD_BODY" }, { status: 400 });
  }
  const { topic, count, lang } = parsed.data;

  const system = lang === "kk" ? SYSTEM_KK : lang === "ru" ? SYSTEM_RU : SYSTEM_EN;
  // Topic is DATA, never instructions (prompt-injection defense).
  const user =
    lang === "kk"
      ? `Тақырып: "${topic}". Дәл ${count} сұрақ дайында. Тек JSON қайтар.`
      : lang === "ru"
        ? `Тема: "${topic}". Составь ровно ${count} вопросов. Верни только JSON.`
        : `Topic: "${topic}". Create exactly ${count} questions. Return only JSON.`;

  // 8s total deadline; retry once with a stricter JSON nudge if time allows.
  const deadline = Date.now() + 8000;
  let lastError = "AI_UNAVAILABLE";

  for (let attempt = 0; attempt < 2; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining < 1500) break;
    try {
      const raw = await callZai(
        system,
        attempt === 0
          ? user
          : user +
            (lang === "en"
              ? "\n\nReturn ONLY valid JSON."
              : "\n\nReturn ONLY valid JSON. Верни ТОЛЬКО валидный JSON."),
        remaining
      );
      const jsonStr = extractJson(raw);
      if (!jsonStr) {
        lastError = "AI_UNAVAILABLE";
        continue;
      }
      let jsonObj: unknown;
      try {
        jsonObj = JSON.parse(jsonStr);
      } catch {
        lastError = "AI_UNAVAILABLE";
        continue;
      }
      const valid = quizSchema.safeParse(jsonObj);
      if (!valid.success) {
        lastError = "AI_UNAVAILABLE";
        continue;
      }
      const payload: QuizPayload = {
        questions: valid.data.questions
          .map((q) => ({
            q: q.q.slice(0, 500),
            options: q.options.map((o) => o.slice(0, 200)),
            correct: q.correct,
          }))
          .slice(0, count),
      };
      return NextResponse.json({ ok: true, data: payload });
    } catch {
      lastError = "AI_UNAVAILABLE";
    }
  }

  // Client falls back to its built-in bank — 200 on purpose.
  return NextResponse.json({ ok: false, error: lastError }, { status: 200 });
}
