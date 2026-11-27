"use client";
// TÜSIN — global client state. Offline-first: everything lives in localStorage.
// No real names ever leave the device (Iron Law 4).

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Attempt, ClassInfo, ContentLang, Lang, Pack, StudentProfile, View,
} from "./types";
import { SEED_PACKS } from "./content/bank";
import { uid } from "./engine";

interface TusinState {
  lang: Lang;
  view: View;
  airplane: boolean;
  bytesUsed: number;
  // student
  profiles: StudentProfile[];
  activeProfileId: string | null;
  homeProgress: Record<string, Attempt[]>; // profileId -> attempts
  // teacher
  classes: ClassInfo[];
  activeClassId: string | null;
  attempts: Attempt[]; // paper/projector/demo results per class (attempt.classId via ClassInfo? keep flat + pseudo)
  classAttempts: Record<string, Attempt[]>; // classId -> attempts
  // studio
  drafts: Pack[]; // methodist queue (ai_draft or rule draft, not yet accepted)
  customPacks: Pack[]; // accepted teacher packs
  // ui
  disclosureOpen: boolean;
  actions: {
    setLang: (l: Lang) => void;
    setView: (v: View) => void;
    toggleAirplane: () => void;
    addBytes: (n: number) => void;
    createProfile: (pseudo: string, lang: ContentLang) => string;
    setActiveProfile: (id: string | null) => void;
    pushHomeAttempt: (profileId: string, a: Attempt) => void;
    createClass: (name: string, lang: ContentLang, region: string, pseudonyms: string[], isDemo?: boolean) => string;
    setActiveClass: (id: string | null) => void;
    pushClassAttempt: (classId: string, a: Attempt) => void;
    replaceClassAttempts: (classId: string, attempts: Attempt[]) => void;
    resetClassData: (classId: string) => void;
    addDraft: (p: Pack) => void;
    removeDraft: (id: string) => void;
    acceptDraft: (id: string) => void;
    setDisclosureOpen: (v: boolean) => void;
    hardReset: () => void;
  };
}

const initial = {
  lang: "ru" as Lang,
  view: "landing" as View,
  airplane: false,
  bytesUsed: 0,
  profiles: [] as StudentProfile[],
  activeProfileId: null as string | null,
  homeProgress: {} as Record<string, Attempt[]>,
  classes: [] as ClassInfo[],
  activeClassId: null as string | null,
  attempts: [] as Attempt[],
  classAttempts: {} as Record<string, Attempt[]>,
  drafts: [] as Pack[],
  customPacks: [] as Pack[],
  disclosureOpen: false,
};

export const useTusin = create<TusinState>()(
  persist(
    (set, get) => ({
      ...initial,
      actions: {
        setLang: (l) => set({ lang: l }),
        setView: (v) => set({ view: v }),
        toggleAirplane: () => set({ airplane: !get().airplane }),
        addBytes: (n) => set({ bytesUsed: get().bytesUsed + n }),
        createProfile: (pseudo, lang) => {
          const id = uid("prof");
          const profile: StudentProfile = {
            id, pseudo, lang,
            ratings: { find: 50, infer: 50, evaluate: 50, math: 50 },
            trapCounters: {}, streak: 0, badges: [], createdAt: Date.now(),
          };
          set({ profiles: [...get().profiles, profile], activeProfileId: id });
          return id;
        },
        setActiveProfile: (id) => set({ activeProfileId: id }),
        pushHomeAttempt: (profileId, a) => {
          const cur = get().homeProgress[profileId] ?? [];
          set({ homeProgress: { ...get().homeProgress, [profileId]: [...cur, a] } });
        },
        createClass: (name, lang, region, pseudonyms, isDemo) => {
          const id = uid("cls");
          const cls: ClassInfo = { id, name, lang, region, pseudonyms, isDemo, createdAt: Date.now() };
          set({ classes: [...get().classes, cls], activeClassId: id });
          return id;
        },
        setActiveClass: (id) => set({ activeClassId: id }),
        pushClassAttempt: (classId, a) => {
          const cur = get().classAttempts[classId] ?? [];
          set({ classAttempts: { ...get().classAttempts, [classId]: [...cur, a] } });
        },
        replaceClassAttempts: (classId, attempts) => {
          set({ classAttempts: { ...get().classAttempts, [classId]: attempts } });
        },
        resetClassData: (classId) => {
          set({ classAttempts: { ...get().classAttempts, [classId]: [] } });
        },
        addDraft: (p) => set({ drafts: [...get().drafts.filter((d) => d.id !== p.id), p] }),
        removeDraft: (id) => set({ drafts: get().drafts.filter((d) => d.id !== id) }),
        acceptDraft: (id) => {
          const d = get().drafts.find((p) => p.id === id);
          if (!d) return;
          set({
            drafts: get().drafts.filter((p) => p.id !== id),
            customPacks: [...get().customPacks, d],
          });
        },
        setDisclosureOpen: (v) => set({ disclosureOpen: v }),
        hardReset: () => set({ ...initial, lang: get().lang }),
      },
    }),
    {
      name: "tusin-store-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        lang: s.lang, view: s.view, airplane: s.airplane, bytesUsed: s.bytesUsed,
        profiles: s.profiles, activeProfileId: s.activeProfileId, homeProgress: s.homeProgress,
        classes: s.classes, activeClassId: s.activeClassId, classAttempts: s.classAttempts,
        drafts: s.drafts, customPacks: s.customPacks,
      }),
    }
  )
);

/** All packs available: seed + accepted custom. */
export function allPacks(custom: Pack[]): Pack[] {
  return [...SEED_PACKS, ...custom];
}
