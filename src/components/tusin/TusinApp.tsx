"use client";
// TÜSIN — application shell. One page, six surfaces, three locales.
// Sticky footer, airplane toggle, disclosure always one tap away.

import { useMemo, useState, useSyncExternalStore } from "react";
import { useTusin } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import type { View } from "@/lib/tusin/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Home, BookOpen, Users, FileText, Presentation, Wrench, Trophy, MessageSquare,
  MapPin, Info, Plane, Globe, ChevronDown, ShieldCheck,
} from "lucide-react";
import { Landing } from "./Landing";
import { StudentHome } from "./student/StudentHome";
import { TeacherPulse } from "./teacher/TeacherPulse";
import { PaperMode } from "./paper/PaperMode";
import { Projector } from "./projector/Projector";
import { Studio } from "./studio/Studio";
import { JuryMode } from "./jury/JuryMode";
import { SmsSim } from "./SmsSim";
import { DistrictView } from "./DistrictView";
import { HowItWorks } from "./HowItWorks";
import { DisclosureModal } from "./shared/DisclosureModal";

const NAV: Array<{ view: View; icon: React.ComponentType<{ className?: string }>; key: "navLanding" | "navStudent" | "navTeacher" | "navPaper" | "navProjector" | "navStudio" | "navJury" | "navSms" | "navDistrict" | "navHow" }> = [
  { view: "landing", icon: Home, key: "navLanding" },
  { view: "student", icon: BookOpen, key: "navStudent" },
  { view: "teacher", icon: Users, key: "navTeacher" },
  { view: "paper", icon: FileText, key: "navPaper" },
  { view: "projector", icon: Presentation, key: "navProjector" },
  { view: "studio", icon: Wrench, key: "navStudio" },
  { view: "jury", icon: Trophy, key: "navJury" },
  { view: "sms", icon: MessageSquare, key: "navSms" },
  { view: "district", icon: MapPin, key: "navDistrict" },
  { view: "how", icon: Info, key: "navHow" },
];

export function TusinApp() {
  const lang = useTusin((s) => s.lang);
  const view = useTusin((s) => s.view);
  const airplane = useTusin((s) => s.airplane);
  const bytesUsed = useTusin((s) => s.bytesUsed);
  const setLang = useTusin((s) => s.actions.setLang);
  const setView = useTusin((s) => s.actions.setView);
  const toggleAirplane = useTusin((s) => s.actions.toggleAirplane);
  const d = t(lang);
  const [menuOpen, setMenuOpen] = useState(false);
  // persisted state (lang/view) rehydrates on the client and differs from SSR
  // defaults — render a quiet shell until mounted to avoid hydration mismatch.
  // useSyncExternalStore: server snapshot = false, client = true (no effect).
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const body = useMemo(() => {
    switch (view) {
      case "student": return <StudentHome />;
      case "teacher": return <TeacherPulse />;
      case "paper": return <PaperMode />;
      case "projector": return <Projector />;
      case "studio": return <Studio />;
      case "jury": return <JuryMode />;
      case "sms": return <SmsSim />;
      case "district": return <DistrictView />;
      case "how": return <HowItWorks />;
      default: return <Landing />;
    }
  }, [view]);

  if (!mounted) {
    return <div className="min-h-screen bg-background" aria-hidden />;
  }

  return (
    <div className="min-h-screen flex flex-col paper-texture">
      <a href="#main" className="sr-only">Skip to content</a>
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 no-print">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex h-14 items-center justify-between gap-2">
            <button
              onClick={() => setView("landing")}
              className="flex items-center gap-2.5 shrink-0 group"
              aria-label={d.appName}
            >
              {/* mini logo: paper + 3 rungs */}
              <span className="grid place-items-center w-8 h-8 rounded-md border-2 border-ink bg-card font-display font-bold text-lg leading-none group-hover:border-seal transition-colors" aria-hidden>Т</span>
              <span className="hidden sm:block font-display font-bold text-xl tracking-tight" aria-hidden>Түсін</span>
              <span className="sr-only">{d.appName}</span>
            </button>

            <nav className="hidden lg:flex items-center gap-0.5" aria-label="Main">
              {NAV.map(({ view: v, icon: Icon, key }) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                    view === v ? "bg-accent text-accent-foreground font-semibold" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                  aria-current={view === v ? "page" : undefined}
                >
                  <Icon className="h-4 w-4" />
                  <span>{d[key]}</span>
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-1.5">
              <button
                onClick={toggleAirplane}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  airplane ? "border-seal bg-seal text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"
                }`}
                aria-pressed={airplane}
                title={airplane ? d.airplaneOn : d.airplaneOff}
              >
                <Plane className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{airplane ? `${d.networkBytes}: 0 B` : d.offlineBadge}</span>
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1 px-2" aria-label={d.language}>
                    <Globe className="h-3.5 w-3.5" />
                    <span className="uppercase">{lang}</span>
                    <ChevronDown className="h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setLang("kk")}>Қазақша</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLang("ru")}>Русский</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLang("en")}>English</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                variant="outline"
                size="sm"
                className="lg:hidden px-2"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-label="Menu"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
              </Button>
            </div>
          </div>

          {menuOpen && (
            <nav className="lg:hidden pb-3 grid grid-cols-2 gap-1" aria-label="Mobile">
              {NAV.map(({ view: v, icon: Icon, key }) => (
                <button
                  key={v}
                  onClick={() => { setView(v); setMenuOpen(false); }}
                  className={`flex items-center gap-2 rounded-md px-3 py-2.5 text-sm ${view === v ? "bg-accent text-accent-foreground font-semibold" : "text-muted-foreground hover:bg-muted"}`}
                >
                  <Icon className="h-4 w-4" /> {d[key]}
                </button>
              ))}
            </nav>
          )}
        </div>
      </header>

      <main id="main" className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 md:py-10">
        {body}
      </main>

      <footer className="mt-auto border-t bg-card no-print">
        <div className="mx-auto max-w-6xl px-4 py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <div>
            <p className="font-display font-bold text-sm" lang="kk">{d.footerPrinciple}</p>
            <p className="text-xs text-muted-foreground mt-1">{d.footerNote}</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" aria-hidden /> {bytesUsed === 0 ? "0 B" : `${(bytesUsed / 1024).toFixed(1)} KB`}</span>
            <span aria-hidden>·</span>
            <span lang="kk" className="font-display">Қағаз бен қалам — ең сенімді технология</span>
          </div>
        </div>
      </footer>

      <DisclosureModal />
    </div>
  );
}
