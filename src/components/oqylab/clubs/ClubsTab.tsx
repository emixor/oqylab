"use client";

// ============================================================
// ClubsTab — reading clubs + chat + reading diary + streak.
// FULLY OFFLINE: no server calls at all. Clubs & messages live
// in a local zustand persist store ("oqylab-clubs"); the diary
// and streak are shared with the main oqylab store (readingLog /
// logReading / streakDays), so they follow the profile.
// ============================================================

import { useMemo, useRef, useState } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useOqyLab } from "@/lib/oqylab/store";
import { t } from "@/lib/oqylab/i18n";
import type { Lang } from "@/lib/oqylab/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BookOpen,
  Flame,
  MessageSquare,
  NotebookPen,
  Plus,
  Send,
  Trash2,
  Users,
} from "lucide-react";

// ---------- local clubs store (safe storage, Izden pattern) ----------

function safeStorage(): Storage {
  const mem = new Map<string, string>();
  const memStorage: Storage = {
    get length() {
      return mem.size;
    },
    clear: () => mem.clear(),
    getItem: (k) => mem.get(k) ?? null,
    key: (i) => Array.from(mem.keys())[i] ?? null,
    removeItem: (k) => mem.delete(k),
    setItem: (k, v) => mem.set(k, String(v)),
  };
  try {
    const probe = "__oqylab_clubs_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return memStorage;
  }
}

interface Club {
  id: string;
  name: string;
  book: string;
  createdAt: number;
}

interface ClubMsg {
  id: string;
  clubId: string;
  author: string;
  body: string;
  ts: number;
}

interface ClubsState {
  clubs: Club[];
  messages: ClubMsg[];
  addClub: (name: string, book: string) => Club;
  removeClub: (id: string) => void;
  addMessage: (clubId: string, author: string, body: string) => void;
}

function uid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const useClubsStore = create<ClubsState>()(
  persist(
    (set, get) => ({
      clubs: [],
      messages: [],
      addClub: (name, book) => {
        const club: Club = {
          id: uid(),
          name: name.trim(),
          book: book.trim(),
          createdAt: Date.now(),
        };
        set({ clubs: [...get().clubs, club] });
        return club;
      },
      removeClub: (id) =>
        set({
          clubs: get().clubs.filter((c) => c.id !== id),
          messages: get().messages.filter((m) => m.clubId !== id),
        }),
      addMessage: (clubId, author, body) =>
        set({
          messages: [
            ...get().messages,
            { id: uid(), clubId, author, body: body.trim(), ts: Date.now() },
          ].slice(-500),
        }),
    }),
    {
      name: "oqylab-clubs",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? safeStorage()
          : (undefined as unknown as Storage)
      ),
      partialize: (s) => ({ clubs: s.clubs, messages: s.messages }),
    }
  )
);

// ---------- helpers ----------

function fmtDate(ts: number, lang: Lang): string {
  try {
    return new Date(ts).toLocaleDateString(lang === "kk" ? "kk-KZ" : "ru-RU", {
      day: "numeric",
      month: "short",
    });
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

function fmtTime(ts: number, lang: Lang): string {
  try {
    return new Date(ts).toLocaleTimeString(lang === "kk" ? "kk-KZ" : "ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return new Date(ts).toISOString().slice(11, 16);
  }
}

const inputCls =
  "w-full rounded-md border-2 border-ink bg-card px-3 py-2.5 text-base min-h-11";

// ---------- component ----------

export function ClubsTab() {
  const profile = useOqyLab((s) => s.profile);
  const readingLog = useOqyLab((s) => s.readingLog);
  const logReading = useOqyLab((s) => s.logReading);
  const streakDays = useOqyLab((s) => s.streakDays);

  const clubs = useClubsStore((s) => s.clubs);
  const messages = useClubsStore((s) => s.messages);
  const addClub = useClubsStore((s) => s.addClub);
  const removeClub = useClubsStore((s) => s.removeClub);
  const addMessage = useClubsStore((s) => s.addMessage);

  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);

  const [clubName, setClubName] = useState("");
  const [clubBook, setClubBook] = useState("");
  const [activeClub, setActiveClub] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [diaryTitle, setDiaryTitle] = useState("");
  const [diaryMinutes, setDiaryMinutes] = useState("15");
  const chatBottom = useRef<HTMLDivElement | null>(null);

  const activeMessages = useMemo(
    () => messages.filter((m) => m.clubId === activeClub),
    [messages, activeClub]
  );

  const author = profile?.name?.trim() || (lang === "kk" ? "Оқушы" : "Ученик");
  const club = clubs.find((c) => c.id === activeClub) ?? null;

  const createClub = () => {
    if (!clubName.trim()) return;
    const c = addClub(clubName, clubBook);
    setClubName("");
    setClubBook("");
    setActiveClub(c.id);
  };

  const send = () => {
    if (!draft.trim() || !activeClub) return;
    addMessage(activeClub, author, draft);
    setDraft("");
    requestAnimationFrame(() => {
      chatBottom.current?.scrollIntoView({ behavior: "smooth" });
    });
  };

  const addDiaryEntry = () => {
    const mins = Math.max(1, Math.min(600, parseInt(diaryMinutes, 10) || 0));
    if (!diaryTitle.trim() || mins <= 0) return;
    logReading(diaryTitle.trim(), mins);
    setDiaryTitle("");
    setDiaryMinutes("15");
  };

  return (
    <div className="space-y-4 pb-8">
      {/* header */}
      <div className="pt-2">
        <h2 className="font-bold text-2xl flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" aria-hidden /> {d.clubs.title}
        </h2>
        <p className="hand-note text-base mt-1">{d.clubs.savedLocal}</p>
      </div>

      {/* streak */}
      <Card>
        <CardContent className="flex items-center gap-3 py-4">
          <span
            className={`flex items-center justify-center h-11 w-11 rounded-lg border-2 border-ink ${
              streakDays > 0 ? "bg-marker-soft" : "bg-paper-deep"
            }`}
            aria-hidden
          >
            <Flame className={`h-6 w-6 ${streakDays > 0 ? "text-amber-ink" : "text-ink-faint"}`} />
          </span>
          <div>
            <p className="font-bold text-lg leading-tight">{d.clubs.streak}</p>
            <p className="text-sm text-muted-foreground">
              <span className="font-code font-bold text-ink">{streakDays}</span>{" "}
              {d.clubs.days}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* my clubs */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <BookOpen className="h-4 w-4" aria-hidden /> {d.clubs.myClubs}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {clubs.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {lang === "kk"
                ? "Әзірге клуб жоқ — төменде өз клубыңды құр."
                : "Клубов пока нет — создай свой ниже."}
            </p>
          )}
          {clubs.map((c) => (
            <div
              key={c.id}
              className={`rounded-lg border-2 p-3 flex items-center gap-3 ${
                activeClub === c.id ? "border-ink bg-accent" : "border-border bg-card"
              }`}
            >
              <button
                onClick={() => setActiveClub(c.id === activeClub ? null : c.id)}
                className="flex-1 min-h-11 text-left"
                aria-expanded={activeClub === c.id}
              >
                <span className="font-bold block">{c.name}</span>
                {c.book && (
                  <span className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden /> {c.book}
                  </span>
                )}
              </button>
              <button
                onClick={() => {
                  if (activeClub === c.id) setActiveClub(null);
                  removeClub(c.id);
                }}
                className="h-11 w-11 rounded-lg border-2 border-ink bg-card btn-hard flex items-center justify-center"
                aria-label={d.common.delete}
                title={d.common.delete}
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* create club */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Plus className="h-4 w-4" aria-hidden /> {d.clubs.createClub}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="club-name" className="text-sm font-medium">
                {d.clubs.clubName}
              </label>
              <input
                id="club-name"
                value={clubName}
                onChange={(e) => setClubName(e.target.value)}
                maxLength={60}
                className={`mt-1 ${inputCls}`}
                placeholder={d.clubs.clubName}
              />
            </div>
            <div>
              <label htmlFor="club-book" className="text-sm font-medium">
                {d.clubs.clubBook}
              </label>
              <input
                id="club-book"
                value={clubBook}
                onChange={(e) => setClubBook(e.target.value)}
                maxLength={80}
                className={`mt-1 ${inputCls}`}
                placeholder={
                  lang === "kk" ? "мысалы: Абай жолы" : "например: Путь Абая"
                }
              />
            </div>
          </div>
          <button
            onClick={createClub}
            disabled={!clubName.trim()}
            className="btn-hard rounded-lg px-5 py-2.5 min-h-11 font-semibold bg-primary text-primary-foreground"
          >
            {d.clubs.createClub}
          </button>
        </CardContent>
      </Card>

      {/* club chat */}
      {club && (
        <Card className="border-2 border-ink">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="h-4 w-4" aria-hidden />
              {club.name}
              {club.book && (
                <span className="text-sm font-normal text-muted-foreground">
                  · {club.book}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div
              className="max-h-96 overflow-y-auto oqy-scroll space-y-2 pr-1"
              aria-label={d.clubs.messages}
            >
              {activeMessages.length === 0 && (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  {lang === "kk"
                    ? "Пікірлер әзірге жоқ — бірінші болып жаз!"
                    : "Обсуждения пока нет — напиши первым!"}
                </p>
              )}
              {activeMessages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[85%] rounded-lg px-3 py-2 ${
                    m.author === author
                      ? "ml-auto bg-marker-soft border-2 border-ink"
                      : "bg-paper-deep"
                  }`}
                >
                  <p className="text-xs font-bold text-ink-soft">
                    {m.author}
                    <span className="font-code font-normal text-ink-faint ml-2">
                      {fmtTime(m.ts, lang)}
                    </span>
                  </p>
                  <p className="text-sm text-read mt-0.5 whitespace-pre-wrap break-words">
                    {m.body}
                  </p>
                </div>
              ))}
              <div ref={chatBottom} />
            </div>
            <div className="flex gap-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                maxLength={500}
                className={inputCls}
                placeholder={d.clubs.write}
                aria-label={d.clubs.write}
              />
              <button
                onClick={send}
                disabled={!draft.trim()}
                className="btn-hard rounded-lg px-4 min-h-11 font-semibold bg-secondary text-secondary-foreground flex items-center gap-1.5 shrink-0"
              >
                <Send className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">{d.clubs.send}</span>
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* reading diary */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <NotebookPen className="h-4 w-4" aria-hidden /> {d.clubs.diary}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
            <div>
              <label htmlFor="diary-title" className="text-sm font-medium">
                {d.clubs.diaryTitle}
              </label>
              <input
                id="diary-title"
                value={diaryTitle}
                onChange={(e) => setDiaryTitle(e.target.value)}
                maxLength={120}
                className={`mt-1 ${inputCls}`}
                placeholder={
                  lang === "kk"
                    ? "мысалы: Мұхтар Әуезов, «Көксерек»"
                    : "например: Мухтар Ауэзов, «Коксерек»"
                }
              />
            </div>
            <div>
              <label htmlFor="diary-min" className="text-sm font-medium">
                {d.clubs.minutes}
              </label>
              <input
                id="diary-min"
                type="number"
                inputMode="numeric"
                min={1}
                max={600}
                value={diaryMinutes}
                onChange={(e) => setDiaryMinutes(e.target.value)}
                className={`mt-1 ${inputCls} sm:w-28`}
              />
            </div>
            <button
              onClick={addDiaryEntry}
              disabled={!diaryTitle.trim()}
              className="btn-hard rounded-lg px-5 py-2.5 min-h-11 font-semibold bg-primary text-primary-foreground"
            >
              {d.clubs.diaryAdd}
            </button>
          </div>

          {readingLog.length > 0 && (
            <div className="max-h-96 overflow-y-auto oqy-scroll space-y-2 pr-1">
              {readingLog.slice(0, 50).map((r, i) => (
                <div
                  key={`${r.ts}-${i}`}
                  className="rounded-lg border-2 border-border bg-paper-deep p-3 flex items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{r.title}</p>
                    <p className="text-xs text-muted-foreground font-code">
                      {fmtDate(r.ts, lang)} · {r.minutes} {d.clubs.minutes}
                    </p>
                  </div>
                  <span className="font-code text-sm font-bold text-teal-ink shrink-0">
                    {r.minutes}′
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
