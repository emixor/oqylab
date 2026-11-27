import { NextRequest, NextResponse } from "next/server";
import type { Lang } from "@/lib/oqylab/schema";
import { isAiMock } from "@/lib/oqylab/aimock";

export const runtime = "nodejs";

// ============================================================
// POST /api/oqylab/report (W6) — weekly AI insights from
// AGGREGATES ONLY: no names, no identity codes, no answers of
// children ever leave the browser (study.gg privacy rule).
// Fails gracefully → the rule-based conclusion still renders.
// ============================================================

interface SkillAgg {
  n: number;
  pct: number;
  guessedPct: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const lang: Lang = body.lang === "ru" ? "ru" : "kk";
    const skills: SkillAgg[] = Array.isArray(body.skills) ? body.skills.slice(0, 3) : [];
    const students = Number(body.students ?? 0);
    const answers = Number(body.answers ?? 0);

    if (answers < 3) {
      return NextResponse.json({ ok: false, error: "NO_SOURCE" });
    }

    // mock mode: deterministic aggregates-only insight (offline demo / tests)
    if (isAiMock()) {
      const weakest = [...skills].sort((a, b) => a.pct - b.pct)[0];
      return NextResponse.json({
        ok: true,
        data: {
          ai: true,
          headline:
            lang === "kk" ? "ИИ қорытындысы (агрегаттар бойынша)" : "Вывод ИИ (по агрегатам)",
          tips:
            lang === "kk"
              ? [
                  "Ең әлсіз дағды бойынша 3 тапсырманы «Ертеңгі топтарға» бекіт.",
                  `Угадывание без следа жоғары дағдыда — «дәлелде»-циклін жиілет (${weakest ? Math.round(weakest.guessedPct) : "?"}%).`,
                  "Апта соңында PRE/POST өлшемін қайталаңыз.",
                ]
              : [
                  "Закрепи 3 задания по самому слабому навыку в «группах завтрашнего дня».",
                  `Доля угадываний без следа высока — чаще включай цикл «докажи» (${weakest ? Math.round(weakest.guessedPct) : "?"}%).`,
                  "В конце недели повторите PRE/POST измерение.",
                ],
        },
      });
    }

    const agg = skills
      .map((s, i) => `skill${i + 1}: n=${s.n}, avg=${s.pct}%, guessedWithoutTrace=${s.guessedPct}%`)
      .join("; ");

    const system =
      lang === "kk"
        ? `Ты — методист начальной школы Казахстана. Тебе даны ТОЛЬКО агрегированные проценты класса (ни имён, ни кодов). Дай 3 конкретные рекомендации учителю на следующую неделю. Формат: строго JSON {"tips":["...","...","..."]}. Каждая рекомендация — одно предложение, с конкретным действием.`
        : `Ты — школьный методист в Казахстане. Тебе даны ТОЛЬКО агрегированные проценты класса (ни имён, ни кодов). Дай 3 конкретные рекомендации учителю на следующую неделю. Формат: строго JSON {"tips":["...","...","..."]}. Каждая рекомендация — одно предложение с конкретным действием.`;

    const user = `Класс: ${students} учеников, ${answers} ответов. Агрегаты: ${agg}`;

    const { default: ZAI } = await import("z-ai-web-dev-sdk");
    const zai = await ZAI.create();
    const reply = await Promise.race([
      (async () => {
        const completion = await zai.chat.completions.create({
          messages: [
            { role: "assistant", content: system },
            { role: "user", content: user },
          ],
          thinking: { type: "disabled" },
        });
        return completion.choices[0]?.message?.content?.trim() ?? null;
      })(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
    ]);

    if (!reply) return NextResponse.json({ ok: false, error: "AI_TIMEOUT" });

    const jsonMatch = reply.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]) as { tips?: unknown };
        const tips = Array.isArray(parsed.tips)
          ? parsed.tips.filter((x): x is string => typeof x === "string").slice(0, 3)
          : [];
        if (tips.length > 0) {
          return NextResponse.json({
            ok: true,
            data: {
              ai: true,
              headline: lang === "kk" ? "ИИ қорытындысы (агрегаттар бойынша)" : "Вывод ИИ (по агрегатам)",
              tips,
            },
          });
        }
      } catch {
        /* fall through */
      }
    }
    return NextResponse.json({ ok: false, error: "PACK_INVALID" });
  } catch {
    return NextResponse.json({ ok: false, error: "AI_TIMEOUT" });
  }
}
