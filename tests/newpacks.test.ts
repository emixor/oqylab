// ============================================================
// New-packs coverage (v2.1) — the 8 mandatory Órleu-Hack plots
// exist, pass the zod gate, cover all three skills, carry the
// honest native-pending passport, and the math-in-text pair has
// numeric tasks with the mandated answers.
// ============================================================

import { describe, expect, test } from "bun:test";
import { PACKS, REGULAR_PACKS } from "../src/data/packs";
import { packWithRefs } from "../src/lib/oqylab/schema";

const NEW_IDS = [
  "stove-co",
  "water-shutdown",
  "heating-bill",
  "akimat-fair",
  "esil-river",
  "phone-ban-letter",
  "shop-change",
  "coal-week",
] as const;

function pack(id: string) {
  const p = PACKS.find((x) => x.id === id);
  if (!p) throw new Error(`pack ${id} missing`);
  return p;
}

describe("v2.1 new packs — mandatory plots", () => {
  test("all 8 new pack ids are in the validated bank", () => {
    for (const id of NEW_IDS) {
      expect(PACKS.some((p) => p.id === id)).toBe(true);
    }
    expect(REGULAR_PACKS.length).toBe(20);
  });

  test("each new pack re-passes the zod referential gate", () => {
    for (const id of NEW_IDS) {
      const raw = pack(id) as unknown;
      const res = packWithRefs.safeParse(raw);
      expect(res.success).toBe(true);
    }
  });

  test("each new pack covers all three skills", () => {
    for (const id of NEW_IDS) {
      const skills = new Set(pack(id).questions.map((q) => q.skill));
      expect(skills.has("locate"), `${id} locate`).toBe(true);
      expect(skills.has("interpret"), `${id} interpret`).toBe(true);
      expect(skills.has("evaluate"), `${id} evaluate`).toBe(true);
    }
  });

  test("passports honestly await native Kazakh review", () => {
    for (const id of NEW_IDS) {
      expect(pack(id).passport?.proofread).toBe("native-pending");
    }
  });

  test("math-in-text pair carries the mandated numeric answers", () => {
    const shop = pack("shop-change");
    const nums = shop.questions
      .filter((q) => q.numeric)
      .map((q) => q.numeric!.value);
    expect(nums).toContain(288); // discounted milk
    expect(nums).toContain(982); // change from 2000

    const coal = pack("coal-week");
    const coalNums = coal.questions
      .filter((q) => q.numeric)
      .map((q) => q.numeric!.value);
    expect(coalNums).toContain(84); // weekly kg
    expect(coalNums).toContain(7140); // weekly cost

    const heat = pack("heating-bill");
    const heatNums = heat.questions
      .filter((q) => q.numeric)
      .map((q) => q.numeric!.value);
    expect(heatNums).toContain(12644); // 58 m2 × 218

    const phone = pack("phone-ban-letter");
    const phoneNums = phone.questions
      .filter((q) => q.numeric)
      .map((q) => q.numeric!.value);
    expect(phoneNums).toContain(64875); // 86500 − 21625
  });

  test("stove-co is the emotional core: CO facts present in both languages", () => {
    const p = pack("stove-co");
    const kk = p.blocks
      .flatMap((b) => (b.type === "prose" ? b.sentences.map((s) => s.text.kk) : []))
      .join(" ");
    const ru = p.blocks
      .flatMap((b) => (b.type === "prose" ? b.sentences.map((s) => s.text.ru) : []))
      .join(" ");
    expect(kk).toContain("150");
    expect(ru).toContain("150");
    expect(kk.length).toBeGreaterThan(120);
  });

  test("rural flags: village packs rural, Astana-city packs not", () => {
    expect(pack("stove-co").rural).toBe(false);
    expect(pack("water-shutdown").rural).toBe(false);
    expect(pack("esil-river").rural).toBe(false);
    expect(pack("phone-ban-letter").rural).toBe(false);
    expect(pack("heating-bill").rural).toBe(true);
    expect(pack("akimat-fair").rural).toBe(true);
    expect(pack("shop-change").rural).toBe(true);
    expect(pack("coal-week").rural).toBe(true);
  });

  test("every distractor across new packs carries a named trap", () => {
    for (const id of NEW_IDS) {
      for (const q of pack(id).questions) {
        for (const o of q.options ?? []) {
          if (o.id !== q.correct) {
            expect(o.trap, `${id}/${q.id}/${o.id} trap`).toBeTruthy();
            expect(o.why?.kk, `${id}/${q.id}/${o.id} why.kk`).toBeTruthy();
            expect(o.why?.ru, `${id}/${q.id}/${o.id} why.ru`).toBeTruthy();
          }
        }
      }
    }
  });
});
