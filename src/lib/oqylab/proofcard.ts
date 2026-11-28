import type { Bi, Lang, Pack, Question } from "./schema";

// ============================================================
// OqyLab proof card — the printable "I proved it myself" card.
// Built ONLY from the evidence units the student actually tapped
// (prose sentences, table rows, list items). No evidence tapped
// → empty card: the UI shows the honest empty state, never a
// fake summary. The footer is the student's own claim, with the
// date, in both languages.
// ============================================================

export interface ProofCardData {
  title: Bi;
  lines: Array<{ sid: string; text: Bi }>;
  tag: string; // the student's identity tag (never the full name)
  date: string; // ISO date (YYYY-MM-DD)
  footer: Bi;
}

/** Shorten a title line to keep the card printable (max 64 chars). */
function short(s: string, max = 64): string {
  return s.length <= max ? s : s.slice(0, max - 1).trimEnd() + "…";
}

function isoDate(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Build the card: title = pack title + question prompt (short);
 * lines = only the tapped evidence units, in reading order;
 * footer = «Мен бұның бәрін өзім дәлелдедім» / «Я доказал это сам»
 * + the ISO date. Unknown ids in evidenceSids are ignored; an
 * empty evidenceSids gives an empty lines array.
 */
export function buildProofCard(
  pack: Pack,
  question: Question,
  evidenceSids: string[],
  studentTag: string
): ProofCardData {
  const tapped = new Set(evidenceSids);
  const lines: Array<{ sid: string; text: Bi }> = [];

  for (const block of pack.blocks) {
    if (block.type === "prose") {
      for (const s of block.sentences) {
        if (tapped.has(s.sid)) lines.push({ sid: s.sid, text: s.text });
      }
    } else if (block.type === "table") {
      for (const r of block.rows) {
        if (tapped.has(r.rid)) {
          lines.push({
            sid: r.rid,
            text: {
              kk: r.cells.map((c) => c.text.kk).join(" | "),
              ru: r.cells.map((c) => c.text.ru).join(" | "),
            },
          });
        }
      }
    } else if (block.type === "list") {
      for (const item of block.items) {
        if (tapped.has(item.iid)) {
          lines.push({ sid: item.iid, text: item.text });
        }
      }
    }
  }

  const date = isoDate();
  return {
    title: {
      kk: short(`${pack.title.kk}: ${question.prompt.kk}`),
      ru: short(`${pack.title.ru}: ${question.prompt.ru}`),
    },
    lines,
    tag: studentTag,
    date,
    footer: {
      kk: `Мен бұның бәрін өзім дәлелдедім · ${date}`,
      ru: `Я доказал это сам · ${date}`,
    },
  };
}

// ---------- strings ----------

export const PROOF_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Дәлел карточкасы",
    subtitle: "карточка — тек сенің дәлелдеріңнен",
    empty: "дәлелдер әзірге жоқ",
    print: "Басып шығару",
    close: "Жабу",
  },
  ru: {
    title: "Карточка доказательств",
    subtitle: "карточка — только из твоих доказательств",
    empty: "доказательств пока нет",
    print: "Распечатать",
    close: "Закрыть",
  },
  en: {
    title: "Proof card",
    subtitle: "the card is built only from your evidence",
    empty: "no evidence yet",
    print: "Print",
    close: "Close",
  },
};
