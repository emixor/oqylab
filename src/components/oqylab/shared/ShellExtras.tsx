"use client";

// ============================================================
// ShellExtras (v2.1) — header add-ons:
//   AirplaneToggle — REALLY blocks outgoing fetch and counts the
//     blocked requests/bytes (provable offline resilience);
//   ProfileSlots — family profiles: siblings share one phone,
//     each named slot snapshots/restores the whole core store.
// ============================================================

import { useEffect, useRef, useState } from "react";
import { Plane, Users, Trash2 } from "lucide-react";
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
import { SHELL_STRINGS } from "@/lib/oqylab/shellx";
import { createAirplaneGuard, formatBytes } from "@/lib/oqylab/airplane";
import { useOqyX } from "@/lib/oqylab/xstore";
import type { Lang } from "@/lib/oqylab/schema";

// one guard for the whole app lifetime
let guardSingleton: ReturnType<typeof createAirplaneGuard> | null = null;
function getGuard() {
  if (!guardSingleton) guardSingleton = createAirplaneGuard();
  return guardSingleton;
}

export function AirplaneToggle({ lang }: { lang: Lang }) {
  const s = SHELL_STRINGS[lang];
  const armed = useOqyX((st) => st.airplaneArmed);
  const setAirplane = useOqyX((st) => st.setAirplane);
  const [blocked, setBlocked] = useState(0);
  const [bytes, setBytes] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      const g = getGuard();
      setBlocked(g.getState().blockedCount);
      setBytes(g.getState().blockedBytes);
    }, 500);
    return () => clearInterval(id);
  }, []);

  const toggle = () => {
    const g = getGuard();
    if (armed) {
      g.disarm();
      setAirplane(false);
    } else {
      g.arm();
      setAirplane(true);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      {armed && (
        <Badge
          variant="outline"
          className="hidden sm:inline-flex gap-1 border-coral text-coral font-code"
          aria-live="polite"
        >
          {blocked} {s.blocked} · {formatBytes(bytes)}
        </Badge>
      )}
      <button
        onClick={toggle}
        aria-pressed={armed}
        aria-label={armed ? s.airplaneOn : s.airplaneOff}
        title={armed ? `${s.airplaneOn} — ${s.airplaneHint}` : s.airplaneOff}
        className={`inline-flex items-center justify-center h-11 w-11 rounded-lg border-2 btn-hard ${
          armed ? "bg-coral text-white border-coral" : "border-ink bg-card"
        }`}
      >
        <Plane className="h-5 w-5" aria-hidden />
      </button>
    </div>
  );
}

export function ProfileSlots({ lang }: { lang: Lang }) {
  const s = SHELL_STRINGS[lang];
  const slots = useOqyX((st) => st.familySlots);
  const saveSlot = useOqyX((st) => st.saveFamilySlot);
  const loadSlot = useOqyX((st) => st.loadFamilySlot);
  const deleteSlot = useOqyX((st) => st.deleteFamilySlot);
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [justSaved, setJustSaved] = useState(false);
  const [pendingLoad, setPendingLoad] = useState<string | null>(null);
  const labelRef = useRef<HTMLInputElement | null>(null);

  const doSave = () => {
    const slot = saveSlot(label);
    if (slot) {
      setJustSaved(true);
      setLabel("");
      window.setTimeout(() => setJustSaved(false), 1500);
    }
  };

  const doLoad = (id: string) => {
    if (loadSlot(id)) {
      window.location.reload();
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center h-11 w-11 rounded-lg border-2 border-ink bg-card btn-hard"
        aria-label={s.profiles}
        title={s.profiles}
      >
        <Users className="h-5 w-5" aria-hidden />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{s.profilesTitle}</DialogTitle>
            <DialogDescription>{s.profilesSubtitle}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                ref={labelRef}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={s.slotPh}
                maxLength={24}
                className="flex-1 rounded-md border-2 border-ink bg-card px-3 py-2.5 text-base min-h-11"
                aria-label={s.slotLabel}
              />
              <Button
                className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
                onClick={doSave}
              >
                {justSaved ? s.saved : s.save}
              </Button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto oqy-scroll">
              {slots.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  {s.empty}
                </p>
              )}
              {slots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center gap-2 rounded-lg border-2 border-ink bg-card p-2.5"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{slot.label}</p>
                    <p className="text-xs text-muted-foreground font-code">
                      {new Date(slot.savedAt).toLocaleDateString()} ·{" "}
                      {new Date(slot.savedAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    className="btn-hard bg-card min-h-11"
                    onClick={() => setPendingLoad(slot.id)}
                  >
                    {s.load}
                  </Button>
                  <button
                    onClick={() => deleteSlot(slot.id)}
                    className="inline-flex items-center justify-center h-11 w-11 rounded-lg border-2 border-ink bg-card btn-hard text-coral"
                    aria-label={s.delete}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{s.reloadNote}</p>
          </div>

          <Dialog open={!!pendingLoad} onOpenChange={(o) => !o && setPendingLoad(null)}>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>{s.confirmLoad}</DialogTitle>
              </DialogHeader>
              <DialogFooter className="flex-row gap-2">
                <Button
                  variant="outline"
                  className="btn-hard bg-card flex-1 min-h-11"
                  onClick={() => setPendingLoad(null)}
                >
                  {s.no}
                </Button>
                <Button
                  className="btn-hard bg-primary text-primary-foreground flex-1 min-h-11 font-bold"
                  onClick={() => {
                    if (pendingLoad) doLoad(pendingLoad);
                    setPendingLoad(null);
                  }}
                >
                  {s.yes}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>
    </>
  );
}
