import type { Lang, Skill } from "./schema";
import { crc32 } from "./qr";

// ============================================================
// OqyLab USB sync — the flash-drive courier. For schools with no
// connectivity: the teacher exports progress (and packs) to a
// .oqy.json file on a flash drive, carries it, imports it on the
// other side. The file is one line: OQUSB1|<crc32 hex>|<json>.
// The crc32 is the SAME function the QR transport uses (qr.ts) —
// one checksum implementation for the whole app.
// ============================================================

export interface UsbPayload {
  v: 1;
  kind: "oqylab-usb";
  exportedAt: number;
  tag: string;
  profile: { name: string; grade: number; lang: Lang; identity: string } | null;
  theta: Record<Skill, number>;
  attempts: Array<{
    id: string;
    textId: string;
    questionId: string;
    skill: Skill;
    score: number;
    ts: number;
    outcome?: string;
  }>;
  diagnostics: { before: unknown; after: unknown };
}

const USB_PREFIX = "OQUSB1";
const USB_V = 1;
const USB_KIND = "oqylab-usb";

/** Export → `OQUSB1|<crc32-8hex>|<json>` (one line, file-ready). */
export function exportUsb(
  input: Omit<UsbPayload, "v" | "kind" | "exportedAt">
): string {
  const payload: UsbPayload = {
    ...input,
    v: USB_V,
    kind: USB_KIND,
    exportedAt: Date.now(),
  };
  const json = JSON.stringify(payload);
  const crc = crc32(new TextEncoder().encode(json))
    .toString(16)
    .padStart(8, "0");
  return `${USB_PREFIX}|${crc}|${json}`;
}

export type UsbImportResult =
  | { ok: true; payload: UsbPayload }
  | { ok: false; error: "BAD_FORMAT" | "BAD_CRC" | "BAD_VERSION" };

/**
 * Import a flash-drive line. Order of checks: prefix/shape →
 * BAD_FORMAT, checksum → BAD_CRC, version/kind → BAD_VERSION.
 */
export function importUsb(raw: string): UsbImportResult {
  if (typeof raw !== "string" || !raw.startsWith(`${USB_PREFIX}|`)) {
    return { ok: false, error: "BAD_FORMAT" };
  }
  const rest = raw.slice(`${USB_PREFIX}|`.length);
  const sep = rest.indexOf("|");
  if (sep <= 0) return { ok: false, error: "BAD_FORMAT" };
  const crcHex = rest.slice(0, sep);
  const json = rest.slice(sep + 1);
  if (!/^[0-9a-fA-F]{1,8}$/.test(crcHex)) {
    return { ok: false, error: "BAD_FORMAT" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, error: "BAD_FORMAT" };
  }

  const actual = crc32(new TextEncoder().encode(json))
    .toString(16)
    .padStart(8, "0");
  if (actual !== crcHex.toLowerCase()) {
    return { ok: false, error: "BAD_CRC" };
  }

  const p = parsed as Partial<UsbPayload>;
  if (p.v !== USB_V || p.kind !== USB_KIND) {
    return { ok: false, error: "BAD_VERSION" };
  }
  return { ok: true, payload: p as UsbPayload };
}

/**
 * Merge an imported flash-drive payload into the current device
 * state. Attempts are unioned by id (current first, duplicates
 * dropped and counted as conflicts). θ: the side with MORE
 * attempts wins (the richer history is the better estimate);
 * ties keep the current side.
 */
export function mergeUsb(
  current: { theta: Record<Skill, number>; attempts: Array<{ id: string }> },
  incoming: UsbPayload
): {
  theta: Record<Skill, number>;
  attempts: Array<{ id: string }>;
  conflicts: number;
} {
  const seen = new Set(current.attempts.map((a) => a.id));
  const merged: Array<{ id: string }> = [...current.attempts];
  let conflicts = 0;
  for (const a of incoming.attempts) {
    if (seen.has(a.id)) {
      conflicts++;
      continue;
    }
    seen.add(a.id);
    merged.push(a);
  }
  const theta =
    incoming.attempts.length > current.attempts.length
      ? { ...incoming.theta }
      : { ...current.theta };
  return { theta, attempts: merged, conflicts };
}

// ---------- strings ----------

export const USB_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Флешка-курьер",
    subtitle: "интернетсіз прогресс пен пакеттер",
    export: "Флешкаға экспорттау",
    import: "Флешкадан импорттау",
    copied: "Көшірілді",
    pickFile: "Файлды таңдау",
    badFormat: "Формат бұзылған",
    badCrc: "Бақылау саны сәйкес келмеді",
    badVersion: "Файл нұсқасы басқа",
    merged: "біріктірілді",
    conflicts: "қайшылықтар",
    download: ".oqy.json файлын жүктеп алу",
  },
  ru: {
    title: "Флешка-курьер",
    subtitle: "прогресс и пакеты без интернета",
    export: "Экспорт на флешку",
    import: "Импорт с флешки",
    copied: "Скопировано",
    pickFile: "Выбрать файл",
    badFormat: "Формат повреждён",
    badCrc: "Контрольная сумма не совпала",
    badVersion: "Другая версия файла",
    merged: "объединено",
    conflicts: "конфликты",
    download: "Скачать файл .oqy.json",
  },
  en: {
    title: "Flash-drive courier",
    subtitle: "progress and packs without internet",
    export: "Export to flash drive",
    import: "Import from flash drive",
    copied: "Copied",
    pickFile: "Choose a file",
    badFormat: "Corrupted format",
    badCrc: "Checksum mismatch",
    badVersion: "Different file version",
    merged: "merged",
    conflicts: "conflicts",
    download: "Download the .oqy.json file",
  },
};
