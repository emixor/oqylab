// TÜSIN — sheet layout as DATA: one source of truth reused by the printable sheet,
// the synthetic-scan generator and the OMR grid decoder.
// A4 portrait @ ~150 dpi reference (1240×1754 px). All coords in sheet units (su),
// where 1 su = 1/1000 of page width/height (normalized).

import type { Pack, Task } from "./types";
import { shuffledOrder, hashString } from "./engine";

export const PAGE_W = 1240;
export const PAGE_H = 1754;

/**
 * Corner fiducial squares. X axis: 0..1000 su; Y axis: 0..1414 su
 * (page aspect 1240:1754). All four sit INSIDE the page. BR carries an
 * asymmetric twin block to disambiguate orientation. The QR code lives at
 * su x 560..740, y 56..236 — fully OUTSIDE every corner search window
 * (windows begin at su-x 750), so the fiducials stay the largest solid blobs.
 */
export const FIDUCIALS = {
  TL: { x: 24, y: 24, size: 48 },
  TR: { x: 928, y: 24, size: 48 },
  BL: { x: 24, y: 1342, size: 48 },
  BR: { x: 928, y: 1342, size: 48, twin: true },
} as const;

/** QR placement on the sheet (su) — kept in sync with the DOM sheet and the synthetic scan. */
export const QR_ZONE = { x: 560, y: 56, size: 180 } as const;

export interface BubbleSpec {
  taskIndex: number;      // 0-based display index on the sheet
  optionId: "A" | "B" | "C" | "D";
  x: number; y: number;   // center, su (0..1000 in x, 0..1000*PAGE_H/PAGE_W in y)
  r: number;              // radius, su
}

export interface SheetLayout {
  packId: string;
  pseudo: string;
  seed: string;
  tasks: Task[];              // shuffled order for this sheet (anti-copy)
  bubbles: BubbleSpec[];      // in the SAME shuffled order
  openTaskIndex: number;      // which task is the open-answer one (or -1)
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

/**
 * Build the sheet layout for one student. Task order and MCQ option order are
 * shuffled by a seed derived from the pseudonym QR — neighbours hold different
 * sheets; only the system knows the key.
 */
export function buildSheetLayout(pack: Pack, pseudo: string): SheetLayout {
  const seed = `${pseudo}:${pack.id}`;
  const shuffled = shuffledOrder(pack.tasks, seed);
  const openIdx = shuffled.findIndex((t) => t.kind === "open");
  const bubbles: BubbleSpec[] = [];
  const startY = 460;
  const rowGap = 74;
  shuffled.forEach((task, ti) => {
    if (task.kind === "mcq" && task.options) {
      const opts = shuffledOrder(task.options, `${seed}:${task.id}`);
      // store the display order for the key: map display position -> original option id
      opts.forEach((o, oi) => {
        bubbles.push({
          taskIndex: ti,
          optionId: o.id,
          x: 620 + oi * 92,
          y: startY + ti * rowGap + 12,
          r: 17,
        });
      });
    }
  });
  return { packId: pack.id, pseudo, seed, tasks: shuffled, bubbles, openTaskIndex: openIdx };
}

/** The answer key for a shuffled sheet: display task index -> correct ORIGINAL option letter. */
export function sheetKey(layout: SheetLayout): Map<number, string> {
  const key = new Map<number, string>();
  const seed = layout.seed;
  layout.tasks.forEach((task, ti) => {
    if (task.kind === "mcq" && task.options) {
      const opts = shuffledOrder(task.options, `${seed}:${task.id}`);
      const displayPos = opts.findIndex((o) => o.correct);
      if (displayPos >= 0) key.set(ti, OPTION_LETTERS[displayPos]);
    }
  });
  return key;
}

/** QR payload: pseudonym + class context. NEVER a real name. */
export function qrPayload(pseudo: string, classId: string): string {
  return JSON.stringify({ t: "tusin", p: pseudo, c: classId.slice(0, 8) });
}

/** Layout of the open-answer box (su) for teacher-confirmation cropping. */
export const OPEN_BOX = { x: 90, y: 1000 - 120, w: 820, h: 90 } as const;

/** Title block for the printed sheet. */
export function sheetHeader(pack: Pack, pseudo: string) {
  return {
    title: pack.title,
    pseudo,
    line: "Қағаз бен қалам — ең сенімді технология",
    rules: [
      "Тапсырманың реті араластырылған: көршінің парағы сенікіне ұқсамайды.",
      "Жауапты таңдау алдында дәлел сөйлемін өзің таб.",
      "Ашық жауапта: сөйлем нөмірі + өз сөзіңмен дәлелде.",
    ],
    rulesRu: [
      "Порядок заданий перемешан: лист соседа не похож на твой.",
      "Прежде чем выбрать ответ — найди предложение-доказательство.",
      "В открытом ответе: номер предложения + свои слова.",
    ],
  };
}
