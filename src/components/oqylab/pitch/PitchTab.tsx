"use client";

// ============================================================
// PitchTab (W12) — the in-app 10-slide deck on a 1920×1080 canvas
// scaled to viewport. Keyboard (←/→/Home/End/F), wheel (25px +
// 700ms debounce), touch nav, #N deep links, fullscreen, and an
// all-slides print view. Slides 5–6 drive the REAL components
// (scripted student tour + live teacher demo class) — the pitch
// runs the product, not screenshots of it.
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useOqyLab } from "@/lib/oqylab/store";
import { t, TRAP_NAMES } from "@/lib/oqylab/i18n";
import type { Lang } from "@/lib/oqylab/schema";
import { SKILL_KEYS } from "@/lib/oqylab/engine";
import { generateDemoClass } from "@/lib/oqylab/demo";
import { trapCard } from "@/lib/oqylab/traps";
import { POLICY_LABELS } from "@/lib/oqylab/sim";
import simData from "@/data/sim.json";
import sizeData from "@/data/size.json";
import qaData from "@/data/qa.json";
import { useOfflineReady } from "../shared/useOfflineReady";
import { OfflineDemo } from "../reading/OfflineDemo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  ArrowRight,
  Expand,
  Plane,
  Printer,
  ShieldCheck,
} from "lucide-react";

const SLIDES = 10;

// ---------- fact cards (slide 2) with inline source labels ----------

const FACTS: Array<{ value: string; kk: string; ru: string; source: string }> = [
  {
    value: "36%",
    kk: "15 жастағылардың небәрі 36%-ы PISA-2025 оқу сауаттылығының базалық деңгейіне жетеді",
    ru: "Лишь 36% 15-летних достигают базового уровня читательской грамотности PISA-2025",
    source: "OECD PISA-2025 (KZ)",
  },
  {
    value: "69%",
    kk: "OECD орташа көрсеткіші — 69%: алшақтық екі есеге жуық",
    ru: "Средний показатель ОЭСР — 69%: разрыв почти вдвое",
    source: "OECD PISA-2025",
  },
  {
    value: "44%",
    kk: "математикадан базалық деңгейге жеткендер — 44%",
    ru: "44% достигают базового уровня по математике",
    source: "OECD PISA-2022 (KZ)",
  },
  {
    value: "18–37",
    kk: "ауыл мен қала арасындағы алшақтық 18–37 балл",
    ru: "разрыв между селом и городом — 18–37 баллов",
    source: "PISA KZ reports",
  },
  {
    value: "504",
    kk: "504 мектепте интернет 16 Мбит/с-тан төмен — офлайн шешім міндетті",
    ru: "в 504 школах интернет ниже 16 Мбит/с — офлайн-решение обязательно",
    source: "МЦРИП РК, 2024",
  },
];

export function PitchTab() {
  const lang: Lang = useOqyLab((s) => s.profile?.lang) ?? "kk";
  const d = t(lang);
  const [slide, setSlide] = useState(() => {
    if (typeof window !== "undefined") {
      const m = window.location.hash.match(/^(\d+)$/);
      if (m) return Math.min(SLIDES, Math.max(1, Number(m[1])));
    }
    return 1;
  });
  const [allView, setAllView] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  const wheelAcc = useRef(0);
  const wheelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchX = useRef<number | null>(null);
  const offlineState = useOfflineReady();

  const demoLearners = useMemo(() => generateDemoClass(), []);
  const topTrap = useMemo(() => {
    const falls = { word_match: 0, near_detail: 0, outside_knowledge: 0, overgeneralize: 0, opposite: 0, misread_table: 0 } as Record<string, number>;
    for (const l of demoLearners) for (const a of l.attempts) if (a.trap) falls[a.trap]++;
    const sorted = Object.entries(falls).sort((a, b) => b[1] - a[1]);
    return sorted[0];
  }, [demoLearners]);

  const go = useCallback((n: number) => {
    setSlide(Math.min(SLIDES, Math.max(1, n)));
  }, []);

  // #N deep links (hash changes while mounted; initial value read lazily)
  useEffect(() => {
    const onHash = () => {
      const m = window.location.hash.match(/^#(\d+)$/);
      if (m) go(Number(m[1]));
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [go]);

  // scale 1920×1080 canvas to viewport — async first measure (no sync setState in effect)
  useEffect(() => {
    const update = () => {
      const el = canvasRef.current;
      if (!el) return;
      const w = el.parentElement?.clientWidth ?? window.innerWidth;
      const h = window.innerHeight - 130;
      setScale(Math.min(w / 1920, h / 1080));
    };
    const t = setTimeout(update, 0);
    window.addEventListener("resize", update);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", update);
    };
  }, [allView]);

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (allView) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") go(slide + 1);
      else if (e.key === "ArrowLeft" || e.key === "PageUp") go(slide - 1);
      else if (e.key === "Home") go(1);
      else if (e.key === "End") go(SLIDES);
      else if (e.key.toLowerCase() === "f") {
        if (document.fullscreenEnabled) {
          if (document.fullscreenElement) void document.exitFullscreen();
          else void document.documentElement.requestFullscreen().catch(() => {});
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slide, go, allView]);

  // wheel: 25px threshold, 700ms debounce
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || allView) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      wheelAcc.current += e.deltaY;
      if (wheelTimer.current) clearTimeout(wheelTimer.current);
      wheelTimer.current = setTimeout(() => (wheelAcc.current = 0), 700);
      if (Math.abs(wheelAcc.current) >= 25) {
        const dir = wheelAcc.current > 0 ? 1 : -1;
        wheelAcc.current = 0;
        go(slide + dir);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [slide, go, allView]);

  // touch swipe
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || allView) return;
    const start = (e: TouchEvent) => (touchX.current = e.touches[0].clientX);
    const end = (e: TouchEvent) => {
      if (touchX.current === null) return;
      const dx = e.changedTouches[0].clientX - touchX.current;
      touchX.current = null;
      if (Math.abs(dx) > 60) go(slide + (dx < 0 ? 1 : -1));
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchend", end, { passive: true });
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchend", end);
    };
  }, [slide, go, allView]);

  const S = (n: number) => (content: React.ReactNode) => (
    <div
      className="absolute inset-0 flex flex-col px-24 py-14 overflow-hidden"
      style={n === slide ? undefined : { display: "none" }}
    >
      {content}
      <footer className="mt-auto flex items-center justify-between text-[20px] text-[color:var(--ink-faint)] font-semibold">
        <span>OqyLab · «Алдымен дәлелде → сосын жауап бер»</span>
        <span className="font-code">
          {n}/{SLIDES}
        </span>
      </footer>
    </div>
  );

  const h1 = "text-[76px] font-bold leading-tight";
  const h2 = "text-[44px] font-bold mb-6";

  // ---------- slide content ----------

  const slide1 = S(1)(
    <div className="flex flex-col items-center justify-center h-full text-center gap-6">
      <img src="/icon.svg" alt="" className="w-[140px] h-[140px]" />
      <h1 className={h1}>OqyLab</h1>
      <p className="text-[42px] font-semibold text-[color:var(--teal-ink)]">
        {d.tagline}
      </p>
      <p className="text-[28px] text-[color:var(--ink-soft)] max-w-[1100px]">
        {lang === "kk"
          ? "7–9 сынып: функциональды оқу сауаттылығы · дәлел механикасы · ИИ · офлайн-бірінші"
          : "7–9 класс: функциональная читательская грамотность · механика доказательств · ИИ · офлайн-первый"}
      </p>
      <span className="stamp-proved !text-[64px]">{d.reading.stampProved}</span>
      <Badge className="!text-[24px] px-6 py-2 bg-secondary text-secondary-foreground">
        Órleu Hack 2026 · {lang === "kk" ? "Кейс 3" : "Кейс 3"}: {lang === "kk" ? "Образование" : "Образование"}
      </Badge>
    </div>
  );

  const slide2 = S(2)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>
        {lang === "kk" ? "Проблема: чтение перестало быть пониманием" : "Проблема: чтение перестало быть пониманием"}
      </h2>
      <div className="grid grid-cols-5 gap-5 flex-1 items-stretch">
        {FACTS.map((f) => (
          <div
            key={f.value}
            className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-5 flex flex-col shadow-[6px_6px_0_var(--ink)]"
          >
            <p className="font-code font-bold text-[64px] text-[color:var(--coral)] leading-none">{f.value}</p>
            <p className="text-[22px] mt-3 leading-snug flex-1">{lang === "kk" ? f.kk : f.ru}</p>
            <p className="text-[16px] mt-2 text-[color:var(--ink-faint)] border-t-2 border-dashed border-[color:var(--border)] pt-2">
              ⌗ {f.source}
            </p>
          </div>
        ))}
      </div>
    </div>
  );

  const slide3 = S(3)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>{lang === "kk" ? "Почему это не решено" : "Почему это не решено"}</h2>
      <div className="grid grid-cols-2 gap-10 flex-1">
        <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-8 relative shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[26px] font-bold mb-4">{lang === "kk" ? "«Обычный тест» сегодня" : "«Обычный тест» сегодня"}</p>
          <div className="space-y-3 text-[24px]">
            <p>✓ {lang === "kk" ? "Вопрос → 4 варианта → балл" : "Вопрос → 4 варианта → балл"}</p>
            <p>✓ {lang === "kk" ? "Угадал? Балл тот же" : "Угадал? Балл тот же"}</p>
            <p>✓ {lang === "kk" ? "Интернет нужен всегда" : "Интернет нужен всегда"}</p>
          </div>
          <span className="hand-note !text-[40px] absolute right-10 bottom-24 rotate-[-8deg] text-[color:var(--stamp)]">
            {lang === "kk" ? "а почему? угадал?" : "а почему? угадал?"}
          </span>
          <span className="hand-note !text-[34px] absolute left-16 bottom-8 rotate-[4deg]">
            {lang === "kk" ? "где в тексте??" : "где в тексте??"}
          </span>
        </div>
        <table className="text-[22px] self-start w-full border-separate border-spacing-y-2">
          <thead>
            <tr className="text-left text-[color:var(--ink-faint)]">
              <th />
              <th>{lang === "kk" ? "Обычный тест" : "Обычный тест"}</th>
              <th>{lang === "kk" ? "Онлайн-курсы" : "Онлайн-курсы"}</th>
              <th className="text-[color:var(--primary)]">OqyLab</th>
            </tr>
          </thead>
          <tbody className="font-semibold">
            {[
              [lang === "kk" ? "Доказательство ответа" : "Доказательство ответа", "—", "—", "✓"],
              [lang === "kk" ? "Различает «угадал» и «понял»" : "Различает «угадал» и «понял»", "—", "частично", "✓"],
              [lang === "kk" ? "Работает без сети" : "Работает без сети", "✓ (бумага)", "—", "✓"],
              [lang === "kk" ? "Адаптивная сложность" : "Адаптивная сложность", "—", "—", "✓"],
              [lang === "kk" ? "Учитель видит ловушки" : "Учитель видит ловушки", "—", "—", "✓"],
            ].map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td
                    key={j}
                    className={`bg-card border-2 border-[color:var(--border)] px-4 py-2 ${j === 3 ? "border-[color:var(--primary)] text-[color:var(--primary)]" : ""}`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const slide4 = S(4)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>{lang === "kk" ? "Решение: машина доказательств" : "Решение: машина доказательств"}</h2>
      <div className="flex items-center justify-center gap-6 my-4">
        {[
          { t: d.reading.phaseTrace, s: lang === "kk" ? "отметь предложения-доказательства" : "отметь предложения-доказательства" },
          { t: d.reading.phaseAnswer, s: lang === "kk" ? "выбери ответ + уверенность" : "выбери ответ + уверенность" },
          { t: d.reading.phaseReason, s: lang === "kk" ? "объясни, почему" : "объясни, почему" },
        ].map((step, i) => (
          <div key={step.t} className="flex items-center gap-4">
            <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-marker-soft px-8 py-5 text-center shadow-[6px_6px_0_var(--ink)] w-[360px]">
              <p className="text-[30px] font-bold">{step.t}</p>
              <p className="text-[20px] text-[color:var(--ink-soft)] mt-1">{step.s}</p>
            </div>
            {i < 2 && <ArrowRight className="w-12 h-12" aria-hidden />}
          </div>
        ))}
      </div>
      <p className="text-center text-[24px] font-semibold text-[color:var(--teal-ink)]">
        {lang === "kk"
          ? "ответ верный без доказательства → принудительный «докажи»-цикл; неверный → вариант отключается, ответ не раскрывается"
          : "ответ верный без доказательства → принудительный цикл «докажи»; неверный → вариант отключается, ответ не раскрывается"}
      </p>
      <div className="grid grid-cols-5 gap-4 mt-6">
        {[
          { o: "full", p: "3" },
          { o: "almost", p: "2" },
          { o: "partial_guess", p: "1" },
          { o: "evidence_only", p: "1" },
          { o: "wrong", p: "0" },
        ].map(({ o, p }) => (
          <div key={o} className="rounded-xl border-2 border-[color:var(--ink)] bg-card p-4 text-center">
            <p className="font-code font-bold text-[40px]">{p}</p>
            <p className="text-[18px] leading-tight mt-1">
              {o === "full"
                ? d.reading.outcomeFull
                : o === "almost"
                  ? d.reading.outcomeAlmost
                  : o === "partial_guess"
                    ? d.reading.outcomePartialGuess
                    : o === "evidence_only"
                      ? d.reading.outcomeEvidenceOnly
                      : d.reading.outcomeWrong}
            </p>
          </div>
        ))}
      </div>
      <p className="text-center text-[22px] mt-4 text-[color:var(--ink-soft)]">
        {lang === "kk" ? "каждая подсказка −1 очко · только первая попытка питает θ-модель" : "каждая подсказка −1 очко · только первая попытка питает θ-модель"}
      </p>
    </div>
  );

  const slide5 = S(5)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>
        <span className="text-[color:var(--primary)]">{d.pitch.live}</span>
      </h2>
      <p className="text-[24px] mb-2 text-[color:var(--ink-soft)]">
        {lang === "kk"
          ? "Это не скриншот — работают настоящие компоненты тренажёра: нажми «Начать демо-тур»."
          : "Это не скриншот — работают настоящие компоненты тренажёра: нажми «Начать демо-тур»."}
      </p>
      <div className="flex-1 min-h-0 overflow-y-auto oqy-scroll rounded-2xl border-[3px] border-[color:var(--ink)] bg-card/60 p-4" style={{ zoom: `${Math.max(0.75, scale * 2.2)}` }}>
        <OfflineDemo onClose={() => {}} />
      </div>
    </div>
  );

  const slide6 = S(6)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>
        <span className="text-[color:var(--primary)]">{d.pitch.liveTeacher}</span>
      </h2>
      <div className="grid grid-cols-3 gap-6 flex-1">
        <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-5 shadow-[6px_6px_0_var(--ink)] overflow-hidden">
          <p className="text-[24px] font-bold mb-3">{d.teacher.heat}</p>
          <div className="overflow-hidden">
            <table className="w-full text-[16px]">
              <tbody>
                {demoLearners.slice(0, 7).map((l) => (
                  <tr key={l.id}>
                    <td className="pr-2 font-semibold whitespace-nowrap text-[15px]">{l.name}</td>
                    {SKILL_KEYS.map((s) => {
                      const rows = l.attempts.filter((a) => a.skill === s);
                      const pct = rows.length === 0 ? 0 : Math.round((rows.reduce((x, a) => x + a.score, 0) / rows.length) * 100);
                      return (
                        <td key={s} className="px-0.5">
                          <div
                            className={`rounded text-center font-code text-[13px] py-1 ${
                              rows.length === 0
                                ? "bg-muted text-[color:var(--ink-faint)]"
                                : pct < 50
                                  ? "bg-[color:var(--coral)]/25"
                                  : pct < 75
                                    ? "bg-[color:var(--marker)]/60"
                                    : "bg-[color:var(--success)]/30"
                            }`}
                          >
                            {rows.length === 0 ? "—" : pct}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[15px] mt-2 text-[color:var(--ink-faint)] font-code">
            {d.teacher.heatLegend} · 12 {lang === "kk" ? "демо-оқушы (детерминирленген)" : "демо-учеников (детерминированные)"}
          </p>
        </div>
        <div className="rounded-2xl border-[3px] border-[color:var(--coral)] bg-card p-5 shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[24px] font-bold mb-3">
            {d.teacher.trapRanking}: {topTrap ? TRAP_NAMES[topTrap[0]]?.[lang] : "—"}
          </p>
          {topTrap && trapCard(topTrap[0]) && (
            <>
              <p className="text-[19px]">{trapCard(topTrap[0])!.why[lang]}</p>
              <p className="text-[19px] mt-3 font-semibold">
                {lang === "kk" ? "Совет ученику:" : "Совет ученику:"} {trapCard(topTrap[0])!.tip[lang]}
              </p>
            </>
          )}
          <p className="text-[16px] mt-4 font-code text-[color:var(--ink-faint)]">
            {topTrap ? `${topTrap[1]} ${d.teacher.trapFalls.toLowerCase()}` : ""}
          </p>
        </div>
        <div className="rounded-2xl border-[3px] border-[color:var(--secondary)] bg-card p-5 shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[24px] font-bold mb-3">{d.teacher.whatTomorrow}</p>
          {topTrap && trapCard(topTrap[0]) && (
            <>
              <p className="text-[18px] font-semibold">{trapCard(topTrap[0])!.lessonPlan[lang].intro}</p>
              <ol className="list-decimal pl-6 mt-2 space-y-1.5 text-[17px]">
                {trapCard(topTrap[0])!.lessonPlan[lang].steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
              <p className="text-[18px] mt-2 font-semibold">{trapCard(topTrap[0])!.lessonPlan[lang].close}</p>
              <p className="text-[15px] mt-3 text-[color:var(--ink-faint)]">
                {lang === "kk" ? "+ печатный мини-лист из банка (1 клик)" : "+ печатный мини-лист из банка (1 клик)"}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );

  const slide7 = S(7)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>{lang === "kk" ? "Офлайн — измерено, не обещано" : "Офлайн — измерено, не обещано"}</h2>
      <div className="grid grid-cols-3 gap-8 flex-1 items-center">
        <div className="text-center rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-8 shadow-[6px_6px_0_var(--ink)]">
          <p className="font-code font-bold text-[110px] leading-none text-[color:var(--primary)]">
            {sizeData.gzipKb ?? "—"}
          </p>
          <p className="text-[26px] font-semibold mt-2">KB gzip</p>
          <p className="text-[18px] text-[color:var(--ink-faint)] mt-1">
            {lang === "kk" ? "вес приложения — измерено при сборке" : "вес приложения — измерено при сборке"} · {sizeData.files ?? 0} files
          </p>
        </div>
        <div className="text-center rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-8 shadow-[6px_6px_0_var(--ink)]">
          <Plane className="w-[90px] h-[90px] mx-auto" aria-hidden />
          <p className="text-[26px] font-bold mt-3">
            {offlineState === "ready" ? d.offlineReady : d.offlineNotReady}
          </p>
          <p className="text-[18px] text-[color:var(--ink-soft)] mt-2">
            {lang === "kk"
              ? "значок появляется только когда SW активен И оболочка проверена в CacheStorage — прямо сейчас, в этом слайде"
              : "значок появляется только когда SW активен И оболочка проверена в CacheStorage — прямо сейчас, на этом слайде"}
          </p>
        </div>
        <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-8 shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[24px] font-bold mb-3">{d.install.airplane}</p>
          <ol className="list-decimal pl-6 space-y-2 text-[20px]">
            <li>{lang === "kk" ? "Открой приложение один раз" : "Открой приложение один раз"}</li>
            <li>{lang === "kk" ? "Включи авиарежим" : "Включи авиарежим"}</li>
            <li>{lang === "kk" ? "Обнови — тренажёр работает полностью" : "Обнови — тренажёр работает полностью"}</li>
          </ol>
          <p className="text-[17px] mt-4 text-[color:var(--ink-faint)] font-code">
            ?demo=offline — {lang === "kk" ? "записанная сессия, демо не зависит от сети" : "записанная сессия, демо не зависит от сети"}
          </p>
        </div>
      </div>
    </div>
  );

  const slide8 = S(8)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>{lang === "kk" ? "Технологии и безопасность" : "Технологии и безопасность"}</h2>
      <div className="grid grid-cols-2 gap-10 flex-1">
        <div className="flex flex-col justify-center gap-3 text-[22px]">
          {[
            ["PWA (React 19 + Next 16)", lang === "kk" ? "офлайн-первый, кэш-бакеты, измеримый вес" : "офлайн-первый, кэш-бакеты, измеримый вес"],
            ["Next API ⇄ Prisma (SQLite)", lang === "kk" ? "классы, синхронизация, банк текстов" : "классы, синхронизация, банк текстов"],
            ["z-ai SDK (сервер)", lang === "kk" ? "подсказки, слепое решение, генератор, выводы" : "подсказки, слепое решение, генератор, выводы"],
            ["IRT/BKT-модель θ", lang === "kk" ? "доказательный гейт 25%, 500-студентная симуляция" : "доказательный гейт 25%, 500-студентная симуляция"],
          ].map(([t, s]) => (
            <div key={t} className="flex items-center gap-4">
              <span className="rounded-xl border-[3px] border-[color:var(--ink)] bg-marker-soft px-5 py-3 font-bold whitespace-nowrap shadow-[4px_4px_0_var(--ink)]">
                {t}
              </span>
              <span className="text-[color:var(--ink-soft)]">{s}</span>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border-[3px] border-[color:var(--primary)] bg-card p-6 shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[24px] font-bold mb-3 flex items-center gap-2">
            <ShieldCheck className="w-8 h-8" aria-hidden />
            {lang === "kk" ? "Безопасность и честность" : "Безопасность и честность"}
          </p>
          <ul className="space-y-2.5 text-[21px]">
            <li>✓ {lang === "kk" ? "имена учеников никогда не уходят в ИИ (тексты задач — только)" : "имена учеников никогда не уходят в ИИ (только тексты задач)"}</li>
            <li>✓ {lang === "kk" ? "zod-схема + 2 автоповтора + таксономия ошибок" : "zod-схема + 2 автоповтора + таксономия ошибок"}</li>
            <li>✓ {lang === "kk" ? "утечкостоп: подсказки проверяются сервером (вариант/№, слова ответа)" : "утечкостоп: подсказки проверяются сервером (вариант/№, слова ответа)"}</li>
            <li>✓ {lang === "kk" ? "публикация только после проверки учителем" : "публикация только после проверки учителем"}</li>
            <li>✓ {lang === "kk" ? "QR/коды несут только инициалы+код, не ФИО" : "QR/коды несут только инициалы+код, не ФИО"}</li>
            <li>✓ {lang === "kk" ? "инъекции промптов: ответ ученика — данные, не инструкции" : "инъекции промптов: ответ ученика — данные, не инструкции"}</li>
          </ul>
        </div>
      </div>
    </div>
  );

  const slide9 = S(9)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>{lang === "kk" ? "Доказательства качества — числа, не слова" : "Доказательства качества — числа, не слова"}</h2>
      <div className="grid grid-cols-3 gap-8 flex-1">
        <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-6 shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[24px] font-bold mb-2">{lang === "kk" ? "Банк контента" : "Банк контента"}</p>
          <div className="space-y-2 text-[20px] font-code">
            <p>✓ zod-схема: 14/14 {lang === "kk" ? "пакетов" : "пакетов"}</p>
            <p>✓ {lang === "kk" ? "позиции ответов сбалансированы" : "позиции ответов сбалансированы"}</p>
            <p>
              ✓ length-cue: ≤35% ({qaData?.lengthCue ? Math.max(
                Math.round((qaData.lengthCue.longest / Math.max(1, qaData.lengthCue.totalChoice)) * 100),
                Math.round((qaData.lengthCue.shortest / Math.max(1, qaData.lengthCue.totalChoice)) * 100)
              ) : "—"}% max)
            </p>
            <p>✓ {lang === "kk" ? "слепое решение — ворота публикации ИИ-текстов" : "слепое решение — ворота публикации ИИ-текстов"}</p>
          </div>
        </div>
        <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-6 shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[24px] font-bold mb-2">
            {lang === "kk" ? "Симуляция 500 учеников × 40 вопросов" : "Симуляция 500 учеников × 40 вопросов"}
          </p>
          <div className="space-y-1.5 text-[19px] font-code">
            {simData.results?.map((r: { policy: string; mae: number; masteredShare: number }) => (
              <p key={r.policy} className={r.policy === "adaptive_evidence" ? "font-bold text-[color:var(--primary)]" : "text-[color:var(--ink-soft)]"}>
                {POLICY_LABELS[r.policy as keyof typeof POLICY_LABELS]?.[lang] ?? r.policy}: MAE {r.mae.toFixed(3)} · {(r.masteredShare * 100).toFixed(1)}%
              </p>
            ))}
          </div>
          <p className="text-[17px] mt-3 text-[color:var(--ink-faint)]">
            {lang === "kk" ? "детерминированный сид; пересчитать: bun run sim" : "детерминированный сид; пересчитать: bun run sim"}
          </p>
        </div>
        <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-6 shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[24px] font-bold mb-2">{lang === "kk" ? "Честность измерений" : "Честность измерений"}</p>
          <div className="space-y-2 text-[19px]">
            <p>✓ PRE/POST — {lang === "kk" ? "параллельные формы + честная оговорка («не доказательство эффекта»)" : "параллельные формы + честная оговорка («не доказательство эффекта»)"}</p>
            <p>✓ {lang === "kk" ? "демо-класс помечен «демо» везде" : "демо-класс помечен «демо» везде"}</p>
            <p>✓ {lang === "kk" ? "θ-модель калибрована симуляцией (смещение +0.22 против +1.10)" : "θ-модель калибрована симуляцией (смещение +0.22 против +1.10)"}</p>
            <p className="text-[color:var(--ink-faint)] border-t-2 border-dashed pt-2">
              {lang === "kk"
                ? "нет реального пилота в школе — мы это говорим прямо (пилотный протокол 8 недель готов в research/)"
                : "реального пилота в школе нет — мы говорим это прямо (протокол пилота на 8 недель готов в research/)"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const slide10 = S(10)(
    <div className="h-full flex flex-col items-center justify-center text-center gap-5">
      <h2 className="!text-[52px] font-bold">{lang === "kk" ? "Команда и декларация ИИ" : "Команда и декларация ИИ"}</h2>
      <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-8 max-w-[1200px] text-left shadow-[6px_6px_0_var(--ink)]">
        <p className="text-[24px] font-bold mb-2">{lang === "kk" ? "Декларация использования ИИ (п. 6.3)" : "Декларация использования ИИ (п. 6.3)"}</p>
        <ul className="space-y-1.5 text-[21px]">
          <li>• {lang === "kk" ? "исследование / план / дизайн / код: ассистент типа Claude (инструмент), все решения — команды" : "исследование / план / дизайн / код: ассистент типа Claude (инструмент), все решения — команды"}</li>
          <li>• {lang === "kk" ? "контент: ИИ генерирует черновики → валидация схемой → слепое решение → одобрение учителем" : "контент: ИИ генерирует черновики → валидация схемой → слепое решение → одобрение учителем"}</li>
          <li>• {lang === "kk" ? "10 репозиториев конкурентов реверс-инжиниринг: инженерные приёмы задокументированы" : "10 репозиториев конкурентов реверс-инжиниринг: инженерные приёмы задокументированы"}</li>
        </ul>
      </div>
      <p className="text-[22px] text-[color:var(--ink-soft)]">
        {lang === "kk" ? "OqyLab · Один маршрут, восемь вкладок, ноль зависимости от сети на демо" : "OqyLab · Один маршрут, восемь вкладок, ноль зависимости от сети на демо"}
      </p>
      <p className="text-[20px] font-code text-[color:var(--ink-faint)]">
        {d.footer.case} · {d.footer.version} 2.0.0
      </p>
    </div>
  );

  const slides = [slide1, slide2, slide3, slide4, slide5, slide6, slide7, slide8, slide9, slide10];

  // ---------- all-slides print view ----------

  if (allView) {
    return (
      <div className="pb-4">
        <div className="flex items-center justify-between mb-3 no-print">
          <h1 className="font-bold text-xl">{d.pitch.title} · {d.pitch.allSlides}</h1>
          <div className="flex gap-2">
            <Button variant="outline" className="btn-hard bg-card min-h-11" onClick={() => setAllView(false)}>
              {d.common.back}
            </Button>
            <Button className="btn-hard bg-primary text-primary-foreground font-bold min-h-11" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-1.5" aria-hidden /> {d.common.print}
            </Button>
          </div>
        </div>
        <div className="space-y-4">
          {slides.map((s, i) => (
            <div
              key={i}
              className="print-page rounded-xl border-2 border-ink bg-card p-5 min-h-64 relative"
              style={{ transform: "none" }}
            >
              {s}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------- deck view ----------

  return (
    <div className="pb-4 -mx-3 md:-mx-6">
      <div className="flex items-center justify-between px-3 md:px-6 mb-2 no-print">
        <h1 className="font-bold text-xl">{d.pitch.title}</h1>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-code hidden md:inline">{d.pitch.navHint}</span>
          <Button
            variant="outline"
            size="sm"
            className="btn-hard bg-card min-h-11"
            onClick={() => {
              if (document.fullscreenEnabled) {
                if (document.fullscreenElement) void document.exitFullscreen();
                else void document.documentElement.requestFullscreen().catch(() => {});
              }
            }}
            aria-label={d.pitch.fullscreen}
          >
            <Expand className="h-4 w-4" aria-hidden />
          </Button>
          <Button variant="outline" size="sm" className="btn-hard bg-card min-h-11" onClick={() => setAllView(true)}>
            <Printer className="h-4 w-4 mr-1.5" aria-hidden /> {d.pitch.allSlides.split(" ")[0]}
          </Button>
        </div>
      </div>

      <div
        ref={canvasRef}
        className="relative w-full bg-card border-2 border-ink rounded-xl overflow-hidden select-none"
        style={{ height: `${Math.min(1080 * scale, window.innerHeight - 150)}px` }}
        role="region"
        aria-label={`${d.pitch.title} — ${d.pitch.slide} ${slide}`}
      >
        <div
          className="absolute top-0 left-1/2 origin-top"
          style={{
            width: "1920px",
            height: "1080px",
            transform: `translateX(-50%) scale(${scale})`,
          }}
        >
          {slides.map((s, i) => (
            <div key={i} className="absolute inset-0" style={i + 1 === slide ? {} : { display: "none" }}>
              {s}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-center gap-3 mt-3 no-print">
        <Button variant="outline" className="btn-hard bg-card min-h-11" onClick={() => go(slide - 1)} disabled={slide === 1} aria-label="previous">
          <ArrowLeft className="h-4 w-4" aria-hidden />
        </Button>
        <span className="font-code font-bold" aria-live="polite">
          {d.pitch.slide} {slide} {d.pitch.of} {SLIDES}
        </span>
        <Button variant="outline" className="btn-hard bg-card min-h-11" onClick={() => go(slide + 1)} disabled={slide === SLIDES} aria-label="next">
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}
