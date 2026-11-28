"use client";

// ============================================================
// ClassPanel (W10) — create class (code ABC-123 + teacherKey
// shown ONCE, stored only in this browser, never in URLs — the
// fix for sauat-main's querystring leak), restore by key,
// publish packs (≤30), fetch synced learners by code.
// ============================================================

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { t } from "@/lib/oqylab/i18n";
import { tri, type Lang } from "@/lib/oqylab/schema";
import { REGULAR_PACKS } from "@/data/packs";
import type { Learner } from "./TeacherTab";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { KeyRound, Link2, Plus, RefreshCw, ShieldCheck } from "lucide-react";

const TEACHER_KEY_STORE = "oqylab-teacher-keys"; // { [code]: key } — local only

function loadKeys(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(TEACHER_KEY_STORE) ?? "{}");
  } catch {
    return {};
  }
}

function saveKey(code: string, key: string) {
  const keys = loadKeys();
  keys[code] = key;
  try {
    localStorage.setItem(TEACHER_KEY_STORE, JSON.stringify(keys));
  } catch {
    /* storage blocked — key stays in memory this session */
  }
}

export function ClassPanel({
  lang,
  onClassLearners,
}: {
  lang: Lang;
  onClassLearners: (l: Learner[]) => void;
}) {
  const d = t(lang);
  const [className, setClassName] = useState("");
  const [classCode, setClassCode] = useState("");
  const [teacherKey, setTeacherKey] = useState<string | null>(null);
  const [keyOnce, setKeyOnce] = useState<string | null>(null);
  const [restoreCode, setRestoreCode] = useState("");
  const [restoreKey, setRestoreKey] = useState("");
  const [published, setPublished] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [inviteQr, setInviteQr] = useState<string | null>(null);

  // invite QR (W5): the full join URL, rendered as QR for the class board
  const joinUrl =
    typeof window !== "undefined" && classCode
      ? `${window.location.origin}/?class=${classCode}`
      : "";
  useEffect(() => {
    if (!joinUrl) return;
    let cancelled = false;
    QRCode.toDataURL(joinUrl, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 220,
      color: { dark: "#1d2a29", light: "#fffdf8" },
    }).then((url) => {
      if (!cancelled) setInviteQr(url);
    });
    return () => {
      cancelled = true;
    };
  }, [joinUrl]);

  const createClass = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/oqylab/class", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: className.trim() || tri(lang, "Сынып", "Класс", "Class") }),
      });
      const json = await res.json();
      if (json.ok) {
        setClassCode(json.data.code);
        setTeacherKey(json.data.teacherKey);
        setKeyOnce(json.data.teacherKey);
        saveKey(json.data.code, json.data.teacherKey);
        try {
          localStorage.setItem("oqylab-teacher-class", json.data.code);
        } catch { /* storage blocked */ }
        setStatus(d.teacher.teacherKeySaved);
      } else {
        setStatus(json.error ?? "error");
      }
    } catch {
      setStatus(tri(lang, "Желі жоқ — кейін қайталаңыз", "Нет сети — повторите позже", "No network — try again later"));
    } finally {
      setBusy(false);
    }
  };

  const restore = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(
        `/api/oqylab/class?code=${encodeURIComponent(restoreCode.trim().toUpperCase())}`,
        { headers: { "x-teacher-key": restoreKey.trim() } }
      );
      const json = await res.json();
      if (json.ok) {
        setClassCode(json.data.code);
        setTeacherKey(restoreKey.trim());
        saveKey(json.data.code, restoreKey.trim());
        try {
          localStorage.setItem("oqylab-teacher-class", json.data.code);
        } catch { /* storage blocked */ }
        setPublished(json.data.packs ?? []);
        setStatus(d.teacher.teacherKeySaved);
      } else {
        setStatus(json.error ?? "error");
      }
    } catch {
      setStatus(tri(lang, "Желі жоқ", "Нет сети", "No network"));
    } finally {
      setBusy(false);
    }
  };

  const pullLearners = async () => {
    if (!classCode) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(
        `/api/oqylab/class?code=${encodeURIComponent(classCode)}&withLearners=1`,
        { headers: teacherKey ? { "x-teacher-key": teacherKey } : undefined }
      );
      const json = await res.json();
      if (json.ok) {
        const learners: Learner[] = (json.data.learners ?? []).map(
          (l: { id: string; name: string; identity: string; grade: number; attempts: unknown[] }) => ({
            id: l.id,
            name: l.name,
            identity: l.identity,
            grade: l.grade,
            attempts: l.attempts as never[],
            source: "class" as const,
          })
        );
        onClassLearners(learners);
        setPublished(json.data.packs ?? []);
        setStatus(`${d.qr.received}: ${learners.length}`);
      } else {
        setStatus(json.error ?? "error");
      }
    } catch {
      setStatus(tri(lang, "Желі жоқ", "Нет сети", "No network"));
    } finally {
      setBusy(false);
    }
  };

  const publishPack = async (packId: string) => {
    if (!classCode) return;
    setBusy(true);
    try {
      const res = await fetch("/api/oqylab/packs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(teacherKey ? { "x-teacher-key": teacherKey } : {}),
        },
        body: JSON.stringify({ classCode, packId }),
      });
      const json = await res.json();
      if (json.ok) setPublished((p) => (p.includes(packId) ? p : [...p, packId]));
      else setStatus(json.error ?? "error");
    } catch {
      setStatus(tri(lang, "Желі жоқ", "Нет сети", "No network"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" aria-hidden /> {d.teacher.invite}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!classCode ? (
          <>
            <div className="flex gap-2">
              <Input
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder={d.teacher.className}
                className="bg-card min-h-11"
                aria-label={d.teacher.className}
              />
              <Button className="btn-hard bg-primary text-primary-foreground font-semibold min-h-11" onClick={createClass} disabled={busy}>
                <Plus className="h-4 w-4 mr-1.5" aria-hidden /> {d.teacher.createClass}
              </Button>
            </div>
            <div className="rounded-lg border-2 border-dashed border-border p-3 space-y-2">
              <p className="text-xs font-bold text-ink-soft flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5" aria-hidden /> {d.teacher.restoreBy}
              </p>
              <div className="flex flex-wrap gap-2">
                <Input
                  value={restoreCode}
                  onChange={(e) => setRestoreCode(e.target.value.toUpperCase())}
                  placeholder={d.common.classPh}
                  className="w-28 bg-card font-code min-h-11"
                  aria-label={d.teacher.classCode}
                />
                <Input
                  value={restoreKey}
                  onChange={(e) => setRestoreKey(e.target.value)}
                  placeholder={d.teacher.teacherKey}
                  type="password"
                  className="flex-1 min-w-[120px] bg-card font-code min-h-11"
                  aria-label={d.teacher.teacherKey}
                />
                <Button variant="outline" className="btn-hard bg-card min-h-11" onClick={restore} disabled={busy || !restoreCode || !restoreKey}>
                  {d.teacher.restoreBy}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-lg border-2 border-ink bg-paper-deep/60 p-3 space-y-2">
              <div className="flex flex-wrap items-start gap-3">
                <div className="flex-1 min-w-[180px]">
                  <p className="text-xs font-bold text-ink-soft">{d.teacher.classCode}</p>
                  <p className="font-code font-bold text-2xl tracking-widest">{classCode}</p>
                  <p className="text-xs mt-1 flex items-center gap-1 break-all">
                    <Link2 className="h-3 w-3 shrink-0" aria-hidden />
                    {d.teacher.joinFullLink}:{" "}
                    <a
                      href={joinUrl}
                      className="font-code text-secondary underline underline-offset-2 break-all"
                    >
                      {joinUrl}
                    </a>
                  </p>
                </div>
                {inviteQr && (
                  <div className="bg-white rounded-lg border-2 border-ink p-2 text-center">
                    <img src={inviteQr} alt={d.teacher.inviteQr} className="w-28 h-28" />
                    <p className="text-[10px] font-bold text-ink-soft mt-0.5">{d.teacher.inviteQr}</p>
                  </div>
                )}
              </div>
            </div>
            {keyOnce && (
              <Alert className="border-2 border-amber-ink bg-marker-soft/50">
                <AlertTitle className="text-sm font-bold">{d.teacher.teacherKey}</AlertTitle>
                <AlertDescription>
                  <span className="font-code font-bold break-all">{keyOnce}</span>
                  <span className="block mt-1">{d.teacher.teacherKeyOnce}</span>
                </AlertDescription>
              </Alert>
            )}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" className="btn-hard bg-card min-h-11" onClick={pullLearners} disabled={busy}>
                <RefreshCw className="h-4 w-4 mr-1.5" aria-hidden />
                {d.teacher.roster} ({d.teacher.srcClass})
              </Button>
              <Button size="sm" variant="outline" className="btn-hard bg-card min-h-11 h-9" onClick={() => { setClassCode(""); setKeyOnce(null); try { localStorage.removeItem("oqylab-teacher-class"); } catch { /* ok */ } }}>
                {d.common.close}
              </Button>
            </div>
            <div>
              <p className="text-xs font-bold text-ink-soft mb-1.5">{d.teacher.publishPacks}</p>
              <div className="max-h-40 overflow-y-auto oqy-scroll space-y-1 pr-1">
                {REGULAR_PACKS.map((p) => {
                  const isPublished = published.includes(p.id);
                  return (
                    <div key={p.id} className="flex items-center gap-2 text-sm">
                      <span className="flex-1 truncate">{p.title[lang]}</span>
                      <Button
                        size="sm"
                        variant={isPublished ? "outline" : "default"}
                        className={`btn-hard min-h-11 h-9 ${isPublished ? "bg-card" : "bg-primary text-primary-foreground"}`}
                        onClick={() => publishPack(p.id)}
                        disabled={isPublished || busy}
                      >
                        {isPublished ? d.teacher.published : d.common.save}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
        {status && (
          <p className="text-sm text-secondary font-semibold" role="status">
            {status}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
