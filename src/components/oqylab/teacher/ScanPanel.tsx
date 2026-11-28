"use client";

// ============================================================
// ScanPanel (W5/W8) — three zero-network intake channels:
//   1. camera QR via BarcodeDetector, polling @300ms
//   2. photo-file QR via vendored jsQR (no CDN)
//   3. manual short-code entry (16 chars, Luhn mod-30 check —
//      single typos rejected, all-zero rejected)
// Assembles OL2| parts (multipart) as they arrive; each part is
// independently decodable for actionable errors.
// ============================================================

import React, { useEffect, useRef, useState } from "react";
import { t } from "@/lib/oqylab/i18n";
import { tri, type Lang } from "@/lib/oqylab/schema";
import {
  assembleOl2,
  parseOl2Part,
  decodeOl1,
  type Ol2PartInfo,
} from "@/lib/oqylab/qr";
import { decodeShortCode, formatShortCodeHuman } from "@/lib/oqylab/shortcode";
import type { AttemptLite } from "@/lib/oqylab/engine";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Camera, CheckCircle2, ClipboardType, Upload } from "lucide-react";
import jsQR from "jsqr";

export interface ScannedLearner {
  identity: string;
  name: string;
  grade: number;
  attempts: AttemptLite[];
  tag?: string;
  theta?: Record<string, number>;
}

export function ScanPanel({
  lang,
  onScanned,
}: {
  lang: Lang;
  onScanned: React.Dispatch<React.SetStateAction<ScannedLearner[]>>;
}) {
  const d = t(lang);
  const [scanning, setScanning] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [parts, setParts] = useState<Ol2PartInfo[]>([]);
  const [manualCode, setManualCode] = useState("");
  const [manualName, setManualName] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const stopCamera = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  };

  useEffect(() => () => stopCamera(), []);

  const addLearner = (l: ScannedLearner) => {
    onScanned((prev) => {
      const without = prev.filter((x) => x.identity !== l.identity);
      return [...without, l];
    });
  };

  // ---------- OL2 assembly ----------

  const tryAssemble = (current: Ol2PartInfo[]) => {
    if (current.length === 0) return;
    const res = assembleOl2(current);
    if (res.ok && res.payload) {
      const p = res.payload;
      setStatus(
        `${d.qr.received}: ${p.ini ? `${p.ini} · ` : ""}${p.tag} · ${p.attempts.length} ${d.teacher.answers.toLowerCase()}`
      );
      addLearner({
        identity: p.tag,
        name: p.ini ? `${p.ini}. ${p.tag}` : p.tag,
        grade: p.grade,
        attempts: p.attempts as AttemptLite[],
      });
      setParts([]);
      stopCamera();
    } else if (res.error === "CRC_MISMATCH") {
      setStatus(d.qr.crcFail);
    } else if (res.total > 0) {
      setStatus(
        `${res.have.size}/${res.total} ${d.qr.parts}…`
      );
    }
  };

  const handleRawCode = (raw: string): boolean => {
    const trimmed = raw.trim();
    if (trimmed.startsWith("OL2|")) {
      const part = parseOl2Part(trimmed);
      if (!part) {
        setStatus(d.qr.badPart);
        return false;
      }
      setParts((prev) => {
        const next = [...prev.filter((p) => p.part !== part.part || p.total !== part.total), part];
        // defer assembly to avoid setState-in-render chains
        setTimeout(() => tryAssemble(next), 0);
        return next;
      });
      return true;
    }
    if (trimmed.startsWith("OL1.")) {
      const p = decodeOl1(trimmed);
      if (p) {
        setStatus(`${d.qr.received}: ${p.tag}`);
        addLearner({
          identity: p.tag,
          name: p.tag,
          grade: p.g,
          attempts: [],
          theta: { locate: p.th[0], interpret: p.th[1], evaluate: p.th[2] },
        });
        stopCamera();
        return true;
      }
    }
    setStatus(d.qr.badPart);
    return false;
  };

  // ---------- camera ----------

  const startCamera = async () => {
    setStatus(null);
    setParts([]);
    try {
      const Detector = (window as unknown as { BarcodeDetector?: new (opts?: { formats?: string[] }) => { detect: (src: CanvasImageSource) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
      if (!Detector) {
        setStatus(
          tri(
            lang,
            "Браузер BarcodeDetector-ті қолдамайды — фотоны жүктеу немесе қолмен кодты қолданыңыз.",
            "Браузер не поддерживает BarcodeDetector — используйте фото или ручной ввод.",
            "Your browser does not support BarcodeDetector — use photo upload or manual entry."
          )
        );
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setScanning(true);
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();
      const detector = new Detector({ formats: ["qr_code"] });
      pollRef.current = setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes.length > 0) handleRawCode(codes[0].rawValue);
        } catch {
          /* transient decode errors are fine */
        }
      }, 300);
    } catch {
      setStatus(
        tri(
          lang,
          "Камера ашылмады (рұқсат жоқ немесе қауіпсіздік). Фотоны жүктеу немесе қолмен енгізуді қолданыңыз.",
          "Камера недоступна (нет разрешения или безопасности). Используйте фото или ручной ввод.",
          "Camera unavailable (no permission or blocked by security settings). Use photo upload or manual entry."
        )
      );
      setScanning(false);
    }
  };

  // ---------- photo file ----------

  const onPhoto = async (file: File) => {
    setStatus(null);
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no ctx");
      ctx.drawImage(bitmap, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(data.data, data.width, data.height);
      if (code?.data) {
        if (!handleRawCode(code.data)) return;
      } else {
        setStatus(d.qr.badPart);
      }
    } catch {
      setStatus(d.qr.badPart);
    }
  };

  // ---------- short code ----------

  const submitShortCode = () => {
    const res = decodeShortCode(manualCode);
    if (!res.ok || !res.payload) {
      setStatus(res.error === "CHECKSUM" ? d.qr.shortcodeBad : d.qr.badPart);
      return;
    }
    const p = res.payload;
    const ini = manualName.trim() || p.initials;
    setStatus(
      `${d.qr.shortcodeOk}: ${p.initials} · ${p.tag} · ${d.qr.iniLabel} ${ini}`
    );
    const attempts: AttemptLite[] = [];
    // reconstruct synthetic per-skill aggregates from packed thetas/exposure
    const sk: Array<["locate" | "interpret" | "evaluate", number]> = [
      ["locate", p.theta.locate],
      ["interpret", p.theta.interpret],
      ["evaluate", p.theta.evaluate],
    ];
    for (const [skill, th] of sk) {
      const n = p.exposure[skill] ?? 0;
      for (let i = 0; i < n; i++) {
        attempts.push({ skill, score: Math.max(0, (th - 1) / 5), ts: 0 });
      }
    }
    addLearner({
      identity: `${p.tag} (${ini})`,
      name: `${ini}. ${p.tag}`,
      grade: p.grade,
      attempts,
      theta: p.theta,
      tag: p.tag,
    });
    setManualCode("");
    setManualName("");
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Camera className="h-4 w-4" aria-hidden /> {d.teacher.scan}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            className="btn-hard bg-primary text-primary-foreground font-semibold min-h-11"
            onClick={scanning ? stopCamera : startCamera}
          >
            <Camera className="h-4 w-4 mr-1.5" aria-hidden />
            {d.teacher.scanCamera} {scanning ? "■" : ""}
          </Button>
          <Button variant="outline" size="sm" className="btn-hard bg-card min-h-11" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4 mr-1.5" aria-hidden /> {d.teacher.scanPhoto}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onPhoto(f);
              e.target.value = "";
            }}
          />
        </div>

        {scanning && (
          <div className="rounded-lg border-2 border-ink overflow-hidden bg-black max-w-[280px]">
            <video ref={videoRef} className="w-full" playsInline muted />
          </div>
        )}

        <div className="rounded-lg border-2 border-dashed border-border p-3 space-y-2">
          <p className="text-xs font-bold text-ink-soft flex items-center gap-1.5">
            <ClipboardType className="h-3.5 w-3.5" aria-hidden /> {d.teacher.scanPaste}
          </p>
          <div className="flex flex-wrap gap-2">
            <Input
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder={d.qr.initials}
              className="w-28 bg-card min-h-11"
              aria-label={d.qr.initials}
            />
            <Input
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g, "").slice(0, 16))}
              placeholder={formatShortCodeHuman("XXXXXXXXXXXXXXXX").slice(0, 19)}
              className="flex-1 min-w-[180px] bg-card font-code min-h-11"
              aria-label={d.qr.shortcode}
            />
            <Button size="sm" className="btn-hard bg-secondary text-secondary-foreground min-h-11" onClick={submitShortCode} disabled={manualCode.length !== 16}>
              <CheckCircle2 className="h-4 w-4 mr-1.5" aria-hidden /> {d.common.done}
            </Button>
          </div>
          <p className="text-[11px] text-ink-faint font-code">
            {manualCode.length}/16 · {d.qr.shortcodePh}
          </p>
        </div>

        {status && (
          <Alert role="status" className="border-2 border-secondary bg-secondary/10 py-2">
            <AlertDescription className="text-sm font-semibold">{status}</AlertDescription>
          </Alert>
        )}
        {parts.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {Array.from({ length: Math.max(...parts.map((p) => p.total)) }, (_, i) => (
              <Badge
                key={i}
                variant={parts.some((p) => p.part === i + 1) ? "default" : "outline"}
                className="font-code"
              >
                {i + 1}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
