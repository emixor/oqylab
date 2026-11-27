"use client";

// ============================================================
// QRShare (W8) — student-side progress transfer, zero network.
//   OL1. — compact one-shot progress code (always shown)
//   OL2|part/total|…|crc32 — pako-deflated attempts payload when
//     it exceeds 800 bytes; parts auto-cycle every 1.5 s with
//     Screen Wake Lock during display.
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
import { QrCode, AlarmClock } from "lucide-react";
import type { Strings } from "@/lib/oqylab/i18n";
import {
  dayCode,
  encodeOl1,
  encodeOl2Parts,
  type Ol2Payload,
} from "@/lib/oqylab/qr";
import type { AttemptRec } from "@/lib/oqylab/store";
import type { Lang } from "@/lib/oqylab/schema";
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
      name,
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

  const activeCode = multi && ol2Parts.length > 0 ? ol2Parts[partIdx] : ol1;

  useEffect(() => {
    if (!open) return;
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
  }, [activeCode, open, multi]);

  // auto-cycle multipart + wake lock
  useEffect(() => {
    if (!open || !multi || ol2Parts.length <= 1) return;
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
  }, [open, multi, ol2Parts.length]);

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
          {ol2Parts.length > 0 && (
            <div className="flex gap-2" role="tablist">
              <Button
                size="sm"
                role="tab"
                aria-selected={!multi}
                className={`btn-hard min-h-11 ${!multi ? "bg-primary text-primary-foreground" : "bg-card"}`}
                onClick={() => {
                  setMulti(false);
                  setPartIdx(0);
                }}
              >
                {d.qr.progressQr}
              </Button>
              <Button
                size="sm"
                role="tab"
                aria-selected={multi}
                className={`btn-hard min-h-11 ${multi ? "bg-primary text-primary-foreground" : "bg-card"}`}
                onClick={() => {
                  setMulti(true);
                  setPartIdx(0);
                }}
              >
                {d.qr.sendQr} ({ol2Parts.length} {d.qr.parts})
              </Button>
            </div>
          )}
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
        </div>
      </DialogContent>
    </Dialog>
  );
}
