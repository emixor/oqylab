"use client";
// Student home «Үй»: multi-profile on one device (siblings share a phone in villages),
// pack list, entry diagnostic, skill map. Offline-first: all data is local.

import { useMemo, useState } from "react";
import { useTusin, allPacks } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import { packsForLang } from "@/lib/tusin/content/bank";
import { SKILL_IDS, SKILL_LABELS, type ContentLang } from "@/lib/tusin/types";
import { uid } from "@/lib/tusin/engine";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Plane, Plus, BookOpen, Flame, Award } from "lucide-react";
import { Reader } from "./Reader";

export function StudentHome() {
  const lang = useTusin((s) => s.lang);
  const profiles = useTusin((s) => s.profiles);
  const activeProfileId = useTusin((s) => s.activeProfileId);
  const homeProgress = useTusin((s) => s.homeProgress);
  const customPacks = useTusin((s) => s.customPacks);
  const createProfile = useTusin((s) => s.actions.createProfile);
  const setActiveProfile = useTusin((s) => s.actions.setActiveProfile);
  const d = t(lang);
  const [newPseudo, setNewPseudo] = useState("");
  const [creating, setCreating] = useState(false);
  const [readingPackId, setReadingPackId] = useState<string | null>(null);

  const profile = profiles.find((p) => p.id === activeProfileId) ?? null;
  const packs = useMemo(
    () => [...packsForLang(profile?.lang ?? (lang === "kk" ? "kk" : "ru")), ...customPacks.filter((p) => p.lang === (profile?.lang ?? (lang === "kk" ? "kk" : "ru")))],
    [profile?.lang, lang, customPacks]
  );
  const pack = readingPackId ? allPacks(customPacks).find((p) => p.id === readingPackId) ?? null : null;

  const myAttempts = profile ? homeProgress[profile.id] ?? [] : [];
  const skillPct = (skill: "find" | "infer" | "evaluate" | "math") => Math.round(profile?.ratings[skill] ?? 50);

  if (pack && profile) {
    return <Reader pack={pack} profileId={profile.id} onExit={() => setReadingPackId(null)} />;
  }

  if (!profile) {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <div className="text-center">
          <h1 className="font-display font-bold text-2xl">{d.navStudent} · «Үй»</h1>
          <p className="mt-2 text-sm text-muted-foreground">{d.taglineRu}. <Badge variant="outline" className="ml-1 border-seal/40 text-seal"><Plane className="h-3 w-3" /> {d.offlineBadge}</Badge></p>
        </div>

        {profiles.length > 0 && (
          <div className="space-y-2">
            {profiles.map((p) => (
              <button
                key={p.id}
                onClick={() => setActiveProfile(p.id)}
                className="w-full flex items-center justify-between rounded-xl border bg-card p-4 hover:border-seal/60 transition-colors text-left"
              >
                <div>
                  <p className="font-display font-bold">{p.pseudo}</p>
                  <p className="text-xs text-muted-foreground uppercase">{p.lang === "kk" ? "қазақша" : "русский"}</p>
                </div>
                <BookOpen className="h-5 w-5 text-seal" />
              </button>
            ))}
          </div>
        )}

        <Card>
          <CardContent className="p-5 space-y-3">
            <p className="font-semibold">{d.createClass.replace(d.createClass, lang === "kk" ? "Жаңа оқушы профилі" : lang === "ru" ? "Новый профиль ученика" : "New student profile")}</p>
            <div className="flex gap-2">
              <Input
                value={newPseudo}
                onChange={(e) => setNewPseudo(e.target.value)}
                placeholder={lang === "kk" ? "Есім немесе бүркітші атау" : lang === "ru" ? "Имя или псевдоним" : "Name or pseudonym"}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newPseudo.trim()) {
                    createProfile(newPseudo.trim(), (lang === "kk" ? "kk" : "ru") as ContentLang);
                    setNewPseudo(""); setCreating(false);
                  }
                }}
                aria-label={d.sheetPseudo}
              />
              <Button
                onClick={() => {
                  if (!newPseudo.trim()) return;
                  createProfile(newPseudo.trim(), (lang === "kk" ? "kk" : "ru") as ContentLang);
                  setNewPseudo(""); setCreating(false);
                }}
                className="gap-1 shrink-0"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {lang === "kk" ? "Деректер тек осы құрылғыда сақталады." : lang === "ru" ? "Данные хранятся только на этом устройстве." : "Data stays on this device only."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl">{profile.pseudo} · «Үй»</h1>
          <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
            <Flame className="h-3.5 w-3.5 text-seal" /> {d.streak}: {profile.streak} · {d.selfCorrectedStreak}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setActiveProfile(null)}>
          {lang === "kk" ? "Профильдер" : lang === "ru" ? "Профили" : "Profiles"}
        </Button>
      </div>

      {/* skill map */}
      <Card>
        <CardContent className="p-5">
          <p className="font-display font-bold mb-3">{d.skillMap}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {SKILL_IDS.map((s) => {
              const pct = skillPct(s);
              return (
                <div key={s} className="rounded-lg border bg-background p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{SKILL_LABELS[lang][s]}</p>
                  <p className="font-display font-bold text-2xl mt-1">{pct}</p>
                  <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden" role="img" aria-label={`${SKILL_LABELS[lang][s]}: ${pct}%`}>
                    <div className="h-full rounded-full bg-seal transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          {profile.badges.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.badges.map((b) => (
                <Badge key={b} variant="outline" className="gap-1 border-seal/40 text-seal"><Award className="h-3 w-3" /> {b}</Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* pack list */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-lg">{d.chooseText}</h2>
          <Badge variant="outline" className="border-seal/40 text-seal gap-1"><Plane className="h-3 w-3" /> {d.offlineBadge}</Badge>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {packs.map((p) => {
            const done = myAttempts.filter((a) => a.packId === p.id).length;
            return (
              <button
                key={p.id}
                onClick={() => setReadingPackId(p.id)}
                className="text-left rounded-xl border bg-card p-4 hover:border-seal/60 hover:shadow-sm transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display font-bold leading-snug">{p.title}</p>
                  {p.meta.reviewStatus === "needs_native_review" && (
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground border rounded px-1.5 py-0.5 shrink-0">{d.reviewStatusNeeds}</span>
                  )}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {p.meta.words} {d.words} · {p.meta.readingLevel} {d.level} · {p.tasks.length} {d.sheetTask.toLowerCase()}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {done > 0 && <Badge className="bg-seal text-primary-foreground">✓ {done}</Badge>}
                  {p.tasks.slice(0, 4).map((task) => (
                    <span key={task.id} className="text-[10px] uppercase border rounded px-1.5 py-0.5 text-muted-foreground">{SKILL_LABELS[lang][task.skill]}</span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
