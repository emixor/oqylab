import { NextRequest, NextResponse } from "next/server";
import { shuffleDeterministic } from "@/lib/oqylab/engine";
import type { Lang, Pack } from "@/lib/oqylab/schema";
import { isAiMock } from "@/lib/oqylab/aimock";

export const runtime = "nodejs";

// ============================================================
// POST /api/oqylab/blind-solve (W3/W6) — the publish gate.
// The questions are sent to the LLM WITHOUT the key (shuffled,
// no correct flags); it must agree 100% before a pack becomes
// publishable. Mismatches block with a per-question diff.
// AI unavailable → {solved:false, reason:"AI_UNAVAILABLE"} —
// the pack can still be saved as a DRAFT, honestly unverified.
// ============================================================

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const pack = body.pack as Pack | undefined;
    const lang: Lang = body.lang === "ru" ? "ru" : "kk";
    if (!pack || !Array.isArray(pack.questions)) {
      return NextResponse.json({ ok: false, error: "NO_SOURCE" });
    }

    // Build the keyless sheet: shuffled options, no correct flags
    const sheet = pack.questions
      .filter((q) => q.kind === "choice" || q.kind === "check")
      .map((q) => {
        const opts = shuffleDeterministic(q.options ?? [], `${pack.id}/${q.id}`);
        return {
          qid: q.id,
          prompt: q.prompt[lang],
          aiClaim: q.aiClaim?.[lang],
          options: opts.map((o, i) => ({ letter: String.fromCharCode(65 + i), id: o.id, text: o.text[lang] })),
        };
      });

    if (sheet.length === 0) {
      return NextResponse.json({ ok: true, data: { solved: false, match: 0, total: 0, reason: "NO_CHOICE_QUESTIONS" } });
    }

    // mock mode: the "solver" returns the key — a deterministic pass
    // (used by tests and offline demos; never shown to users)
    if (isAiMock()) {
      return NextResponse.json({
        ok: true,
        data: { solved: true, match: sheet.length, total: sheet.length, mismatches: [] },
      });
    }

    const text = pack.blocks
      .map((b) => {
        if (b.type === "prose") return b.sentences.map((s) => s.text[lang]).join("\n");
        if (b.type === "table")
          return `${b.title[lang]}:\n` + b.rows.map((r) => r.cells.map((c) => c.text[lang]).join(" | ")).join("\n");
        if (b.type === "list")
          return `${b.title[lang]}:\n` + b.items.map((i) => i.text[lang]).join("\n");
        return `${b.title[lang]}: ` + b.bars.map((g) => `${g.label[lang]}=${g.value}`).join(", ");
      })
      .join("\n\n");

    const system = `Ты — внимательный восьмиклассник. Ты решаешь задания по чтению БЕЗ ключа. Отвечай строго JSON: {"answers":[{"qid":"...","optionId":"..."}]}. Никаких объяснений, только JSON.`;

    const user = `ТЕКСТ:\n${text}\n\nЗАДАНИЯ (выбери букву, id варианта):\n${sheet
      .map(
        (s) =>
          `${s.qid}. ${s.aiClaim ? `ЖИ/ИИ утверждает: ${s.aiClaim} — подтверждает текст или противоречит? ` : ""}${s.prompt}\n${s.options.map((o) => `${o.letter}) id=${o.id} ${o.text}`).join("\n")}`
      )
      .join("\n\n")}`;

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
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 20000)),
    ]);

    if (!reply) {
      return NextResponse.json({ ok: true, data: { solved: false, reason: "AI_TIMEOUT", match: 0, total: sheet.length, mismatches: [] } });
    }

    // parse JSON robustly
    const jsonMatch = reply.match(/\{[\s\S]*\}/);
    let answers: Array<{ qid: string; optionId: string }> = [];
    if (jsonMatch) {
      try {
        answers = JSON.parse(jsonMatch[0]).answers ?? [];
      } catch {
        answers = [];
      }
    }

    const mismatches: Array<{ qid: string; expected: string; got: string }> = [];
    let match = 0;
    for (const s of sheet) {
      const q = pack.questions.find((x) => x.id === s.qid);
      const given = answers.find((a) => a.qid === s.qid)?.optionId ?? null;
      if (given === q?.correct) match++;
      else
        mismatches.push({
          qid: s.qid,
          expected: q?.correct ?? "?",
          got: given ?? "—",
        });
    }

    return NextResponse.json({
      ok: true,
      data: {
        solved: mismatches.length === 0,
        match,
        total: sheet.length,
        mismatches,
      },
    });
  } catch {
    return NextResponse.json({
      ok: true,
      data: { solved: false, reason: "AI_UNAVAILABLE", match: 0, total: 0, mismatches: [] },
    });
  }
}
