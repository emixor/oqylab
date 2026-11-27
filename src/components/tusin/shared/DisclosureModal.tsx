"use client";
// Disclosure modal — always one tap away. AI tools, privacy, data receipt.

import { useTusin } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Info, ShieldCheck, Cloud, Cpu, FileText } from "lucide-react";

export function DisclosureModal() {
  const lang = useTusin((s) => s.lang);
  const d = t(lang);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          className="fixed bottom-20 right-4 z-40 grid place-items-center w-11 h-11 rounded-full border-2 border-seal/50 bg-card text-seal shadow-md hover:bg-accent transition-colors no-print"
          aria-label={d.disclosureTitle}
          title={d.disclosureTitle}
        >
          <Info className="h-5 w-5" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{d.disclosureTitle}</DialogTitle>
          <DialogDescription>{d.howHonesty}.</DialogDescription>
        </DialogHeader>
        <div className="text-sm space-y-3">
          <div className="flex gap-2.5">
            <Cpu className="h-4 w-4 text-seal shrink-0 mt-0.5" />
            <p><b>Level 1 — always:</b> {d.level1}</p>
          </div>
          <div className="flex gap-2.5">
            <Cloud className="h-4 w-4 text-seal shrink-0 mt-0.5" />
            <p><b>Level 2 — optional:</b> {d.level2}</p>
          </div>
          <div className="flex gap-2.5">
            <FileText className="h-4 w-4 text-seal shrink-0 mt-0.5" />
            <p><b>OMR:</b> {d.omrBadge}.</p>
          </div>
          <div className="flex gap-2.5">
            <ShieldCheck className="h-4 w-4 text-seal shrink-0 mt-0.5" />
            <p><b>{d.privacyTitle}:</b> {d.privacyBody}</p>
          </div>
          <p className="text-xs text-muted-foreground">
            AI tools: coding agent (code + seed content), optional cloud LLM (Socratic/studio, server-side keys only).
            Kazakh texts: needs native review. Rule 6.3 of the hackathon regulations.
          </p>
          <Button variant="outline" size="sm" className="w-full" onClick={() => useTusin.getState().actions.setView("how")}>
            {d.navHow} →
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
