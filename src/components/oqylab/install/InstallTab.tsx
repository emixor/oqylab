"use client";

// ============================================================
// InstallTab — PWA install guide + HONEST offline status.
// The ready badge is real (SW controller + cache check via
// useOfflineReady); the SW state row reports the actual
// controller; the size number comes from the build measurement
// (src/data/size.json) and shows "—" until measured.
// ============================================================

import { useEffect, useState } from "react";
import { t } from "@/lib/oqylab/i18n";
import type { Lang } from "@/lib/oqylab/schema";
import { useOqyLab } from "@/lib/oqylab/store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import sizeData from "@/data/size.json";
import { useOfflineReady, useOnline } from "../shared/useOfflineReady";
import {
  Monitor,
  PackageCheck,
  Plane,
  RefreshCcw,
  ShieldCheck,
  Smartphone,
  Tablet,
} from "lucide-react";

export function InstallTab() {
  const profile = useOqyLab((s) => s.profile);
  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);
  const online = useOnline();
  const offlineState = useOfflineReady();

  const [swState, setSwState] = useState<"checking" | "active" | "none">("checking");
  useEffect(() => {
    let cancelled = false;
    const check = () => {
      if (cancelled) return;
      if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
        setSwState("none");
        return;
      }
      setSwState(navigator.serviceWorker.controller ? "active" : "none");
    };
    // async callbacks only — no synchronous setState in the effect body
    const t = setTimeout(check, 0);
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.ready.then(check).catch(() => {});
    }
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);

  const ready =
    offlineState === "ready" ? (
      <span className="inline-flex items-center gap-2 rounded-lg bg-success text-primary-foreground border-2 border-ink px-4 py-2.5 font-bold text-lg">
        <ShieldCheck className="h-6 w-6" aria-hidden />
        {d.offlineReady}
      </span>
    ) : (
      <span className="inline-flex items-center gap-2 rounded-lg bg-coral text-destructive-foreground border-2 border-ink px-4 py-2.5 font-bold text-lg">
        <Plane className="h-6 w-6" aria-hidden />
        {offlineState === "unsupported"
          ? lang === "kk"
            ? "Браузер қолдамайды"
            : "Браузер не поддерживает"
          : offlineState === "checking"
            ? d.common.loading
            : d.offlineNotReady}
      </span>
    );

  const steps: Array<{
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    steps: string;
  }> = [
    { icon: Smartphone, title: d.install.android, steps: d.install.androidSteps },
    { icon: Tablet, title: d.install.ios, steps: d.install.iosSteps },
    { icon: Monitor, title: d.install.desktop, steps: d.install.desktopSteps },
  ];

  return (
    <div className="space-y-4 pb-8">
      <div className="pt-2">
        <h2 className="font-bold text-2xl flex items-center gap-2">
          <Smartphone className="h-6 w-6 text-primary" aria-hidden /> {d.install.title}
        </h2>
        <p className="hand-note text-base mt-1">
          {lang === "kk"
            ? "бір рет орнат — желісіз жұмыс істейді"
            : "установи один раз — работает без сети"}
        </p>
      </div>

      {/* install steps */}
      <div className="grid gap-4 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, steps }) => (
          <Card key={title}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Icon className="h-5 w-5 text-teal-ink" aria-hidden /> {title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-read whitespace-pre-wrap">{steps}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* offline readiness — honest badge */}
      <Card className="border-2 border-ink">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Plane className="h-4 w-4" aria-hidden /> {d.install.offlineCheck}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {ready}
            <span className="text-xs text-muted-foreground font-code">
              {online ? d.online : d.offline}
            </span>
          </div>

          {/* airplane checklist */}
          <div className="rounded-lg border-2 border-dashed border-amber-ink/60 bg-marker-soft/40 p-4">
            <p className="font-semibold text-sm flex items-center gap-1.5">
              <Plane className="h-4 w-4 text-amber-ink" aria-hidden /> {d.install.airplane}
            </p>
            <p className="text-sm text-read whitespace-pre-wrap mt-1.5">
              {d.install.airplaneSteps}
            </p>
          </div>

          {/* SW state row — the real controller, no decoration */}
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-semibold">{d.install.swState}:</span>
            <span
              className={`font-code font-bold rounded px-2 py-0.5 border ${
                swState === "active"
                  ? "text-success border-success/60"
                  : "text-coral border-coral/60"
              }`}
            >
              {swState === "checking"
                ? "…"
                : swState === "active"
                  ? lang === "kk"
                    ? "белсенді"
                    : "активен"
                  : lang === "kk"
                    ? "жоқ"
                    : "нет"}
            </span>
            <span className="font-code text-xs text-muted-foreground">
              navigator.serviceWorker.controller{" "}
              {swState === "active" ? "≠ null" : swState === "checking" ? "" : "= null"}
            </span>
            <button
              onClick={() => window.location.reload()}
              className="btn-hard rounded-lg px-4 min-h-11 font-semibold bg-card flex items-center gap-1.5 ml-auto"
            >
              <RefreshCcw className="h-4 w-4" aria-hidden />
              {lang === "kk" ? "Бетті жаңарту" : "Обновить страницу"}
            </button>
          </div>
        </CardContent>
      </Card>

      {/* size budget — measured only */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-success" aria-hidden /> {d.install.sizeBudget}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-baseline gap-2">
          <span className="font-code font-bold text-3xl">
            {sizeData.gzipKb != null ? sizeData.gzipKb : "—"}
            {sizeData.gzipKb != null && (
              <span className="text-base font-normal text-muted-foreground"> KB</span>
            )}
          </span>
          <span className="text-xs text-muted-foreground">{d.install.sizeNote}</span>
        </CardContent>
      </Card>
    </div>
  );
}
