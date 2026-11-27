// ============================================================
// Ladder Leak Test (cross-cutting) — for EVERY pack in the bank:
// no hint rung, debate counter or trap "why" may reveal the answer.
// Iron Law #1 of the product: the AI never reads for the child.
//
// Leak = the words that DISTINCTLY identify the correct option
// (long words absent from every distractor) appear in the suspect
// text, OR the correct option's / the numeric answer's exact
// number appears. Generic shared words («теңге», «шақырым») and
// evidence-unit ids (b2:r4c2) never count as leaks.
// ============================================================

import { describe, expect, test } from "bun:test";
import { PACKS } from "../src/data/packs";
import { startDebate } from "../src/lib/oqylab/debate";
import { smsHint } from "../src/lib/oqylab/sms";
import type { Lang, Question } from "../src/lib/oqylab/schema";

const LANGS: Lang[] = ["kk", "ru"];

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[.,!?;:«»()"—\-…]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function longWords(s: string): string[] {
  return normalize(s).split(" ").filter((w) => w.length >= 5);
}

/** numbers, ignoring evidence-id tokens like b2:r4c2 / r4 / s7 */
function numbersOf(s: string): string[] {
  const cleaned = s.replace(/\b[a-zа-яё]\d[\w:.]*/gi, " ");
  return (cleaned.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) =>
    n.replace(",", ".")
  );
}

interface LeakCheck {
  /** true when the suspect text reveals the correct answer */
  leaks: boolean;
  share: number;
}

function checkLeak(
  correctText: string,
  suspect: string,
  distractorTexts: string[],
  /** words/numbers that appear in the question prompt itself never count
   *  as leaks — the prompt is shown to the student anyway */
  promptText: string,
  /** the pack TEXT is what the student reads — hint rungs legitimately
   *  POINT INTO it («строка «Арал», столбец «Билет»»), so words present
   *  in the text are not secrets. Answer NUMBERS stay protected. */
  packText: string
): LeakCheck {
  const promptWords = new Set(longWords(promptText));
  const textWords = new Set([...longWords(promptText), ...longWords(packText)]);
  const promptNums = new Set(numbersOf(promptText));
  const distractorWords = new Set(distractorTexts.flatMap((t) => longWords(t)));
  const distinctive = longWords(correctText).filter(
    (w) => !distractorWords.has(w) && !textWords.has(w)
  );
  const suspectWords = new Set(longWords(suspect));
  let share = 0;
  if (distinctive.length > 0) {
    const hit = distinctive.filter((w) => suspectWords.has(w)).length;
    share = hit / distinctive.length;
    if (share >= 0.6) return { leaks: true, share };
  }
  // exact numbers of the correct option must not appear
  // (only numbers absent from the prompt are protected — prompt numbers
  //  are already visible to the student)
  const correctNums = new Set(
    [...numbersOf(correctText)].filter((n) => !promptNums.has(n))
  );
  if (correctNums.size > 0) {
    for (const n of numbersOf(suspect)) {
      if (correctNums.has(n)) return { leaks: true, share };
    }
  }
  return { leaks: false, share };
}

function hintsOf(q: Question): string[] {
  const out: string[] = [];
  for (const h of q.hints) out.push(h.kk, h.ru);
  return out;
}

/** every visible word of a pack (both languages, all blocks) */
function packTextOf(pack: { blocks: Array<{ type: string; sentences?: Array<{ text: { kk: string; ru: string } }>; rows?: Array<{ cells: Array<{ text: { kk: string; ru: string } }> }>; items?: Array<{ text: { kk: string; ru: string } }>; bars?: Array<{ label: { kk: string; ru: string } }>; title?: { kk: string; ru: string } }> }): string {
  const parts: string[] = [];
  for (const b of pack.blocks) {
    if (b.title) parts.push(b.title.kk, b.title.ru);
    if (b.type === "prose") for (const s of b.sentences ?? []) parts.push(s.text.kk, s.text.ru);
    if (b.type === "table") for (const r of b.rows ?? []) for (const c of r.cells) parts.push(c.text.kk, c.text.ru);
    if (b.type === "list") for (const i of b.items ?? []) parts.push(i.text.kk, i.text.ru);
    if (b.type === "chart") for (const g of b.bars ?? []) parts.push(g.label.kk, g.label.ru);
  }
  return parts.join(" ");
}

describe("Ladder Leak Test — all packs, both languages", () => {
  test("bank is the full 22-pack set", () => {
    expect(PACKS.length).toBe(22);
  });

  for (const pack of PACKS) {
    const packText = packTextOf(pack);
    test(`${pack.id}: no hint/debate-counter leaks the answer`, () => {
      for (const q of pack.questions) {
        const correctOption = q.options?.find((o) => o.id === q.correct);
        const distractorTexts =
          q.options
            ?.filter((o) => o.id !== q.correct)
            .map((o) => `${o.text.kk} ${o.text.ru}`) ?? [];

        if (correctOption) {
          for (const lang of LANGS) {
            const correctText = correctOption.text[lang];
            // exact substring of the whole option is always a leak
            for (const h of hintsOf(q)) {
              expect(normalize(h).includes(normalize(correctText))).toBe(false);
            }
            // distinctive-word leak in hints
            for (const h of q.hints) {
              const r = checkLeak(correctText, h[lang], distractorTexts, q.prompt[lang], packText);
              expect(
                r.leaks,
                `${pack.id}/${q.id} hint "${h[lang].slice(0, 50)}" leaks correct "${correctText}"`
              ).toBe(false);
            }
            // distractor "why" texts must not quote the correct option
            for (const o of q.options ?? []) {
              if (o.id !== q.correct && o.why) {
                expect(
                  normalize(o.why[lang]).includes(normalize(correctText))
                ).toBe(false);
              }
            }
            // SMS-wrapped hints keep the guarantee end-to-end
            for (const h of q.hints) {
              const sms = smsHint(h[lang], lang);
              expect(normalize(sms).includes(normalize(correctText))).toBe(
                false
              );
            }
          }
        }

        // numeric answers never appear as standalone numbers in hints
        if (q.numeric) {
          for (const h of hintsOf(q)) {
            for (const n of numbersOf(h)) {
              const v = Number(n);
              expect(
                Math.abs(v - q.numeric.value),
                `${pack.id}/${q.id} hint number ${v} == answer ${q.numeric.value}: "${h.slice(0, 60)}"`
              ).toBeGreaterThan(Math.max(q.numeric.tolerance, 0.5));
            }
          }
        }

        // debate counters must not reveal the correct option
        if (q.options && q.correct) {
          const debate = startDebate(pack, q.id);
          if (debate) {
            expect(debate.counters.length).toBeGreaterThan(0);
            for (const lang of LANGS) {
              const correctText = q.options.find(
                (o) => o.id === q.correct
              )!.text[lang];
              for (const c of debate.counters) {
                const r = checkLeak(
                  correctText,
                  c.text[lang],
                  distractorTexts,
                  q.prompt[lang],
                  packText
                );
                expect(
                  r.leaks,
                  `${pack.id}/${q.id} counter "${c.text[lang].slice(0, 50)}" leaks correct "${correctText}"`
                ).toBe(false);
              }
            }
          }
        }
      }
    });
  }
});
