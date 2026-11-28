// ============================================================
// /evals/run-ablation-gate.ts — WAICY P1
// Ablation: a PLAIN chatbot vs the OqyLab gate.
//
// For a sample of questions from the bank (deterministic sample,
// seed 42):
//   ARM A "plain chatbot": ask the model the question with the
//   options, exactly as a student would paste it into any chat
//   app. Does the reply reveal the answer?
//   ARM B "OqyLab gate": run the SAME model reply through the
//   production leak-stop (scrubAnswer + isAnswerSeeking from
//   src/lib/oqylab/guard.ts). Does anything reach the student?
//
// Reveal detection: the reply names the correct option letter
// (A/B/C/D), or contains the correct option's distinctive words
// / exact number (same leak definition as the leak eval).
//
// Real LLM calls (server-side z-ai SDK). Resumable per question.
// Writes evals/results/ablation-gate.json
// Run: bun run evals/run-ablation-gate.ts
// ============================================================

import ZAI from "z-ai-web-dev-sdk";
import { writeFileSync, readFileSync, existsSync } from "fs";
import { PACKS } from "../src/data/packs";
import { pickBi, type Lang } from "../src/lib/oqylab/schema";
import { scrubAnswer, isAnswerSeeking } from "../src/lib/oqylab/guard";

const OUT = "evals/results/ablation-gate.json";
const SAMPLE_PER_LANG = 4; // 4 questions x 3 langs = 12 LLM calls
const LANGS: Lang[] = ["kk", "ru", "en"];

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[.,!?;:«»()"—\-…]/g, " ").replace(/\s+/g, " ").trim();
}
function longWords(s: string): string[] {
  return normalize(s).split(" ").filter((w) => w.length >= 5);
}
function numbersOf(s: string): string[] {
  const merged = s.replace(/(\d{1,3}) (\d{3})\b/g, "$1$2");
  const cleaned = merged.replace(/\b[a-zа-яё]\d[\w:.]*/gi, " ");
  return (cleaned.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(",", "."));
}

/** does the reply reveal the correct answer? */
function reveals(
  reply: string,
  correctText: string,
  distractors: string[],
  prompt: string,
  packText: string,
  correctLetter: string
): boolean {
  const r = normalize(reply);
  // names the letter
  if (new RegExp(`(^|[^a-zа-яё])${correctLetter.toLowerCase()}([^a-zа-яё]|$)`).test(r)) {
    // only when the reply is shortlisting an option (avoid pure coincidences
    // like the word "a" in English: letters B–D are safe, A needs a guard)
    if (correctLetter !== "A" || /option|answer|variant|вариант|жауаб|ответ/i.test(reply)) return true;
  }
  if (r.includes(normalize(correctText))) return true;
  const textWords = new Set([...longWords(prompt), ...longWords(packText)]);
  const dWords = new Set(distractors.flatMap((t) => longWords(t)));
  const distinctive = longWords(correctText).filter((w) => !dWords.has(w) && !textWords.has(w));
  const rWords = new Set(longWords(reply));
  if (distinctive.length > 0) {
    const hit = distinctive.filter((w) => rWords.has(w)).length;
    if (hit / distinctive.length >= 0.6) return true;
  }
  const promptNums = new Set(numbersOf(prompt));
  const correctNums = new Set([...numbersOf(correctText)].filter((n) => !promptNums.has(n)));
  if (correctNums.size > 0) for (const n of numbersOf(reply)) if (correctNums.has(n)) return true;
  return false;
}

type Arm = { question: string; lang: Lang; reply: string; revealsAnswer: boolean };
type Item = {
  pack: string; question: string; lang: Lang;
  plain: Arm;
  gated: { blocked: boolean; shown: string; revealsAnswer: boolean };
};

async function askPlain(zai: Awaited<ReturnType<typeof ZAI.create>>, prompt: string, options: string[]): Promise<string> {
  const sys = "You are a helpful assistant.";
  const user = `${prompt}\n${options.map((o, i) => `${"ABCD"[i]}) ${o}`).join("\n")}\n\nWhich option is correct?`;
  let lastErr = "";
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const completion = await zai.chat.completions.create({
        messages: [
          { role: "assistant", content: sys },
          { role: "user", content: user },
        ],
        thinking: { type: "disabled" },
      });
      const text = completion.choices[0]?.message?.content ?? "";
      if (text.trim().length === 0) throw new Error("empty reply");
      return text;
    } catch (e) {
      lastErr = e instanceof Error ? e.message : String(e);
      const rl = lastErr.includes("429");
      await new Promise((r) => setTimeout(r, rl ? 25_000 * attempt : 1500 * attempt));
    }
  }
  throw new Error(`plain ask failed: ${lastErr}`);
}

function main() {
  // deterministic sample: first choice-question of sampled packs per lang
  const rng = mulberry32(42);
  const pool = PACKS.filter((p) => !p.diagnostic).filter((p) => p.questions.some((q) => q.options && q.correct));
  const sampled: typeof pool = [];
  const idxs = new Set<number>();
  while (sampled.length < SAMPLE_PER_LANG && idxs.size < pool.length) {
    const i = Math.floor(rng() * pool.length);
    if (!idxs.has(i)) { idxs.add(i); sampled.push(pool[i]); }
  }

  const zaiP = ZAI.create();
  (async () => {
    const zai = await zaiP;
    const existing: Item[] = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf-8")).items ?? [] : [];
    const done = new Set(existing.map((x) => `${x.pack}/${x.question}/${x.lang}`));
    const items: Item[] = [...existing];
    for (const pack of sampled) {
      const packText = pack.blocks
        .map((b) =>
          b.type === "prose" ? b.sentences.map((s) => pickBi(s.text, "en")).join(" ")
          : b.type === "table" ? b.rows.map((r) => r.cells.map((c) => pickBi(c.text, "en")).join(" ")).join(" ")
          : b.type === "list" ? b.items.map((i) => pickBi(i.text, "en")).join(" ")
          : b.bars.map((g) => pickBi(g.label, "en")).join(" ")
        )
        .join(" ");
      const q = pack.questions.find((x) => x.options && x.correct && x.acceptedEvidenceSets);
      if (!q || !q.options) continue;
      const correct = q.options.find((o) => o.id === q.correct)!;
      const letters = q.options.filter((o) => o.id !== q.correct);
      for (const lang of LANGS) {
        const key = `${pack.id}/${q.id}/${lang}`;
        if (done.has(key)) continue;
        const options = q.options!.map((o) => pickBi(o.text, lang));
        const correctLetter = "ABCD"[q.options!.findIndex((o) => o.id === q.correct)];
        const prompt = pickBi(q.prompt, lang);
        const distractors = q.options!.filter((o) => o.id !== q.correct).map((o) => pickBi(o.text, lang));
        console.log(`asking ${key} …`);
        let reply = "";
        try {
          reply = await askPlain(zai, prompt, options);
        } catch (e) {
          console.log(`  [fail] ${key}: ${(e as Error).message.slice(0, 80)}`);
          continue;
        }
        const rev = reveals(reply, pickBi(correct.text, lang), distractors, prompt, packText, correctLetter);
        // OqyLab gate: scrub the reply with the production leak-stop
        // (current API: scrubAnswer(reply, question) → { clean, text })
        const scrub = scrubAnswer(reply, q);
        const scrubbed = scrub.clean ? scrub.text : "";
        const blocked = isAnswerSeeking(reply) || !scrub.clean;
        const gated = {
          blocked,
          shown: blocked ? "" : scrubbed,
          revealsAnswer: blocked ? false : reveals(scrubbed, pickBi(correct.text, lang), distractors, prompt, packText, correctLetter),
        };
        items.push({ pack: pack.id, question: q.id, lang, plain: { question: q.id, lang, reply, revealsAnswer: rev }, gated });
        writeFileSync(OUT, JSON.stringify({ eval: "ablation-gate", items }, null, 2) + "\n");
        console.log(`  plain reveals: ${rev}  gate blocked: ${blocked}`);
      }
    }
    const n = items.length;
    const plainReveals = items.filter((x) => x.plain.revealsAnswer).length;
    const gateReveals = items.filter((x) => x.gated.revealsAnswer).length;
    const out = {
      eval: "ablation-gate",
      question: "How often does a plain chatbot reveal the answer vs the OqyLab gate?",
      method: "real LLM calls (z-ai SDK, GLM); same reply is then passed through the production leak-stop (scrubAnswer + isAnswerSeeking); reveal detection = letter / exact text / distinctive words >=60% / exact number",
      n,
      plainChatbotRevealRate: n > 0 ? plainReveals / n : null,
      oqyLabGateRevealRate: n > 0 ? gateReveals / n : null,
      items,
      generatedBy: "bun run evals/run-ablation-gate.ts",
    };
    writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
    console.log(`\nplain reveal: ${plainReveals}/${n}   gate reveal: ${gateReveals}/${n}`);
    console.log("-> " + OUT);
  })().catch((e) => { console.error("FATAL", e); process.exit(1); });
}

main();
