"use client";

// ============================================================
// OqyLab shell — one route, eight surfaces (Órleu Hack 2026 C3).
// Sticky footer, honest offline pill, kk/ru toggle, theme cycle,
// mobile bottom nav with primary tabs + «Ещё», desktop tab bar.
// ============================================================

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { useOqyLab } from "@/lib/oqylab/store";
import { t } from "@/lib/oqylab/i18n";
import { generateIdentity } from "@/lib/oqylab/identity";
import type { Lang } from "@/lib/oqylab/schema";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Award,
  BookOpen,
  BookMarked,
  Brain,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  Home,
  Layers,
  MapPin,
  Monitor,
  Moon,
  MoreHorizontal,
  Presentation,
  Plane,
  PlaneLanding,
  ScrollText,
  Sparkles,
  Sun,
  UserRound,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import sizeData from "@/data/size.json";
import { APP_VERSION } from "@/lib/oqylab/version";
import { useOfflineReady, useOnline } from "./shared/useOfflineReady";
import { AirplaneToggle, ProfileSlots } from "./shared/ShellExtras";
import { ReadingTab } from "./reading/ReadingTab";
import { TeacherTab } from "./teacher/TeacherTab";
import { PitchTab } from "./pitch/PitchTab";
import { ClubsTab } from "./clubs/ClubsTab";
import { QuizzesTab } from "./quizzes/QuizzesTab";
import { TutorTab } from "./tutor/TutorTab";
import { NameLabTab } from "./namelab/NameLabTab";
import { InstallTab } from "./install/InstallTab";
import { HallTab } from "./hall/HallTab";
import { FamilyTab } from "./family/FamilyTab";
import { GamesTab } from "./games/GamesTab";
import { DistrictTab } from "./district/DistrictTab";
import { JuryTab } from "./jury/JuryTab";

export type TabId =
  | "reading"
  | "clubs"
  | "quizzes"
  | "tutor"
  | "teacher"
  | "namelab"
  | "install"
  | "pitch"
  | "hall"
  | "family"
  | "games"
  | "district"
  | "jury";

const TABS: Array<{ id: TabId; icon: React.ComponentType<{ className?: string }>; primary?: boolean }> = [
  { id: "reading", icon: BookOpen, primary: true },
  { id: "clubs", icon: Users },
  { id: "quizzes", icon: Layers, primary: true },
  { id: "tutor", icon: Brain, primary: true },
  { id: "teacher", icon: GraduationCap, primary: true },
  { id: "hall", icon: Monitor },
  { id: "games", icon: Sparkles },
  { id: "family", icon: HeartHandshake },
  { id: "district", icon: MapPin },
  { id: "namelab", icon: BookMarked },
  { id: "install", icon: HelpCircle },
  { id: "pitch", icon: Presentation, primary: true },
  { id: "jury", icon: Award },
];

function tabLabel(id: TabId, lang: Lang): string {
  return t(lang).tabs[id];
}

// ---------- onboarding ----------

function Onboarding({ open }: { open: boolean }) {
  const setProfile = useOqyLab((s) => s.setProfile);
  const [lang, setLang] = useState<Lang>("kk");
  const [name, setName] = useState("");
  const [grade, setGrade] = useState(7);
  // identity preview — generated once per dialog mount, kept on submit
  const identity = useMemo(() => generateIdentity(), []);
  const d = t(lang);
  return (
    <Dialog open={open}>
      <DialogContent className="max-w-md" onEscapeKeyDown={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <ScrollText className="h-6 w-6 text-primary" aria-hidden />
            {d.onboarding.title}
          </DialogTitle>
          <DialogDescription className="text-left">{d.onboarding.intro}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label htmlFor="ob-name" className="text-sm font-medium">
              {d.onboarding.name}
            </label>
            <input
              id="ob-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={d.onboarding.namePh}
              className="mt-1 w-full rounded-md border-2 border-ink bg-card px-3 py-2.5 text-base min-h-11"
              maxLength={24}
            />
          </div>
          <div>
            <span className="text-sm font-medium">{d.onboarding.grade}</span>
            <div className="mt-1 flex gap-2" role="radiogroup" aria-label={d.onboarding.grade}>
              {[7, 8, 9].map((g) => (
                <button
                  key={g}
                  role="radio"
                  aria-checked={grade === g}
                  onClick={() => setGrade(g)}
                  className={`btn-hard rounded-lg px-5 py-2.5 min-h-11 font-semibold ${
                    grade === g ? "bg-primary text-primary-foreground" : "bg-card"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="text-sm font-medium">{d.onboarding.langQ}</span>
            <div className="mt-1 flex gap-2" role="radiogroup" aria-label={d.onboarding.langQ}>
              {(["kk", "ru"] as Lang[]).map((l) => (
                <button
                  key={l}
                  role="radio"
                  aria-checked={lang === l}
                  onClick={() => setLang(l)}
                  className={`btn-hard rounded-lg px-5 py-2.5 min-h-11 font-semibold ${
                    lang === l ? "bg-primary text-primary-foreground" : "bg-card"
                  }`}
                >
                  {l === "kk" ? "Қазақша" : "Русский"}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{d.onboarding.identityNote}</p>
          <div className="rounded-lg border-2 border-dashed border-secondary bg-secondary/10 px-3 py-2.5 text-center">
            <p className="text-xs font-semibold text-ink-soft">{d.onboarding.yourCode}</p>
            <p className="font-code text-lg font-bold tracking-wide select-all">{identity}</p>
          </div>
        </div>
        <DialogFooter>
          <Button
            className="btn-hard w-full font-bold text-base"
            onClick={() => setProfile({ name, grade, lang, identity })}
          >
            {d.onboarding.start}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- theme cycle ----------

function ThemeCycle() {
  const { theme, setTheme } = useTheme();
  // mounted without setState-in-effect (SSR-safe hydration)
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const next = () => {
    if (theme === "system") setTheme("light");
    else if (theme === "light") setTheme("dark");
    else setTheme("system");
  };
  const label = !mounted ? "" : theme === "system" ? t("kk").themeAuto : theme === "light" ? t("kk").themeLight : t("kk").themeDark;
  return (
    <button
      onClick={next}
      className="inline-flex items-center justify-center h-11 w-11 rounded-lg border-2 border-ink bg-card btn-hard"
      aria-label={label || "theme"}
      title={label}
    >
      {!mounted ? (
        <Sun className="h-5 w-5" aria-hidden />
      ) : theme === "system" ? (
        <Monitor className="h-5 w-5" aria-hidden />
      ) : theme === "light" ? (
        <Sun className="h-5 w-5" aria-hidden />
      ) : (
        <Moon className="h-5 w-5" aria-hidden />
      )}
    </button>
  );
}

// ---------- profile menu (W9: shared-phone safety) ----------

function ProfileMenu({ lang, onSwitch }: { lang: Lang; onSwitch: () => void }) {
  const profile = useOqyLab((s) => s.profile);
  const d = t(lang);
  const [confirm, setConfirm] = useState(false);
  if (!profile) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="inline-flex items-center justify-center h-11 px-2.5 rounded-lg border-2 border-ink bg-card btn-hard text-sm font-semibold max-w-[160px]"
            aria-label={d.profile.student}
          >
            <UserRound className="h-4 w-4 mr-1.5 shrink-0" aria-hidden />
            <span className="truncate">{profile.name}</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel>
            <span className="block text-xs font-normal text-muted-foreground">
              {d.onboarding.yourCode}
            </span>
            <span className="font-code text-sm font-bold select-all">{profile.identity}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setConfirm(true)} className="text-coral focus:text-coral min-h-11">
            <UserRound className="h-4 w-4 mr-2" aria-hidden />
            {d.profile.changeStudent}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{d.profile.changeTitle}</DialogTitle>
            <DialogDescription>{d.profile.changeBody}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2">
            <Button
              variant="outline"
              className="btn-hard bg-card flex-1 min-h-11"
              onClick={() => setConfirm(false)}
            >
              {d.profile.changeNo}
            </Button>
            <Button
              className="btn-hard bg-coral text-white flex-1 min-h-11 font-bold"
              onClick={() => {
                setConfirm(false);
                onSwitch();
              }}
            >
              {d.profile.changeYes}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------- shell ----------

export function OqyLabApp() {
  const profile = useOqyLab((s) => s.profile);
  const setLang = useOqyLab((s) => s.setLang);
  const resetProfile = useOqyLab((s) => s.resetProfile);
  const [tab, setTab] = useState<TabId>("reading");
  const online = useOnline();
  const offlineState = useOfflineReady();

  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);

  // SW registration (harmless if missing; hardened in Task 9)
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const body = useMemo(() => {
    switch (tab) {
      case "reading":
        return <ReadingTab />;
      case "clubs":
        return <ClubsTab />;
      case "quizzes":
        return <QuizzesTab />;
      case "tutor":
        return <TutorTab />;
      case "teacher":
        return <TeacherTab />;
      case "namelab":
        return <NameLabTab />;
      case "install":
        return <InstallTab />;
      case "pitch":
        return <PitchTab />;
      case "hall":
        return <HallTab />;
      case "family":
        return <FamilyTab />;
      case "games":
        return <GamesTab />;
      case "district":
        return <DistrictTab />;
      case "jury":
        return <JuryTab />;
    }
  }, [tab]);

  if (!profile) {
    return (
      <div className="min-h-screen flex flex-col">
        <Onboarding open />
        <footer className="mt-auto py-4 text-center text-xs text-muted-foreground no-print">
          {d.footer.case}
        </footer>
      </div>
    );
  }

  const offlinePill =
    !online ? (
      <Badge variant="outline" className="gap-1.5 border-coral text-coral pill-live" aria-live="polite">
        <WifiOff className="h-3.5 w-3.5" aria-hidden /> {d.offline}
      </Badge>
    ) : offlineState === "ready" ? (
      <Badge variant="outline" className="gap-1.5 border-success text-success pill-live" aria-live="polite">
        <Plane className="h-3.5 w-3.5" aria-hidden /> {d.offlineReady}
      </Badge>
    ) : (
      <Badge variant="outline" className="gap-1.5 text-muted-foreground pill-live" aria-live="polite">
        <PlaneLanding className="h-3.5 w-3.5" aria-hidden /> {d.offlineNotReady}
      </Badge>
    );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Onboarding open={false} />

      {/* header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b-2 border-ink no-print">
        <div className="mx-auto max-w-5xl px-3 md:px-6">
          <div className="flex items-center gap-2 py-2.5">
            <button
              onClick={() => setTab("reading")}
              className="flex items-center gap-2 min-h-11"
              aria-label={d.appName}
            >
              <img src="/icon.svg" alt="" className="h-9 w-9" />
              <span className="font-bold text-lg leading-none hidden sm:block">
                {d.appName}
              </span>
            </button>
            <span className="hand-note text-base hidden lg:inline ml-2">{d.tagline}</span>
            {/* v2.1 — the product manifesto (kk/ru), visible on every screen */}
            <span
              className="hidden md:block ml-1 text-[11px] font-semibold text-ink-faint max-w-[220px] leading-tight"
              lang="kk"
            >
              {d.manifesto.kk}
            </span>
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2 max-w-full">
              {/* prominent Pitch button — visible on every screen (sm+; mobile has the bottom nav) */}
              <button
                onClick={() => setTab("pitch")}
                className={`inline-flex items-center gap-1.5 h-11 px-3.5 rounded-lg border-2 border-ink btn-hard font-bold text-sm whitespace-nowrap ${
                  tab === "pitch"
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground"
                }`}
                aria-label={d.tabs.pitch}
                aria-current={tab === "pitch" ? "page" : undefined}
              >
                <Presentation className="h-4 w-4" aria-hidden />
                {d.tabs.pitch}
              </button>
              {offlinePill}
              <AirplaneToggle lang={lang} />
              <ProfileSlots lang={lang} />
              <ProfileMenu lang={lang} onSwitch={resetProfile} />
              <button
                onClick={() => setLang(lang === "kk" ? "ru" : "kk")}
                className="h-11 px-3 rounded-lg border-2 border-ink bg-card btn-hard font-semibold text-sm"
                aria-label={d.langToggle}
              >
                {lang === "kk" ? "RU" : "KK"}
              </button>
              <ThemeCycle />
            </div>
          </div>

          {/* desktop tab bar */}
          <nav className="hidden md:flex gap-1 pb-2 overflow-x-auto oqy-scroll" aria-label="tabs">
            {TABS.map(({ id, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                aria-current={tab === id ? "page" : undefined}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors min-h-11 ${
                  tab === id
                    ? "bg-secondary text-secondary-foreground"
                    : "hover:bg-accent text-ink-soft"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {tabLabel(id, lang)}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* body — bottom padding on mobile for the fixed nav */}
      <main className="flex-1 mx-auto w-full max-w-5xl px-3 md:px-6 pt-4 pb-28 md:pb-8">
        {body}
      </main>

      {/* footer — sticky to bottom, honest numbers */}
      <footer className="mt-auto border-t-2 border-ink bg-card no-print">
        <div className="mx-auto max-w-5xl px-3 md:px-6 py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="font-semibold text-ink-soft">{d.footer.honesty}</span>
          <span className="ml-auto flex items-center gap-3">
            <span className="font-code">
              {d.footer.version} {APP_VERSION}
            </span>
            {sizeData.gzipKb != null && (
              <span className="font-code">
                {sizeData.gzipKb} KB gzip · {d.footer.measured}
              </span>
            )}
            <span className="hidden sm:inline">{d.footer.case}</span>
          </span>
        </div>
      </footer>

      {/* mobile bottom nav */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-card border-t-2 border-ink pb-[env(safe-area-inset-bottom)] no-print"
        aria-label="tabs"
      >
        <div className="flex items-stretch">
          {TABS.filter((x) => x.primary).map(({ id, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-current={tab === id ? "page" : undefined}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2 min-h-[56px] justify-center ${
                tab === id ? "text-primary" : "text-ink-soft"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden />
              <span className="text-[10px] font-semibold leading-tight text-center px-0.5">
                {tabLabel(id, lang)}
              </span>
            </button>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={`flex-1 flex flex-col items-center gap-0.5 py-2 min-h-[56px] justify-center ${
                  TABS.some((x) => x.id === tab && !x.primary)
                    ? "text-primary"
                    : "text-ink-soft"
                }`}
                aria-label={d.more}
              >
                <MoreHorizontal className="h-5 w-5" aria-hidden />
                <span className="text-[10px] font-semibold">{d.more}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>{d.more}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {TABS.filter((x) => !x.primary).map(({ id, icon: Icon }) => (
                <DropdownMenuItem key={id} onClick={() => setTab(id)}>
                  <Icon className="h-4 w-4 mr-2" aria-hidden /> {tabLabel(id, lang)}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </nav>
    </div>
  );
}
