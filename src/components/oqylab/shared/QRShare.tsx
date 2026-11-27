"use client";

// ============================================================
// QRShare (W8) — student-side progress transfer, zero network.
//   OL1. — compact one-shot progress code (always shown)
//   OL2|part/total|…|crc32 — pako-deflated attempts payload when
//     it exceeds 800 bytes; parts auto-cycle every 1.5 s with
//     Screen Wake Lock during display.
//   Short code — 16 chars, Crockford-ish base-30 + Luhn mod-30
//     check symbol, carries initials+tag+θ+traps+diagnosis for
//     manual entry when the teacher has no camera (W8).
// Privacy: the payload carries initials + tag, never the name.
// ============================================================

import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { QrCode, AlarmClock, ClipboardCopy, CheckCircle2 } from "lucide-react";
import type { Strings } from "@/lib/oqylab/i18n";
import {
  dayCode,
  encodeOl1,
  encodeOl2Parts,
  type Ol2Payload,
} from "@/lib/oqylab/qr";
import {
  encodeShortCode,
  fortnightIndex,
  formatShortCodeHuman,
  nameInitials,
} from "@/lib/oqylab/shortcode";
import type { AttemptRec } from "@/lib/oqylab/store";
import type { Lang, Trap } from "@/lib/oqylab/schema";
import { SKILL_KEYS } from "@/lib/oqylab/engine";

interface Props {
  d: Strings;
  lang: Lang;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  tag: string;
  name: string;
  grade: number;
  streak: number;
  traceTotal: number;
  theta: Record<string, number>;
  attempts: AttemptRec[];
}

const TRAP_KEYS: Trap[] = [
  "word_match",
  "near_detail",
  "outside_knowledge",
  "overgeneralize",
  "opposite",
  "misread_table",
];

export function QRShare({
  d,
  lang,
  open,
  onOpenChange,
  tag,
  name,
  grade,
  streak,
  traceTotal,
  theta,
  attempts,
}: Props) {
  const [urls, setUrls] = useState<string[]>([]);
  const [partIdx, setPartIdx] = useState(0);
  const [multi, setMulti] = useState(false);
  const [showShort, setShowShort] = useState(false);
  const [copied, setCopied] = useState(false);
  const wakeRef = useRef<WakeLockSentinel | null>(null);

  const ol1 = useMemo(
    () =>
      encodeOl1({
        tag,
        g: grade,
        th: [
          Math.round((theta.locate ?? 1) * 10) / 10,
          Math.round((theta.interpret ?? 1) * 10) / 10,
          Math.round((theta.evaluate ?? 1) * 10) / 10,
        ],
        u: new Set(attempts.map((a) => a.textId)).size,
        p: traceTotal,
        d: dayCode(Date.now()),
        st: streak,
      }),
    [tag, grade, theta, attempts, traceTotal, streak]
  );

  const ol2Parts = useMemo(() => {
    if (attempts.length === 0) return [];
    const payload: Ol2Payload = {
      v: 2,
      tag,
      ini: nameInitials(name),
      grade,
      lang,
      attempts: attempts.slice(-80).map((a) => ({
        id: a.id,
        textId: a.textId,
        questionId: a.questionId,
        skill: a.skill,
        level: a.level,
        score: a.score,
        hints: a.hints,
        answer: a.answer,
        ts: a.ts,
        outcome: a.outcome,
        evidenceOk: a.evidenceOk,
        reasonOk: a.reasonOk,
        confidence: a.confidence,
        firstTry: a.firstTry,
        withHelp: a.withHelp,
        diagnostic: a.diagnostic,
        trap: a.trap,
      })),
    };
    return encodeOl2Parts(payload);
  }, [attempts, tag, name, grade, lang]);

  // 16-char manual short code (W8): initials + tag + θ + traps + diagnosis
  const shortCode = useMemo(() => {
    const exposure = {} as Record<string, number>;
    for (const s of SKILL_KEYS)
      exposure[s] = Math.min(
        7,
        attempts.filter((a) => a.skill === s).length
      );
    const trapFalls = {} as Record<Trap, number>;
    for (const tk of TRAP_KEYS)
      trapFalls[tk] = Math.min(
        3,
        attempts.filter((a) => a.trap === tk).length
      );
    // 2×2 diagnosis from the first-check-derived outcome (outcomeTheta)
    const diag = (o: string) =>
      Math.min(
        3,
        attempts.filter((a) => a.outcomeTheta === o).length
      );
    return encodeShortCode({
      initials: nameInitials(name),
      tag,
      grade,
      theta: {
        locate: theta.locate ?? 1,
        interpret: theta.interpret ?? 1,
        evaluate: theta.evaluate ?? 1,
      },
      exposure: exposure as never,
      trapFalls,
      diagnosis: {
        understood: diag("full"),
        guessed: diag("partial_guess"),
        found_wrong: diag("evidence_only"),
        not_found: diag("wrong"),
      },
      units: Math.min(63, new Set(attempts.map((a) => a.textId)).size),
      fortnight: fortnightIndex(Date.now()),
    });
  }, [attempts, tag, name, grade, theta]);

  const activeCode = showShort ? ol1 : multi && ol2Parts.length > 0 ? ol2Parts[partIdx] : ol1;

  useEffect(() => {
    if (!open || showShort) return;
    let cancelled = false;
    QRCode.toDataURL(activeCode, {
      errorCorrectionLevel: multi ? "M" : "L",
      margin: 1,
      width: 320,
      color: { dark: "#1d2a29", light: "#fffdf8" },
    }).then((url) => {
      if (!cancelled) setUrls([url]);
    });
    return () => {
      cancelled = true;
    };
  }, [activeCode, open, multi, showShort]);

  const copyShortCode = async () => {
    try {
      await navigator.clipboard.writeText(shortCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked — the code is visible for manual copying
    }
  };

  // auto-cycle multipart + wake lock
  useEffect(() => {
    if (!open || !multi || showShort || ol2Parts.length <= 1) return;
    const iv = setInterval(
      () => setPartIdx((i) => (i + 1) % ol2Parts.length),
      1500
    );
    const req = async () => {
      try {
        if ("wakeLock" in navigator) {
          wakeRef.current = await navigator.wakeLock.request("screen");
        }
      } catch {
        /* wake lock denied — cycling still works */
      }
    };
    req();
    return () => {
      clearInterval(iv);
      wakeRef.current?.release?.().catch(() => {});
      wakeRef.current = null;
    };
  }, [open, multi, showShort, ol2Parts.length]);

  const TabBtn = ({
    active,
    onClick,
    children,
  }: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
  }) => (
    <Button
      size="sm"
      role="tab"
      aria-selected={active}
      className={`btn-hard min-h-11 ${active ? "bg-primary text-primary-foreground" : "bg-card"}`}
      onClick={onClick}
    >
      {children}
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5" aria-hidden /> {d.qr.share}
          </DialogTitle>
          <DialogDescription className="sr-only">{d.qr.share}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex gap-2 flex-wrap" role="tablist">
            <TabBtn
              active={!multi && !showShort}
              onClick={() => {
                setMulti(false);
                setShowShort(false);
                setPartIdx(0);
              }}
            >
              {d.qr.progressQr}
            </TabBtn>
            {ol2Parts.length > 0 && (
              <TabBtn
                active={multi && !showShort}
                onClick={() => {
                  setMulti(true);
                  setShowShort(false);
                  setPartIdx(0);
                }}
              >
                {d.qr.sendQr} ({ol2Parts.length} {d.qr.parts})
              </TabBtn>
            )}
            <TabBtn
              active={showShort}
              onClick={() => {
                setShowShort(true);
                setMulti(false);
              }}
            >
              {d.qr.shortcodeTab}
            </TabBtn>
          </div>

          {showShort ? (
            <div className="space-y-3">
              <div className="rounded-lg border-2 border-ink bg-card p-4 text-center">
                <p className="text-xs font-bold uppercase tracking-wide text-ink-soft mb-1">
                  {d.qr.shortcode} · {nameInitials(name)} · {tag}
                </p>
                <p className="font-code text-xl font-bold break-all tracking-wider select-all">
                  {formatShortCodeHuman(shortCode)}
                </p>
                <p className="text-[11px] text-ink-faint font-code mt-1">16/16</p>
              </div>
              <Button
                className="btn-hard bg-secondary text-secondary-foreground font-bold w-full min-h-11"
                onClick={copyShortCode}
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-1.5" aria-hidden /> {d.qr.shortcodeCopied}
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="h-4 w-4 mr-1.5" aria-hidden /> {d.qr.shortcodeCopy}
                  </>
                )}
              </Button>
              <p className="text-xs text-ink-soft">{d.qr.shortcodeNote}</p>
            </div>
          ) : (
            <>
              <div className="flex justify-center bg-white rounded-lg border-2 border-ink p-3">
                {urls[0] ? (
                  <img src={urls[0]} alt="QR" className="w-64 h-64" />
                ) : (
                  <div className="w-64 h-64 animate-pulse bg-paper-deep" />
                )}
              </div>
              <p className="text-xs text-center text-ink-soft font-code break-all">
                {multi
                  ? `${d.qr.partOf} ${partIdx + 1}/${ol2Parts.length}`
                  : ol1.slice(0, 48) + "…"}
              </p>
              {multi && ol2Parts.length > 1 && (
                <p className="text-xs text-center text-ink-faint flex items-center justify-center gap-1.5">
                  <AlarmClock className="h-3.5 w-3.5" aria-hidden />
                  {d.qr.autoCycle} · {d.qr.wakeLock}
                </p>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
