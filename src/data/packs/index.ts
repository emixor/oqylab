// ============================================================
// OqyLab seed bank v2 — 12 texts + 2 diagnostic forms.
// Every pack passes the SAME zod schema (packWithRefs) used by the
// server; broken packs are skipped loudly, never silently shipped.
// The offline shell embeds this bank — no network needed to train.
// ============================================================

import { packWithRefs, type Pack } from "@/lib/oqylab/schema";
import { aralSea } from "./aral-sea";
import { busTimetable } from "./bus-timetable";
import { goldenMan } from "./golden-man";
import { baikonur } from "./baikonur";
import { saiga } from "./saiga";
import { electricityBill } from "./electricity-bill";
import { clinicSchedule } from "./clinic-schedule";
import { canteenMenu } from "./canteen-menu";
import { schoolLibrary } from "./school-library";
import { charyn } from "./charyn";
import { aportApples } from "./aport-apples";
import { winterRoads } from "./winter-roads";
import { diagnosticBefore } from "./diagnostic-before";
import { diagnosticAfter } from "./diagnostic-after";
// v2.1 additions — mandatory Órleu-Hack plots (stove/CO safety, water
// shutdown, heating bill, akimat fair, Esil essay, phone-ban letter)
// + math-in-text pair (shop change, weekly coal).
import { stoveCo } from "./stove-co";
import { waterShutdown } from "./water-shutdown";
import { heatingBill } from "./heating-bill";
import { akimatFair } from "./akimat-fair";
import { esilRiver } from "./esil-river";
import { phoneBanLetter } from "./phone-ban-letter";
import { shopChange } from "./shop-change";
import { coalWeek } from "./coal-week";

const RAW_PACKS: unknown[] = [
  aralSea,
  busTimetable,
  goldenMan,
  baikonur,
  saiga,
  electricityBill,
  clinicSchedule,
  canteenMenu,
  schoolLibrary,
  charyn,
  aportApples,
  winterRoads,
  diagnosticBefore,
  diagnosticAfter,
  stoveCo,
  waterShutdown,
  heatingBill,
  akimatFair,
  esilRiver,
  phoneBanLetter,
  shopChange,
  coalWeek,
];

/** Raw candidates before validation — scripts/validate-packs.ts re-runs
 *  the zod gate loudly so a broken pack FAILS the check instead of
 *  silently shrinking the bank. */
export const ALL_RAW_PACKS: unknown[] = RAW_PACKS;
export const EXPECTED_PACK_COUNT = RAW_PACKS.length;

function validate(raw: unknown): { pack: Pack | null; error?: string } {
  const res = packWithRefs.safeParse(raw);
  if (res.success) return { pack: res.data as Pack };
  return {
    pack: null,
    error: res.error.issues.map((i) => i.message).join(" | "),
  };
}

// ============================================================
// WAICY 2026: English overlays. src/data/packs/en.json maps
// "<packId>#<path.to.field>" -> English string for every Bi
// field (machine-translated by scripts/translate-packs-en.ts,
// committed as data). Any field without an overlay falls back
// to the Russian text so a pack can never lose content; the
// coverage counters below keep that honest.
// ============================================================
import enOverlays from "./en.json";

export const EN_STATS = { translated: 0, fallback: 0 };

function applyEnglish(pack: Pack): Pack {
  const prefix = `${pack.id}#`;
  const overlay = (path: string): string | undefined => {
    const hit = (enOverlays as Record<string, string>)[prefix + path];
    return typeof hit === "string" && hit.length > 0 ? hit : undefined;
  };
  const visit = (node: unknown, path: string): unknown => {
    if (Array.isArray(node)) return node.map((v, i) => visit(v, `${path}.${i}`));
    if (node && typeof node === "object") {
      const o = node as Record<string, unknown>;
      // the node ITSELF is a Bi object (e.g. a hint rung that is a direct
      // array element): keys in en.json address it by its own path
      if (typeof o.kk === "string" && typeof o.ru === "string") {
        const hit = overlay(path);
        if (hit) {
          EN_STATS.translated++;
          return { ...o, en: hit };
        }
        EN_STATS.fallback++;
        return { ...o, en: o.ru as string };
      }
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(o)) {
        if (
          typeof v === "object" && v !== null &&
          typeof (v as Record<string, unknown>).kk === "string" &&
          typeof (v as Record<string, unknown>).ru === "string"
        ) {
          const bi = v as Record<string, unknown>;
          const hit = overlay(`${path}.${k}`);
          if (hit) {
            EN_STATS.translated++;
            out[k] = { ...bi, en: hit };
          } else {
            // honest fallback: EN shows the Russian source rather than nothing
            EN_STATS.fallback++;
            out[k] = { ...bi, en: bi.ru as string };
          }
          continue;
        }
        out[k] = visit(v, `${path}.${k}`);
      }
      return out;
    }
    return node;
  };
  return visit(pack, "") as Pack;
}

export const PACKS: Pack[] = RAW_PACKS.map(validate)
  .map((r) => {
    if (!r.pack && r.error && typeof console !== "undefined") {
      console.error("[oqylab] pack rejected:", r.error);
    }
    return r.pack;
  })
  .filter((p): p is Pack => p !== null)
  .map(applyEnglish);

export function packById(id: string): Pack | undefined {
  return PACKS.find((p) => p.id === id);
}

export const REGULAR_PACKS = PACKS.filter((p) => !p.diagnostic);
export const DIAGNOSTIC_BEFORE = PACKS.find((p) => p.diagnostic === "before");
export const DIAGNOSTIC_AFTER = PACKS.find((p) => p.diagnostic === "after");

// Weakest-skill text recommendation (v1) with transparency data (W2).
export function recommendPack(
  weakestSkill: string,
  doneUnits: Set<string>
): { pack: Pack; why: { skill: string; n: number; skipped: number } } | null {
  const candidates = REGULAR_PACKS.filter(
    (p) => !doneUnits.has(p.id) && p.questions.some((q) => q.skill === weakestSkill)
  );
  if (candidates.length === 0) return null;
  const pack = candidates[0];
  const n = pack.questions.filter((q) => q.skill === weakestSkill).length;
  const skipped = REGULAR_PACKS.filter(
    (p) => !doneUnits.has(p.id) && p.questions.some((q) => q.skill === weakestSkill)
  ).length;
  return { pack, why: { skill: weakestSkill, n, skipped } };
}
