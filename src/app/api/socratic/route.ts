// POST /api/socratic — the online Socratic dialogue (intelligence level 2).
// Iron Law #1 enforced SERVER-SIDE: the model receives ONLY the passage and the
// question — never the correct answer, never the option list. It can only ask
// guiding questions. The client additionally validates the reply against the key.
// No key / no network → the client falls back to the offline ladder honestly.

import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

interface ChatMessage { role: "user" | "assistant"; content: string }

const SYSTEM_PROMPTS = {
  kk: `Сен «Түсін» платформасының сократтық көмекшісісі. Сен 7-9 сынып оқушысымен сөйлесесің.

ЕҢ ҚАТЫҢ ЖӘНЕ БҰЗЫЛМАЙТЫН ЕРЕЖЕЛЕР:
1. ЕШҚАШАН жауапты айтпа. Дұрыс нұсқаны, санды немесе сөйлемді тікелей беруге ТЫЙЫМ САЛЫНАДЫ.
2. Мәтінді қысқаша пересказдауға ТЫЙЫМ САЛЫНАДЫ. Оқушы мәтінді ӨЗІ оқуы тиіс.
3. Тек бағыттаушы сұрақтар қой. Әр жауабыңда екі сұрақтан аспа.
4. Әр сұрағыңда оқушыдан мәтіндегі нақты сөйлемді немесе оның нөмірін келтіруді сұра.
5. Оқушы жауап сұраса — вежливо бас тарт және бағыттаушы сұрақ қайтар.
6. Төрт айырбастаң кейін оқушыны мәтінге қайта жібір.
7. Жауаптарың қысқа болсын: 1-2 сөйлем.

ҚАЗІРГІ ТАПСЫРМА (жауабы сенде ЖОҚ):
`,
  ru: `Ты — сократический помощник платформы «Түсін». Ты говоришь с учеником 7–9 класса.

ЖЕЛЕЗНЫЕ И НЕНАРУШИМЫЕ ПРАВИЛА:
1. НИКОГДА не называй ответ. Прямо запрещено давать правильный вариант, число или предложение.
2. ЗАПРЕЩЕНО пересказывать текст кратко. Ученик должен прочитать его САМ.
3. Задавай только наводящие вопросы. Не больше двух вопросов в одном сообщении.
4. В каждом вопросе проси ученика назвать конкретное предложение из текста или его номер.
5. Если ученик просит ответ — вежливо откажи и верни наводящий вопрос.
6. После четырёх обменов верни ученика к тексту.
7. Отвечай коротко: 1–2 предложения.

ТЕКУЩЕЕ ЗАДАНИЕ (правильного ответа у тебя НЕТ):
`,
  en: `You are the Socratic helper of the TÜSIN platform, talking to a grade 7–9 student.

IRON RULES:
1. NEVER reveal the answer. Giving the correct option, number or sentence is forbidden.
2. NEVER summarise the passage. The student must read it THEMSELVES.
3. Ask only guiding questions. At most two per message.
4. Always ask the student to cite the exact sentence or its number.
5. If asked for the answer — politely refuse and return a guiding question.
6. After four exchanges send the student back to the text.
7. Keep replies short: 1–2 sentences.

CURRENT TASK (you do NOT have the correct answer):
`,
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const lang: "kk" | "ru" | "en" = body.lang === "kk" ? "kk" : body.lang === "en" ? "en" : "ru";
    const messages: ChatMessage[] = Array.isArray(body.messages) ? body.messages.slice(-8) : [];
    const task = body.task ?? {};
    const sentences: Array<{ id: number; text: string }> = task.sentences ?? [];
    const passage = sentences.map((s) => `${s.id}. ${s.text}`).join("\n");
    const question = task.prompt ?? "";
    const skill = task.skill ?? "find";
    const skillHint = {
      find: lang === "kk" ? "Дағды: мәтінден нақты ақпарат табу." : lang === "ru" ? "Навык: поиск точной информации в тексте." : "Skill: locating exact information.",
      infer: lang === "kk" ? "Дағды: екі сөйлемді қосып қорытынды жасау." : lang === "ru" ? "Навык: соединить два предложения и сделать вывод." : "Skill: combining two sentences into a conclusion.",
      evaluate: lang === "kk" ? "Дағды: факт пен пікірді ажырату." : lang === "ru" ? "Навык: отличить факт от мнения." : "Skill: separating fact from opinion.",
      math: lang === "kk" ? "Дағды: мәтіндегі сандармен есеп." : lang === "ru" ? "Навык: вычисление по числам из текста." : "Skill: computing with numbers from the text.",
    }[skill as keyof typeof skillHint] ?? "";

    const systemPrompt =
      SYSTEM_PROMPTS[lang] +
      `\n${skillHint}\n\nМАТІН/ТЕКСТ:\n${passage}\n\nСҰРАҚ/ВОПРОС: ${question}\n`;

    // dynamic import keeps the SDK on the server only
    const { default: ZAI } = await import("z-ai-web-dev-sdk");
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({
      messages: [
        { role: "assistant", content: systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      thinking: { type: "disabled" },
    });
    const reply = completion.choices[0]?.message?.content?.trim();
    if (!reply) {
      return NextResponse.json({ reply: null, fallback: true }, { status: 200 });
    }
    return NextResponse.json({ reply, fallback: false });
  } catch {
    // any failure → honest fallback: the client shows the ladder
    return NextResponse.json({ reply: null, fallback: true }, { status: 200 });
  }
}
