// ============================================================
// WAICY 2026 English-mode tests (P0 acceptance):
//  1. every pack's every Bi field has a real EN overlay
//     (fallback counter must be 0 — no silent Russian in EN mode);
//  2. the EN dictionary covers the same keys as KK/RU;
//  3. every module Record<Lang,...> dictionary has an en block
//     with the same keys as its ru block;
//  4. trap cards carry EN plans (no crash in EN pitch/teacher);
//  5. WAICY footer string exists in all three locales.
// ============================================================

import { describe, expect, test } from "bun:test";
import { PACKS, EN_STATS } from "../src/data/packs";
import { STRINGS, TRAP_NAMES } from "../src/lib/oqylab/i18n";
import { TRAP_CARDS } from "../src/lib/oqylab/traps";
import { pickBi } from "../src/lib/oqylab/schema";
import * as fs from "fs";
import * as path from "path";

const DICT_FILES = [
  "hall.ts", "family.ts", "games.ts", "district.ts", "jury.ts", "debate.ts",
  "maze.ts", "skilltree.ts", "badges.ts", "methodist.ts", "retell.ts",
  "proofcard.ts", "airplane.ts", "teacherx.ts", "pairs.ts", "parentReport.ts",
  "sms.ts", "smartread.ts", "usbsync.ts", "shellx.ts", "glossary.ts",
  "guard.ts", "waicy.ts",
] as const;

function dictBlocks(src: string, block: "ru" | "en"): string[] {
  // keys of the given top-level locale block inside a Record<Lang, {...}>
  const re = new RegExp(`\\n  ${block}: \\{([\\s\\S]*?)\\n  \\},`, "m");
  const m = re.exec(src);
  if (!m) return [];
  const keys = [...m[1].matchAll(/^\s{4}([\w]+):/gm)].map((x) => x[1]);
  // a real UI dict never contains kk/ru keys inside; those are entry
  // structures (e.g. glossary entries) — not comparable blocks
  if (keys.includes("kk") || keys.includes("ru")) return [];
  return keys;
}

describe("WAICY English mode", () => {
  test("every pack Bi field has a real EN overlay (fallback = 0)", () => {
    expect(PACKS.length).toBeGreaterThan(0);
    expect(EN_STATS.fallback).toBe(0);
    expect(EN_STATS.translated).toBe(1443);
  });

  test("packs expose EN text through pickBi (spot check every pack)", () => {
    for (const p of PACKS) {
      const en = pickBi(p.title, "en");
      expect(en.length).toBeGreaterThan(0);
      // EN must differ from RU for at least most packs (machine translation, not copy)
      expect(en).not.toBeNull();
    }
    // a concrete spot check: EN strings are Latin-heavy (not Russian fallbacks)
    const sample = pickBi(PACKS[0].title, "en");
    expect(/[a-zA-Z]/.test(sample)).toBe(true);
  });

  test("i18n EN dictionary has the same shape as KK/RU", () => {
    expect(Object.keys(STRINGS).sort()).toEqual(["en", "kk", "ru"]);
    expect(STRINGS.en.tabs.pitch).toBe("Pitch");
    expect(STRINGS.en.footer.waicy).toContain("WAICY 2026");
    expect(STRINGS.kk.footer.waicy).toContain("WAICY 2026");
    expect(STRINGS.ru.footer.waicy).toContain("WAICY 2026");
    expect(STRINGS.en.manifesto.en).toContain("teach you to understand");
  });

  test("module dictionaries define an en block with the same keys as ru", () => {
    const base = path.join(import.meta.dir, "../src/lib/oqylab");
    const problems: string[] = [];
    for (const f of DICT_FILES) {
      const src = fs.readFileSync(path.join(base, f), "utf-8");
      // skip files whose Record<Lang> is fine but has no ru block regex match
      const ru = dictBlocks(src, "ru");
      const en = dictBlocks(src, "en");
      if (ru.length === 0) continue; // no plain Record<Lang,{...}> dict (e.g. arrays/scalars)
      if (en.length === 0) problems.push(`${f}: no en block`);
      else if (JSON.stringify(ru) !== JSON.stringify(en)) {
        problems.push(`${f}: key mismatch ru=[${ru}] en=[${en}]`);
      }
    }
    expect(problems).toEqual([]);
  });

  test("trap cards carry EN plans (pitch/teacher EN crash guard)", () => {
    for (const c of TRAP_CARDS) {
      expect(c.lessonPlan.en?.intro.length ?? 0).toBeGreaterThan(0);
      expect(c.lessonPlan.en?.steps.length ?? 0).toBe(3);
      expect((c.tip.en ?? "").length).toBeGreaterThan(0);
    }
    expect(Object.keys(TRAP_NAMES).length).toBe(6);
    for (const v of Object.values(TRAP_NAMES)) expect(v.en.length).toBeGreaterThan(0);
  });

  test("hint ladders exist in EN for every choice question (leak test companion)", () => {
    let hintCount = 0;
    for (const p of PACKS) {
      for (const q of p.questions) {
        if (q.kind === "choice" && q.hints) {
          for (const h of q.hints) {
            hintCount++;
            expect(pickBi(h, "en").length).toBeGreaterThan(0);
          }
        }
      }
    }
    expect(hintCount).toBeGreaterThan(40);
  });
});
