// TÜSIN — seed content bank.
// ORIGINAL texts in PISA-*style*, written during Órleu Hack 2026.
// Every kk pack is marked needs_native_review: only a human may approve (Iron Law 5).

import type { Pack } from "../types";
import { PACKS_RU } from "./packs-ru";
import { PACKS_KK } from "./packs-kk";

export const SEED_PACKS: Pack[] = [...PACKS_RU, ...PACKS_KK];

export function packsForLang(lang: "kk" | "ru"): Pack[] {
  return SEED_PACKS.filter((p) => p.lang === lang && p.meta.seed);
}

export function packById(id: string, extra: Pack[] = []): Pack | undefined {
  return [...SEED_PACKS, ...extra].find((p) => p.id === id);
}

export function packsByPlot(plotId: string, extra: Pack[] = []): Pack[] {
  return [...SEED_PACKS, ...extra].filter((p) => p.plotId === plotId);
}
