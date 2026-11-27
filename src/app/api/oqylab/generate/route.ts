import { NextRequest, NextResponse } from "next/server";
import { packWithRefs, type Lang, type Pack } from "@/lib/oqylab/schema";
import { isAiMock } from "@/lib/oqylab/aimock";
import { PACKS } from "@/data/packs";

export const runtime = "nodejs";
export const maxDuration = 60;

// ============================================================
// POST /api/oqylab/generate (W6) — AI Studio v2.
// Input: {mode:"topic"|"text", value, lang, grade}.
// Output tiers:
//   structure  → {ok:false, error:"PACK_INVALID", tier:"structure"} (no draft)
//   references → {ok:true, data:{draft, tier:"references", issues[]}} (editable)
//   quality    → {ok:true, data:{draft, tier:"quality", issues[]}} (save blocked)
//   ok         → {ok:true, data:{draft, tier:"ok", issues:[]}}
// Error taxonomy: AI_NOT_CONFIGURED | UNSAFE_CONTENT | PACK_INVALID |
//   NO_SOURCE | TEXT_TOO_LONG | AI_TIMEOUT | RATE_LIMITED.
// Server-side cancel: the generation is abandoned when the browser
// disconnects (req.signal checked between retries).
// Mock mode (OQYLAB_AI_MOCK=1): deterministic draft from the seed bank.
// ============================================================

const MAX_TEXT = 4000;

// ---------- simple in-memory rate limiter (RATE_LIMITED) ----------

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 6; // generations per window per client
const rateBuckets = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const arr = (rateBuckets.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (arr.length >= RATE_MAX) {
    rateBuckets.set(key, arr);
    return true;
  }
  arr.push(now);
  rateBuckets.set(key, arr);
  if (rateBuckets.size > 500) {
    // prune stale buckets occasionally
    for (const [k, v] of rateBuckets)
      if (v.every((t) => now - t >= RATE_WINDOW_MS)) rateBuckets.delete(k);
  }
  return false;
}

function persona(lang: Lang): string {
  const kk = `Сен — 7-9 сыныптарға арналған мәтіндік тапсырмалардың әдістемешісісң (PISA моделі). Сен ОҚУ МӘТІНІнен 4 сұрақтан тұратын пакет жасайсың.

БЛЮПРИНТ (міндетті тәртіп):
1. locate дағдысы, choice түрі, level 1 — мәтіннен нақты фактіні табу.
2. interpret дағдысы, evidence түрі, level 2 — себеп-салдар сөйлемін белгілеу.
3. interpret дағдысы, choice түрі, level 3 — екі сөйлемді қосып қорытынды.
4. evaluate дағдысы, open түрі, level 4 — өз пікірін дәлелмен жазу.

ШЫҒАРУ: ТЕК JSON, түсіндірмесіз. Схема:
{
 "id": "gen-<латын-таңбалар>", "version": 2, "rural": true,
 "title": {"kk": "...", "ru": "..."},
 "blocks": [{"id":"b1","type":"prose","sentences":[{"sid":"s1","text":{"kk":"...","ru":"..."}}, ... 8-10 сөйлем]}],
 "questions": [
  {"id":"q1","skill":"locate","kind":"choice","level":1,
   "prompt":{"kk":"...","ru":"..."},
   "options":[{"id":"o1","text":{"kk":"...","ru":"..."}},{"id":"o2",...},{"id":"o3",...},{"id":"o4",...}],
   "correct":"o1",
   "acceptedEvidenceSets":[["s2"]],
   "reason":{"options":[{"id":"r1","text":{"kk":"...","ru":"..."},"feedback":{"kk":"...","ru":"..."}},{"id":"r2",...}],"correct":"r1"},
   "hints":[{"kk":"...","ru":"..."},{"kk":"...","ru":"..."},{"kk":"...","ru":"..."}]},
  ... q2: kind "evidence", acceptedEvidenceSets [["s3"]], options жоқ
  ... q3: kind "choice" + reason + қате нұсқаларда "trap" және "why": {"kk","ru"}
  ... q4: kind "open", "openRubric":{"stems":{"kk":"...","ru":"..."}}
 ]
}
Ережелер: дұрыс нұсқада trap/why ЖОҚ; әрбір қате нұсқада "trap" (word_match|near_detail|outside_knowledge|overgeneralize|opposite|misread_table біреуі) және "why" болу керек (тек q3-те міндетті, басқа choice-та да жақсы). hints ешқашан жауапты атамайды. Ерекше: kk және ru мәтіндері бірдей мағынада. Тек 8-10 сөйлем.`;
  const ru = `Ты — методист текстовых заданий для 7-9 классов (модель PISA). Ты создаёшь пакет из 4 вопросов по тексту для чтения.

БЛЮПРИНТ (обязательный порядок):
1. навык locate, тип choice, level 1 — найти точный факт в тексте.
2. навык interpret, тип evidence, level 2 — отметить предложение-причину.
3. навык interpret, тип choice, level 3 — вывод из двух предложений.
4. навык evaluate, тип open, level 4 — своё мнение с доказательством.

ВЫВОД: ТОЛЬКО JSON, без пояснений. Схема:
{
 "id": "gen-<латиница>", "version": 2, "rural": true,
 "title": {"kk": "...", "ru": "..."},
 "blocks": [{"id":"b1","type":"prose","sentences":[{"sid":"s1","text":{"kk":"...","ru":"..."}}, ... 8-10 предложений]}],
 "questions": [
  {"id":"q1","skill":"locate","kind":"choice","level":1,
   "prompt":{"kk":"...","ru":"..."},
   "options":[{"id":"o1","text":{"kk":"...","ru":"..."}},{"id":"o2",...},{"id":"o3",...},{"id":"o4",...}],
   "correct":"o1",
   "acceptedEvidenceSets":[["s2"]],
   "reason":{"options":[{"id":"r1","text":{"kk":"...","ru":"..."},"feedback":{"kk":"...","ru":"..."}},{"id":"r2",...}],"correct":"r1"},
   "hints":[{"kk":"...","ru":"..."},{"kk":"...","ru":"..."},{"kk":"...","ru":"..."}]},
  ... q2: kind "evidence", acceptedEvidenceSets [["s3"]], без options
  ... q3: kind "choice" + reason + у неверных вариантов "trap" и "why": {"kk","ru"}
  ... q4: kind "open", "openRubric":{"stems":{"kk":"...","ru":"..."}}
 ]
}
Правила: у верного варианта НЕТ trap/why; у каждого неверного — "trap" (word_match|near_detail|outside_knowledge|overgeneralize|opposite|misread_table) и "why". hints никогда не называют ответ. kk и ru — одинаковый смысл. Ровно 8-10 предложений.`;
  return lang === "kk" ? kk : ru;
}

function qualityIssues(pack: Pack): string[] {
  const issues: string[] = [];
  for (const q of pack.questions) {
    if (q.skill === "interpret" && q.acceptedEvidenceSets) {
      for (const set of q.acceptedEvidenceSets) {
        const distinct = new Set(set.map((id) => id.split(":")[0].replace(/^s/, "")));
        if (set.length < 2 || distinct.size < 2) {
          issues.push(
            `QUALITY: q(${q.id}) interpret — дәлел жиынында ≥2 түрлі сөйлем қажет / нужно ≥2 разных предложения`
          );
          break;
        }
      }
    }
    // hint leak quick check: a hint must not contain the correct option text
    if (q.options && q.correct) {
      const correct = q.options.find((o) => o.id === q.correct);
      if (correct) {
        for (const h of q.hints) {
          if (
            h.kk.includes(correct.text.kk.slice(0, 12)) ||
            h.ru.includes(correct.text.ru.slice(0, 12))
          ) {
            issues.push(`QUALITY: q(${q.id}) жолдама жауапты ашады / подсказка раскрывает ответ`);
            break;
          }
        }
      }
    }
  }
  return issues;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const lang: Lang = body.lang === "ru" ? "ru" : "kk";
    const mode: "topic" | "text" = body.mode === "text" ? "text" : "topic";
    const value = String(body.value ?? "").trim();

    if (!value) return NextResponse.json({ ok: false, error: "NO_SOURCE" });
    if (mode === "text" && value.length > MAX_TEXT) {
      return NextResponse.json({ ok: false, error: "TEXT_TOO_LONG" });
    }

    // rate limit — honest protection for the shared demo deployment
    const clientKey =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    if (rateLimited(clientKey)) {
      return NextResponse.json({ ok: false, error: "RATE_LIMITED" });
    }

    // mock mode: deterministic valid draft cloned from the seed bank
    if (isAiMock()) {
      const seed =
        (mode === "text" ? PACKS.find((p) => p.questions.length >= 4) : PACKS[0]) ??
        PACKS[0];
      const draft = {
        ...seed,
        id: "gen-mock",
        title: {
          kk: `${seed.title.kk} (${value.slice(0, 24)})`,
          ru: `${seed.title.ru} (${value.slice(0, 24)})`,
        },
      } as Pack;
      return NextResponse.json({ ok: true, data: { draft, tier: "ok", issues: [] } });
    }

    const userPrompt =
      mode === "text"
        ? `Берілген мәтінді пайдаланып пакет жаса / Используй данный текст:\n\n${value.slice(0, MAX_TEXT)}`
        : `Тақырып: ${value.slice(0, 120)}. Осы тақырыпта 8-10 сөйлемді оқу мәтінін өзің жаз (Қазақстан контексті, ауылдық өмірге жақын), содан кейін пакет жаса / Напиши сам текст для чтения (8-10 предложений, казахстанский контекст, близкий к сельской жизни), затем создай пакет.`;

    const { default: ZAI } = await import("z-ai-web-dev-sdk");
    const zai = await ZAI.create();

    let draftRaw: string | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (req.signal.aborted) {
        return NextResponse.json({ ok: false, error: "AI_TIMEOUT" });
      }
      const reply = await Promise.race([
        (async () => {
          const completion = await zai.chat.completions.create({
            messages: [
              { role: "assistant", content: persona(lang) },
              {
                role: "user",
                content:
                  userPrompt +
                  (attempt > 0 ? "\n\nАлдыңғы жауап жарамсыз болды. ТЕК дұрыс JSON қайтар / Предыдущий ответ был невалиден. Верни ТОЛЬКО корректный JSON." : ""),
              },
            ],
            thinking: { type: "disabled" },
          });
          return completion.choices[0]?.message?.content?.trim() ?? null;
        })(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 25000)),
      ]);
      if (reply) {
        draftRaw = reply;
        const jsonMatch = reply.match(/\{[\s\S]*\}/);
        if (!jsonMatch) continue;
        try {
          const candidate = JSON.parse(jsonMatch[0]);
          candidate.version = 2;
          candidate.rural = true;
          const parsed = packWithRefs.safeParse(candidate);
          if (parsed.success) {
            const pack = parsed.data as Pack;
            const issues = qualityIssues(pack);
            return NextResponse.json({
              ok: true,
              data: {
                draft: pack,
                tier: issues.length === 0 ? "ok" : "quality",
                issues,
                elapsedMs: undefined,
              },
            });
          }
          // classify: reference errors vs structural
          const refErrors = parsed.error.issues
            .map((i) => i.message)
            .filter((m: string) => m.includes("PACK_REF") || m.includes("evidence id") || m.includes("correct"));
          if (refErrors.length > 0 && attempt === 2) {
            // references tier: show the editable draft with the error list
            return NextResponse.json({
              ok: true,
              data: {
                draft: { ...candidate, version: 2 },
                tier: "references",
                issues: parsed.error.issues.map((i) => i.message).slice(0, 12),
              },
            });
          }
        } catch {
          /* JSON parse failed — retry */
        }
      }
      if (req.signal.aborted) {
        return NextResponse.json({ ok: false, error: "AI_TIMEOUT" });
      }
    }

    if (draftRaw) {
      return NextResponse.json({ ok: false, error: "PACK_INVALID", tier: "structure" });
    }
    return NextResponse.json({ ok: false, error: "AI_TIMEOUT" });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (/unsafe|content.?policy/i.test(msg)) {
      return NextResponse.json({ ok: false, error: "UNSAFE_CONTENT" });
    }
    return NextResponse.json({ ok: false, error: "AI_NOT_CONFIGURED" });
  }
}
