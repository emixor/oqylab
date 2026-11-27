"use client";
// District view: anonymised schools × three skills, never children.
// Fetches from /api/district (Prisma) when online; cached fallback offline.
// The B2G payer view — a foundation for education departments.

import { useEffect, useState } from "react";
import { useTusin } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, RefreshCw, Plane } from "lucide-react";

interface SchoolStat {
  id: number;
  schoolName: string;
  region: string;
  kind: string;
  skillFind: number;
  skillInfer: number;
  skillEvaluate: number;
}

const FALLBACK: SchoolStat[] = [
  { id: 1, schoolName: "QCS (Астана)", region: "Astana", kind: "city-ib", skillFind: 71, skillInfer: 58, skillEvaluate: 44 },
  { id: 2, schoolName: "Школа №67 (Астана, переполненная)", region: "Astana", kind: "city", skillFind: 62, skillInfer: 47, skillEvaluate: 35 },
  { id: 3, schoolName: "Коргалжынская СШ (село)", region: "Akmola", kind: "village", skillFind: 54, skillInfer: 38, skillEvaluate: 29 },
];

export function DistrictView() {
  const lang = useTusin((s) => s.lang);
  const airplane = useTusin((s) => s.airplane);
  const addBytes = useTusin((s) => s.actions.addBytes);
  const d = t(lang);
  const [stats, setStats] = useState<SchoolStat[]>(FALLBACK);
  const [source, setSource] = useState<"cache" | "server">("cache");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    if (airplane) return;
    setBusy(true);
    try {
      const res = await fetch("/api/district");
      const text = await res.text();
      addBytes(new TextEncoder().encode(text).length);
      const data = JSON.parse(text);
      if (Array.isArray(data.schools) && data.schools.length > 0) {
        setStats(data.schools);
        setSource("server");
      }
    } catch {
      setSource("cache");
    } finally {
      setBusy(false);
    }
  }

  // initial fetch on mount
  useEffect(() => {
    void refresh();
  }, []);

  const bars = (v: number) => (
    <div className="h-3 rounded-sm bg-muted overflow-hidden" style={{ width: 90 }}>
      <div className="h-full bg-seal/80" style={{ width: `${v}%` }} />
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl flex items-center gap-2"><MapPin className="h-6 w-6 text-seal" /> {d.districtTitle}</h1>
          <p className="text-sm text-muted-foreground mt-1">{d.districtSub}</p>
        </div>
        <Button variant="outline" size="sm" className="gap-1" onClick={refresh} disabled={airplane || busy}>
          <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} /> {d.districtFetch}
        </Button>
      </div>

      {airplane && (
        <Badge variant="outline" className="gap-1 border-seal/40 text-seal"><Plane className="h-3 w-3" /> {d.districtOffline}</Badge>
      )}
      {source === "cache" && !airplane && (
        <p className="text-xs text-muted-foreground">{d.districtOffline}</p>
      )}

      <div className="space-y-3">
        {stats.map((s) => (
          <Card key={s.id}>
            <CardContent className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{s.schoolName}</p>
                <Badge variant="outline" className="text-[10px]">
                  {s.kind === "village" ? (lang === "kk" ? "ауыл" : "село") : s.kind === "city-ib" ? (lang === "kk" ? "қала · IB" : "город · IB") : (lang === "kk" ? "қала" : "город")}
                </Badge>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                {([
                  ["find", s.skillFind], ["infer", s.skillInfer], ["evaluate", s.skillEvaluate],
                ] as const).map(([skill, v]) => (
                  <div key={skill} className="flex items-center gap-2">
                    <span className="text-xs uppercase tracking-wide text-muted-foreground w-20 shrink-0">
                      {skill === "find" ? (lang === "kk" ? "Табу" : "Найти") : skill === "infer" ? (lang === "kk" ? "Қорытынды" : "Вывод") : (lang === "kk" ? "Бағалау" : "Оценить")}
                    </span>
                    {bars(v)}
                    <span className="text-xs font-mono w-8 text-right">{v}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        {lang === "kk" ? "Солтүстік жұлдыз: Level 2-ден төмен оқушылардың үлесі азаяды. Барлық көрсеткіш жасырылған." : "Северная звезда: растёт доля детей, перешедших с «ниже уровня 2» на «уровень 2». Все данные обезличены."}
      </p>
    </div>
  );
}
