import { NextResponse } from "next/server";
import { z } from "zod";

// ============================================================
// POST /api/oqylab/namelab — onomastics researcher.
// Two modes:
//   mode=extra → {ok, data:{extra:{kk,ru}}} — 2-3 sentence
//                interesting fact for a known name.
//   mode=full  → {ok, data:{record:{meaning,famous,variants}}}
//                — full research for a name NOT in the offline bank.
// Sanitize: letters/dashes/spaces only. zod validation with 1
// retry, 8s hard deadline. Failure → {ok:false,error:
// "AI_UNAVAILABLE"} status 200 — the client hides gracefully.
// ============================================================

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(40),
  lang: z.enum(["kk", "ru", "en"]),
  mode: z.enum(["extra", "full"]),
});

const extraSchema = z.object({
  extra: z.object({
    kk: z.string().min(1),
    ru: z.string().min(1),
    en: z.string().min(1).optional(),
  }),
});

const recordSchema = z.object({
  record: z.object({
    meaning: z.object({
      kk: z.string().min(1),
      ru: z.string().min(1),
      en: z.string().min(1).optional(),
    }),
    famous: z
      .array(
        z.object({
          name: z.string().min(1),
          who: z.object({
            kk: z.string().min(1),
            ru: z.string().min(1),
            en: z.string().min(1).optional(),
          }),
        })
      )
      .min(1)
      .max(6),
    variants: z.array(z.string().min(1)).max(8),
  }),
});

/** Strip anything except letters/dashes/spaces. */
function sanitizeName(raw: string): string {
  return raw
    .replace(/[^\p{L}\-\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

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
    { feature: "namelab", totalTimeoutMs: timeoutMs }
  );
  if (!out) throw new Error("AI_TIMEOUT");
  return out.text;
}

const SYSTEM_KK = `Сен — антропонимика (есімдер ғылымы) зерттеушісісің. Қазақ есімдерін біліп, олардың этимологиясын, танымал иелерін және нұсқаларын дәл және қысқа айтасың.
Ережелер:
1. Отбасылық, балаларға лайықты тіл қолданасың.
2. Ойдан шығарылған дәл статистика (пайыз, санақ) жазбайсың.
3. Жауапты СТРОГО JSON форматында қайтарасың, қосымша мәтін жоқ.
4. Егер есім қазақы емес болса — шынайы түсіндір, бірақ ойдан дерек ойлап таппа.`;

const SYSTEM_RU = `Ты — исследователь ономастики (науки об именах). Знаешь казахские имена, их этимологию, известных носителей и варианты, излагаешь точно и кратко.
Правила:
1. Язык — семейный, подходит детям.
2. Не выдумываешь точную статистику (проценты, подсчёты).
3. Ответ возвращаешь СТРОГО в формате JSON, без лишнего текста.
4. Если имя не казахское — честно объясни это, не выдумывай факты.`;

const SYSTEM_EN = `You are a researcher of onomastics (the study of names). You know Kazakh names, their etymology, notable bearers and variants, and you explain precisely and briefly.
Rules:
1. Use family-friendly language suitable for children.
2. Never invent exact statistics (percentages, counts).
3. Return the answer STRICTLY as JSON with no extra text. When the format below includes an "en" field, write it in clear simple English alongside kk and ru.
4. If the name is not Kazakh — say so honestly, never invent facts.`;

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
  const name = sanitizeName(parsed.data.name);
  const { lang, mode } = parsed.data;
  if (!name) {
    return NextResponse.json({ ok: false, error: "BAD_BODY" }, { status: 400 });
  }

  const system = lang === "kk" ? SYSTEM_KK : lang === "ru" ? SYSTEM_RU : SYSTEM_EN;
  const user =
    mode === "extra"
      ? lang === "kk"
        ? `Есім: "${name}". Осы есім туралы қызықты факт жаз (2-3 сөйлем, қазақша және орысша). Формат: {"extra":{"kk":"...","ru":"..."}}. Тек JSON қайтар.`
        : lang === "ru"
          ? `Имя: "${name}". Напиши интересный факт об этом имени (2-3 предложения, на казахском и русском). Формат: {"extra":{"kk":"...","ru":"..."}}. Верни только JSON.`
          : `Name: "${name}". Write an interesting fact about this name (2-3 sentences, in Kazakh, Russian AND English). Format: {"extra":{"kk":"...","ru":"...","en":"..."}}. Return only JSON.`
      : lang === "kk"
        ? `Есім: "${name}". Осы есімді толық зерттеп шық: мағынасы (этимология), танымал иелері (1-3 адам, нақты тұлғалар) және нұсқалары. Формат: {"record":{"meaning":{"kk":"...","ru":"..."},"famous":[{"name":"...","who":{"kk":"...","ru":"..."}}],"variants":["..."]}}. Тек JSON қайтар.`
        : lang === "ru"
          ? `Имя: "${name}". Исследуй это имя полностью: значение (этимология), известные носители (1-3 реальных человека) и варианты. Формат: {"record":{"meaning":{"kk":"...","ru":"..."},"famous":[{"name":"...","who":{"kk":"...","ru":"..."}}],"variants":["..."]}}. Верни только JSON.`
          : `Name: "${name}". Research this name fully: meaning (etymology), famous bearers (1-3 real people) and variants. Format: {"record":{"meaning":{"kk":"...","ru":"...","en":"..."},"famous":[{"name":"...","who":{"kk":"...","ru":"...","en":"..."}}],"variants":["..."]}}. Return only JSON.`;

  // 8s total deadline; retry once with a stricter JSON nudge if time allows.
  const deadline = Date.now() + 8000;
  const schema = mode === "extra" ? extraSchema : recordSchema;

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
      if (!jsonStr) continue;
      let jsonObj: unknown;
      try {
        jsonObj = JSON.parse(jsonStr);
      } catch {
        continue;
      }
      const valid = schema.safeParse(jsonObj);
      if (!valid.success) continue;
      return NextResponse.json({ ok: true, data: valid.data }, { status: 200 });
    } catch {
      // fall through to the next attempt / final error
    }
  }

  return NextResponse.json(
    { ok: false, error: "AI_UNAVAILABLE" },
    { status: 200 }
  );
}
