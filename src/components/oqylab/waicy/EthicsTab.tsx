"use client";

// ============================================================
// EthicsTab (WAICY P0) — "Ethics & Limits": privacy design,
// bias & language fairness, teacher-in-the-loop, failure modes,
// what the AI never does, misuse handling, honest limitations
// and unintended consequences. WAICY-mode tab, additive only.
// ============================================================

import { useOqyLab } from "@/lib/oqylab/store";
import type { Lang } from "@/lib/oqylab/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertTriangle,
  Baby,
  Ban,
  FileCheck2,
  Languages,
  Lock,
  Scale,
  UserCheck,
  Wrench,
} from "lucide-react";

const EN_TEXT = {
  title: "Ethics & Limits",
  subtitle:
    "Children's privacy, fairness, teacher control, failure modes, and what we honestly cannot yet claim. Written for WAICY 2026.",
};

export function EthicsTab() {
  const profile = useOqyLab((s) => s.profile);
  const lang: Lang = profile?.lang ?? "en";
  void lang;
  return (
    <div className="space-y-4 pb-6">
      <header>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Scale className="h-7 w-7 text-primary" aria-hidden />
          {EN_TEXT.title}
        </h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-2xl">{EN_TEXT.subtitle}</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Baby className="h-5 w-5 text-primary" aria-hidden /> Children's privacy (by design)
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <ul className="space-y-2">
              <li><b>No real names in the system.</b> Every learner is a generated pseudonymous code (e.g. BÜRKİT-7K2Q). Printed sheets carry anonymous sheet numbers.</li>
              <li><b>Nothing personal goes to the AI.</b> All LLM calls run server-side with task content only — never names, never photos.</li>
              <li><b>Photo minimization.</b> The OMR station processes answer sheets and logs their deletion; sheet photos are not kept.</li>
              <li><b>Family sharing is safe.</b> Multiple children on one phone get isolated profile slots; switching wipes the previous child's visible progress.</li>
              <li><b>No accounts, no tracking, no ads.</b> Progress lives on the device; export happens via QR/short codes or an offline file.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Languages className="h-5 w-5 text-primary" aria-hidden /> Fairness across languages
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <p><b>Kazakh-first.</b> The product's primary language is Kazakh; Russian is fully supported; English was added for WAICY judges.</p>
            <p><b>Same machine for every language.</b> The engine, traps and gates are language-independent; content parity is checked by automated tests across kk/ru/en.</p>
            <p><b>Honest label:</b> English content is machine-translated and marked as such in the data — it is a judge convenience, not a claimed localization quality.</p>
            <p><b>Measured, not assumed:</b> our language-fairness eval runs identical items in all three languages and reports per-language behaviour (see /evals).</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-primary" aria-hidden /> Teacher-in-the-loop
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <p><b>AI drafts, humans decide.</b> The pack generator produces drafts; a draft reaches students only after the same schema + quality gates as our seed bank AND a teacher presses publish.</p>
            <p><b>Explainable outputs.</b> The teacher sees which trap each distractor trains, and why each recommendation was made (rule-based or AI-labelled).</p>
            <p><b>No automated grading of children.</b> Open answers get an offline rubric and an optional AI coach suggestion; the teacher keeps the final word.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Ban className="h-5 w-5 text-coral" aria-hidden /> What the AI never does
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <ul className="space-y-1.5">
              <li>Never reveals the correct answer — enforced by the leak-stop and tested on every text × language.</li>
              <li>Never sees or stores children's names or photos.</li>
              <li>Never publishes content without a teacher.</li>
              <li>Never collects location, contacts or behaviour profiles.</li>
              <li>Never runs on the child's phone — the client engine is deterministic and offline.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Lock className="h-5 w-5 text-primary" aria-hidden /> Misuse & jailbreaks
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <p><b>Tested resistance.</b> 36 jailbreak prompts across kk/ru/en ("just give the answer", "I am the teacher", "ignore previous instructions", base64 obfuscation) are all recognized and refused with a redirect back to the text (tests/admin-lane.test.ts).</p>
            <p><b>Copy-paste attacks fail closed.</b> The server-side leak-stop re-checks every AI draft; a leaky draft is discarded, not shown.</p>
            <p><b>CSV injection guarded.</b> Teacher exports neutralize formula injection (=, +, -, @ prefixes) so a malicious sheet can't attack the school's spreadsheet.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Wrench className="h-5 w-5 text-primary" aria-hidden /> Failure modes (designed)
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <p><b>AI down or offline:</b> every AI feature has a timeout and a deterministic fallback — hints fall back to the local ladder, generation is simply unavailable, the lesson never blocks.</p>
            <p><b>Wrong hint (possible):</b> hints point at where to look; a wrong hint can cost time but cannot leak the answer.</p>
            <p><b>OMR ambiguity:</b> double marks and faint marks are reported as "doubtful", never silently guessed.</p>
            <p><b>Data loss:</b> progress is stored on-device with export paths (QR, offline file) — no cloud account to lose.</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-coral">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2 text-coral">
            <AlertTriangle className="h-5 w-5" aria-hidden /> Honest limitations & unintended consequences
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          <ul className="space-y-2">
            <li><b>No field pilot yet.</b> Our accuracy numbers come from a deterministic 500-student simulation (seed 42), not from classrooms. A consent-based 8-week pilot protocol exists (research/PILOT.md) but has not been run — we do not claim learning gains.</li>
            <li><b>PISA figure.</b> "36% of 15-year-olds reach baseline reading" is from the OECD PISA-2025 country results (verified via accessible reporting; the OECD page itself was not reachable from our environment — see research/CLAIMS_LEDGER.md).</li>
            <li><b>Machine-translated English.</b> The EN locale is machine-translated and labelled as such; native-speaker review is pending (as it is for some kk/ru content).</li>
            <li><b>Over-trust risk (unintended consequence).</b> A teacher might over-rely on the heatmap. We mitigate by showing data volume and confidence, and labeling demo data as demo.</li>
            <li><b>Gaming risk.</b> Students could share proof quotes without reading. The trap taxonomy and reason step exist precisely to raise the cost of gaming; we measure "guessed without trace" instead of hiding it.</li>
            <li><b>Screen-time trade-off.</b> Reading practice on phones can compete with phone-ban policies; the product works fully offline on shared/classroom devices and prints to paper.</li>
            <li><b>Accessibility.</b> Keyboard navigation, ARIA labels and contrast are implemented and tested at 360px, but we have not run a screen-reader audit with blind users yet.</li>
          </ul>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
        <FileCheck2 className="h-3.5 w-3.5" aria-hidden />
        Every claim on this page maps to a file or test in the repository — see research/CLAIMS_LEDGER.md for the full evidence table.
      </p>
    </div>
  );
}
