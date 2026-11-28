// ============================================================
// scripts/translate-packs-en.ts — WAICY 2026
// Machine-translates every bilingual (kk/ru) field of every pack
// into English via the server-side z-ai SDK and writes
// src/data/packs/en.json  ( { "<packId>#<path>": "en text" } ).
//
// Resumable: existing entries in en.json are kept and skipped.
// Deterministic order, batched LLM calls, JSON-validated replies.
//
// HONESTY LABEL: the output is machine translation, committed as
// data; the app labels EN content as machine-translated (Ethics
// tab + passport note). Run: bun run scripts/translate-packs-en.ts
// ============================================================

import ZAI from "z-ai-web-dev-sdk";
import { writeFileSync, readFileSync, existsSync } from "fs";
import { ALL_RAW_PACKS } from "../src/data/packs/index";
import type { Pack } from "../src/lib/oqylab/schema";

const OUT = "src/data/packs/en.json";
const BATCH = 20;

type Item = { key: string; kk: string; ru: string };

/** Walk a pack and collect every {kk, ru} object with its path. */
function collect(pack: Pack): Item[] {
  const out: Item[] = [];
  const visit = (node: unknown, path: string) => {
    if (Array.isArray(node)) {
      node.forEach((v, i) => visit(v, `${path}.${i}`));
      return;
    }
    if (node && typeof node === "object") {
      const o = node as Record<string, unknown>;
      if (typeof o.kk === "string" && typeof o.ru === "string") {
        out.push({ key: `${pack.id}#${path}`, kk: o.kk, ru: o.ru });
        // keep walking: some Bi objects nest no further, but be safe
      }
      for (const [k, v] of Object.entries(o)) {
        if (k === "kk" || k === "ru") continue;
        visit(v, `${path}.${k}`);
      }
    }
  };
  visit(pack, "");
  return out;
}

function loadExisting(): Record<string, string> {
  if (existsSync(OUT)) {
    try {
      return JSON.parse(readFileSync(OUT, "utf-8"));
    } catch {
      return {};
    }
  }
  return {};
}

/** Ask the LLM to translate a batch; returns key->en. */
async function translateBatch(zai: Awaited<ReturnType<typeof ZAI.create>>, items: Item[]): Promise<Record<string, string>> {
  const lines = items
    .map((it, i) => `${i + 1}. RU: ${it.ru.replace(/\n/g, " ")}\n   KK: ${it.kk.replace(/\n/g, " ")}`)
    .join("\n\n");
  const sys =
    "You are a professional translator for a Kazakhstani school reading-comprehension app (grades 7-9). " +
    "Translate each numbered item into natural, concise ENGLISH for teenage students. " +
    "Rules: keep every number, date, unit, name and currency exactly (tenge stays tenge); " +
    "keep the same register; do not add, drop or explain anything; a hint must NEVER become more revealing than the source; " +
    "if the source is a question, keep it a question; keep placeholder tokens like {n} intact. " +
    "Reply with ONLY a JSON array like [\"english 1\", \"english 2\", ...] with exactly " +
    items.length + " strings in order. No markdown, no commentary.";
  let lastErr = "";
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const completion = await zai.chat.completions.create({
        messages: [
          { role: "assistant", content: sys },
          { role: "user", content: lines },
        ],
        thinking: { type: "disabled" },
      });
      let text = completion.choices[0]?.message?.content ?? "";
      text = text.trim();
      const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (fence) text = fence[1].trim();
      const start = text.indexOf("[");
      const end = text.lastIndexOf("]");
      if (start >= 0 && end > start) text = text.slice(start, end + 1);
      const arr = JSON.parse(text) as unknown[];
      if (!Array.isArray(arr) || arr.length !== items.length) {
        throw new Error(`length mismatch: got ${Array.isArray(arr) ? arr.length : "non-array"}, want ${items.length}`);
      }
      const res: Record<string, string> = {};
      items.forEach((it, i) => {
        const en = typeof arr[i] === "string" ? (arr[i] as string).trim() : "";
        if (!en) throw new Error(`empty translation at #${i + 1}`);
        res[it.key] = en;
      });
      return res;
    } catch (e) {
      lastErr = e instanceof Error ? e.message : String(e);
      const rateLimited = lastErr.includes("429") || lastErr.toLowerCase().includes("too many");
      const waitMs = rateLimited ? 25_000 * attempt : 1200 * attempt;
      console.log(`  [retry ${attempt}${rateLocked(rateLimited)}] ${lastErr.slice(0, 110)} — waiting ${Math.round(waitMs / 1000)}s`);
      await new Promise((r) => setTimeout(r, waitMs));
    }
  }
  throw new Error(`batch failed after retries: ${lastErr}`);
}

function rateLocked(rl: boolean): string {
  return rl ? " rate-limited" : "";
}

async function main() {
  const packs = ALL_RAW_PACKS as Pack[];
  const all: Item[] = [];
  for (const p of packs) all.push(...collect(p));
  console.log(`packs: ${packs.length}, bilingual fields: ${all.length}`);

  const existing = loadExisting();
  const todo = all.filter((it) => !(it.key in existing) || !existing[it.key]);
  console.log(`already translated: ${all.length - todo.length}, to do: ${todo.length}`);
  if (todo.length === 0) {
    console.log("en.json is complete. Nothing to do.");
    return;
  }

  const zai = await ZAI.create();
  let done = 0;
  /** translate with bisection: a failing batch is split until single items */
  const translateRobust = async (items: Item[]): Promise<number> => {
    if (items.length === 0) return 0;
    try {
      const res = await translateBatch(zai, items);
      Object.assign(existing, res);
      writeFileSync(OUT, JSON.stringify(existing, null, 1) + "\n", "utf-8");
      return items.length;
    } catch (e) {
      if (items.length === 1) {
        console.log(`  [skip] could not translate "${items[0].key}" after retries: ${e instanceof Error ? e.message.slice(0, 90) : ""}`);
        // record a marker so we don't retry forever; empty string = retry next run
        return 0;
      }
      const mid = Math.ceil(items.length / 2);
      console.log(`  [bisect] batch of ${items.length} failed -> ${mid} + ${items.length - mid}`);
      const a = await translateRobust(items.slice(0, mid));
      const b = await translateRobust(items.slice(mid));
      return a + b;
    }
  };
  for (let i = 0; i < todo.length; i += BATCH) {
    const batch = todo.slice(i, i + BATCH);
    const n = await translateRobust(batch);
    done += n;
    console.log(`  batch ${Math.floor(i / BATCH) + 1}: +${n} (total ${done}/${todo.length}) — saved`);
  }
  console.log(`DONE: ${done} new translations -> ${OUT} (total entries ${Object.keys(existing).length})`);
}

main().catch((e) => {
  console.error("FATAL:", e);
  process.exit(1);
});
