"use client";

// ============================================================
// PitchTab (W12) — the in-app 10-slide deck on a 1920×1080 canvas
// scaled to viewport. Keyboard (←/→/Home/End/F), wheel (25px +
// 700ms debounce), touch nav, #N deep links, fullscreen, and an
// all-slides print view. Slides 5–6 drive the REAL components
// (scripted student tour + live teacher demo class) — the pitch
// runs the product, not screenshots of it. Static fallback
// (?static=1 or a render error): a pre-rendered summary of the
// demo states replaces the live tour (taza's pattern).
// ============================================================

import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { useOqyLab } from "@/lib/oqylab/store";
import { t, TRAP_NAMES } from "@/lib/oqylab/i18n";
import { tri, type Lang } from "@/lib/oqylab/schema";
import { SKILL_KEYS } from "@/lib/oqylab/engine";
import { generateDemoClass } from "@/lib/oqylab/demo";
import { trapCard, trapPlan, trapTip} from "@/lib/oqylab/traps";
import { POLICY_LABELS } from "@/lib/oqylab/sim";
import { APP_VERSION } from "@/lib/oqylab/version";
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
  Crown,
  Expand,
  Github,
  Linkedin,
  MapPin,
  Plane,
  Printer,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { PitchScriptDialog } from "./PitchScript";

const SLIDES = 10;

// ---------- error boundary for the LIVE slides (static fallback) ----------

class DemoBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

// ---------- fact cards (slide 2) with inline source labels ----------

const FACTS: Array<{ value: string; kk: string; ru: string; en: string; source: string }> = [
  {
    value: "36%",
    kk: "15 жастағылардың небәрі 36%-ы PISA-2025 оқу сауаттылығының базалық деңгейіне жетеді",
    ru: "Лишь 36% 15-летних достигают базового уровня читательской грамотности PISA-2025",
    en: "Only 36% of 15-year-olds reach the baseline reading level in PISA-2025",
    source: "OECD PISA-2025 (KZ)",
  },
  {
    value: "44%",
    kk: "математикадан базалық деңгейге жеткендер — 44%",
    ru: "44% достигают базового уровня по математике",
    en: "44% reach the baseline level in mathematics",
    source: "OECD PISA-2025 (KZ)",
  },
  {
    value: "47%",
    kk: "оқушылардың 47%-ы аптасына кемінде бір рет оқу үшін ЖИ-чатбот қолданады",
    ru: "47% школьников используют ИИ-чатботы для учёбы еженедельно",
    en: "47% of students already use AI chatbots for schoolwork weekly",
    source: "OECD PISA-2025 (KZ)",
  },
  {
    value: "1/3",
    kk: "мектептердің шамамен үштен бірі жоғары жылдамдықты интернетсіз (2024 басы)",
    ru: "примерно треть школ — без высокоскоростного интернета (начало 2024)",
    en: "roughly a third of schools still have no high-speed internet (early 2024)",
    source: "Ministry of Education, 2024",
  },
  {
    value: "< OECD",
    kk: "оқу, математика және жаратылыстану — OECD орташа деңгейінен төмен",
    ru: "чтение, математика и естествознание — ниже среднего по ОЭСР",
    en: "reading, math and science all remain below the OECD average",
    source: "OECD PISA-2025",
  },
];

// ---------- team The Valkyries (slides 1 + 10, Órleu Hack 2026 roster) ----------

const TEAM: Array<{
  name: string;
  nameEn: string;
  initials: string;
  initialsEn: string;
  role: { kk: string; ru: string; en: string };
  city: { kk: string; ru: string; en: string };
  handle?: string;
  captain?: boolean;
}> = [
  { name: "Бахтбек Эмир", nameEn: "Bakhtbek Emir", initials: "БЭ", initialsEn: "BE", role: { kk: "Капитан · Кодер", ru: "Капитан · Кодер", en: "Captain · Coder" }, city: { kk: "Шымкент", ru: "Шымкент", en: "Shymkent" }, handle: "@emixor", captain: true },
  { name: "Далихан Алихан", nameEn: "Dalikhan Alikhan", initials: "ДА", initialsEn: "DA", role: { kk: "Кодер · Дизайнер", ru: "Кодер · Дизайнер", en: "Coder · Designer" }, city: { kk: "Астана", ru: "Астана", en: "Astana" } },
  { name: "Мырзахмет Мардан", nameEn: "Myrzakhmet Mardan", initials: "ММ", initialsEn: "MM", role: { kk: "Кодер · Дизайнер", ru: "Кодер · Дизайнер", en: "Coder · Designer" }, city: { kk: "Астана", ru: "Астана", en: "Astana" } },
];

export function PitchTab() {
  const lang: Lang = useOqyLab((s) => s.profile?.lang) ?? "kk";
  const d = t(lang);
  const [slide, setSlide] = useState(() => {
    if (typeof window !== "undefined") {
      const m = window.location.hash.match(/^#?(\d+)$/);
      if (m) return Math.min(SLIDES, Math.max(1, Number(m[1])));
    }
    return 1;
  });
  const [allView, setAllView] = useState(false);
  // 3-minute speech script dialog (recorded-video pitch)
  const [scriptOpen, setScriptOpen] = useState(false);
  // static fallback: ?static=1 forces the non-live variant (taza pattern)
  const [staticMode] = useState(
    () =>
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("static") === "1"
  );
  const [siteQr, setSiteQr] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  const wheelAcc = useRef(0);
  const wheelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchX = useRef<number | null>(null);
  const offlineState = useOfflineReady();

  // slide-1 QR: the deployment URL (jurors scan → open the product)
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    QRCode.toDataURL(window.location.origin, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 300,
      color: { dark: "#1d2a29", light: "#fffdf8" },
    }).then((url) => {
      if (!cancelled) setSiteQr(url);
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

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
  // (150 matches the container cap below, so the scaled deck never gets clipped)
  useEffect(() => {
    const update = () => {
      const el = canvasRef.current;
      if (!el) return;
      const w = el.parentElement?.clientWidth ?? window.innerWidth;
      const h = window.innerHeight - 150;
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
      if (allView || scriptOpen) return;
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
  }, [slide, go, allView, scriptOpen]);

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
        <span>OqyLab · {d.tagline}</span>
        <span className="font-code">
          {n}/{SLIDES}
        </span>
      </footer>
    </div>
  );

  const h1 = "text-[76px] font-bold leading-tight";
  const h2 = "text-[44px] font-bold mb-6";

  // ---------- static fallback for the live student demo ----------

  const staticDemo = (
    <div className="h-full flex flex-col items-center justify-center gap-4 text-center">
      <Badge className="!text-[20px] px-5 py-2 bg-secondary text-secondary-foreground">
        {d.pitch.staticFallback}
      </Badge>
      <div className="grid grid-cols-5 gap-4 w-full max-w-[1600px]">
        {[
          { t: d.reading.phaseTrace, s: tri(lang, "оқушы сөйлемдерді белгілейді (d2:r3)", "ученик отмечает предложения (d2:r3)", "the student highlights the sentences (d2:r3)") },
          { t: d.reading.phaseAnswer, s: tri(lang, "жауап + сенім 1-3", "ответ + уверенность 1-3", "answer + confidence 1-3") },
          { t: d.reading.phaseProve, s: tri(lang, "«Болжадың» → дәлелде циклі", "«Угадал» → цикл доказательства", "\"Guessed\" → the prove-it loop") },
          { t: tri(lang, "Тұзақ картасы", "Карточка-ловушка", "Trap card"), s: tri(lang, "қате нұсқа → себебі көрсетіледі", "неверный выбор → объясняется причина", "a wrong choice → the reason is shown") },
          { t: d.reading.stampProved, s: tri(lang, "толық дәлел → мөр", "полное доказательство → штамп", "full proof → the stamp") },
        ].map((step, i) => (
          <div key={i} className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-marker-soft px-5 py-6 shadow-[5px_5px_0_var(--ink)]">
            <p className="text-[24px] font-bold">{step.t}</p>
            <p className="text-[18px] text-[color:var(--ink-soft)] mt-2">{step.s}</p>
          </div>
        ))}
      </div>
      <p className="text-[20px] text-[color:var(--ink-faint)]">
        {tri(lang, "Жанды демо — «Оқу» қойындысында, ?static=1 параметрін алып тастаңыз", "Живое демо — во вкладке «Чтение»; уберите ?static=1 из адреса", "Live demo — in the \"Reading\" tab; remove ?static=1 from the URL")}
      </p>
    </div>
  );

  // ---------- slide content ----------

  const slide1 = S(1)(
    <div className="flex flex-col items-center justify-center h-full text-center gap-5">
      <div className="flex items-center gap-10">
        <img src="/icon.svg" alt="" className="w-[120px] h-[120px]" />
        {siteQr && (
          <div className="bg-white rounded-xl border-[3px] border-[color:var(--ink)] p-3">
            <img src={siteQr} alt="QR" className="w-[150px] h-[150px]" />
            <p className="text-[14px] font-bold text-[#1d2a29] mt-1 font-code">
              {tri(lang, "сканерле → қосымша ашылады", "отсканируй → открой продукт", "scan → open the product")}
            </p>
          </div>
        )}
      </div>
      <h1 className={h1}>OqyLab</h1>
      <p className="text-[42px] font-semibold text-[color:var(--teal-ink)]">
        {d.tagline}
      </p>
      <p className="text-[28px] text-[color:var(--ink-soft)] max-w-[1100px]">
        {tri(lang, "7–9 сынып: функциональды оқу сауаттылығы · дәлел механикасы · ЖИ · офлайн-бірінші", "7–9 класс: функциональная читательская грамотность · механика доказательств · ИИ · офлайн-первый", "Grades 7–9: functional reading literacy · the evidence machine · AI · offline-first")}
      </p>
      <span className="stamp-proved !text-[64px]">{d.reading.stampProved}</span>
      <Badge className="!text-[24px] px-6 py-2 bg-secondary text-secondary-foreground">
        {lang === "en"
          ? "WAICY 2026 · AI Showcase Track"
          : `Órleu Hack 2026 · ${tri(lang, "Кейс 3: Білім", "Кейс 3: Образование", "Case 3: Education")}`}
      </Badge>
      <p className="text-[26px] font-bold flex items-center gap-2.5 text-[color:var(--ink-soft)]">
        <Crown className="w-7 h-7 text-[color:var(--stamp)]" aria-hidden />
        {tri(lang, "The Valkyries · Бахтбек Эмир · Далихан Алихан · Мырзахмет Мардан", "The Valkyries · Бахтбек Эмир · Далихан Алихан · Мырзахмет Мардан", "The Valkyries · Bakhtbek Emir · Dalikhan Alikhan · Myrzakhmet Mardan")}
      </p>
    </div>
  );

  const slide2 = S(2)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>
        {tri(lang, "Мәселе: оқу түсінуден қалды", "Проблема: чтение перестало быть пониманием", "The problem: reading is no longer understanding")}
      </h2>
      <div className="grid grid-cols-5 gap-5 flex-1 items-stretch">
        {FACTS.map((f) => (
          <div
            key={f.value}
            className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-5 flex flex-col shadow-[6px_6px_0_var(--ink)]"
          >
            <p className="font-code font-bold text-[64px] text-[color:var(--coral)] leading-none">{f.value}</p>
            <p className="text-[22px] mt-3 leading-snug flex-1">{tri(lang, f.kk, f.ru, f.en)}</p>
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
      <h2 className={h2}>{tri(lang, "Бұл неге шешілмейді", "Почему это не решено", "Why it hasn't been solved")}</h2>
      <div className="grid grid-cols-2 gap-10 flex-1">
        <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-8 relative shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[26px] font-bold mb-4">
            {tri(lang, "«Кәдімгі тест» бүгін", "«Обычный тест» сегодня", "\"A regular test\" today")}
          </p>
          <div className="space-y-3 text-[24px]">
            <p>✓ {tri(lang, "Сұрақ → 4 нұсқа → ұпай", "Вопрос → 4 варианта → балл", "Question → 4 options → a score")}</p>
            <p>✓ {tri(lang, "Болжадың ба? Ұпай солай", "Угадал? Балл тот же", "Guessed? Same score")}</p>
            <p>✓ {tri(lang, "Интернет әрқашан керек", "Интернет нужен всегда", "Internet is always required")}</p>
          </div>
          <span className="hand-note !text-[40px] absolute right-10 bottom-24 rotate-[-8deg] text-[color:var(--stamp)]">
            {tri(lang, "ал неге? болжадың ба?", "а почему? угадал?", "but why? did you guess?")}
          </span>
          <span className="hand-note !text-[34px] absolute left-16 bottom-8 rotate-[4deg]">
            {tri(lang, "мәтіннің қай жерінде??", "где в тексте??", "where in the text??")}
          </span>
        </div>
        <table className="text-[22px] self-start w-full border-separate border-spacing-y-2">
          <thead>
            <tr className="text-left text-[color:var(--ink-faint)]">
              <th />
              <th>{tri(lang, "Кәдімгі тест", "Обычный тест", "Regular test")}</th>
              <th>{tri(lang, "Онлайн-курстар", "Онлайн-курсы", "Online courses")}</th>
              <th className="text-[color:var(--primary)]">OqyLab</th>
            </tr>
          </thead>
          <tbody className="font-semibold">
            {[
              [tri(lang, "Жауаптың дәлелі", "Доказательство ответа", "Proof for the answer"), "—", "—", "✓"],
              [tri(lang, "«Болжады» мен «түсінді» айырады", "Различает «угадал» и «понял»", "Tells \"guessed\" from \"understood\""), "—", tri(lang, "жартылай", "частично", "partly"), "✓"],
              [tri(lang, "Желісіз жұмыс істейді", "Работает без сети", "Works offline"), tri(lang, "✓ (қағаз)", "✓ (бумага)", "✓ (paper)"), "—", "✓"],
              [tri(lang, "Бейімді күрделік", "Адаптивная сложность", "Adaptive difficulty"), "—", "—", "✓"],
              [tri(lang, "Мұғалім тұзақтарды көреді", "Учитель видит ловушки", "The teacher sees the traps"), "—", "—", "✓"],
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
      <h2 className={h2}>{tri(lang, "Шешім: дәлел машинасы", "Решение: машина доказательств", "The solution: the evidence machine")}</h2>
      <div className="flex items-center justify-center gap-6 my-4">
        {[
          { t: d.reading.phaseTrace, s: tri(lang, "дәлел-сөйлемдерді белгіле", "отметь предложения-доказательства", "highlight the evidence sentences") },
          { t: d.reading.phaseAnswer, s: tri(lang, "жауап + сенімді таңда", "выбери ответ + уверенность", "choose the answer + confidence") },
          { t: d.reading.phaseReason, s: tri(lang, "неге екенін түсіндір", "объясни, почему", "explain why") },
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
        {tri(lang, "жауап дұрыс, дәлел жоқ → «дәлелде»-циклі міндетті; қате → нұсқа өшеді, жауап ашылмайды", "ответ верный без доказательства → принудительный цикл «докажи»; неверный → вариант отключается, ответ не раскрывается", "a correct answer without proof → a mandatory \"prove it\" loop; a wrong one → the option is disabled and the answer is not revealed")}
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
        {tri(lang, "әр жолдама −1 ұпай · θ-модельді тек бірінші әрекет қоректендіреді", "каждая подсказка −1 очко · только первая попытка питает θ-модель", "each hint −1 point · only the first attempt feeds the θ model")}
      </p>
    </div>
  );

  const slide5 = S(5)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>
        <span className="text-[color:var(--primary)]">{d.pitch.live}</span>
      </h2>
      <p className="text-[24px] mb-2 text-[color:var(--ink-soft)]">
        {tri(lang, "Бұл скриншот емес — тренажёрдің нағыз компоненттері жұмыс істеп тұр: «Демо-саяхатты бастау» түймесін бас.", "Это не скриншот — работают настоящие компоненты тренажёра: нажми «Начать демо-тур».", "This is not a screenshot — the trainer's real components are running: press \"Start demo tour\".")}
      </p>
      <div
        className="flex-1 min-h-0 overflow-y-auto oqy-scroll rounded-2xl border-[3px] border-[color:var(--ink)] bg-card/60 p-4"
        style={{ zoom: `${Math.max(0.75, scale * 2.2)}` }}
      >
        {staticMode ? (
          staticDemo
        ) : (
          <DemoBoundary fallback={staticDemo}>
            <OfflineDemo onClose={() => {}} />
          </DemoBoundary>
        )}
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
            {d.teacher.heatLegend} · 12 {tri(lang, "демо-оқушы (детерминді)", "демо-учеников (детерминированные)", "demo students (deterministic)")}
          </p>
        </div>
        <div className="rounded-2xl border-[3px] border-[color:var(--coral)] bg-card p-5 shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[24px] font-bold mb-3">
            {d.teacher.trapRanking}: {topTrap ? TRAP_NAMES[topTrap[0]]?.[lang] : "—"}
          </p>
          {topTrap && trapCard(topTrap[0]) && (
            <>
              <p className="text-[19px]">{trapCard(topTrap[0])!.why[lang] ?? trapCard(topTrap[0])!.why.ru}</p>
              <p className="text-[19px] mt-3 font-semibold">
                {tri(lang, "Оқушыға кеңес:", "Совет ученику:", "Tip for the student:")} {trapTip(topTrap[0], lang)}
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
              <p className="text-[18px] font-semibold">{trapPlan(topTrap[0], lang).intro}</p>
              <ol className="list-decimal pl-6 mt-2 space-y-1.5 text-[17px]">
                {trapPlan(topTrap[0], lang).steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
              <p className="text-[18px] mt-2 font-semibold">{trapPlan(topTrap[0], lang).close}</p>
              <p className="text-[15px] mt-3 text-[color:var(--ink-faint)]">
                {tri(lang, "+ банкіден басып шығаратын мини-лист (1 басу)", "+ печатный мини-лист из банка (1 клик)", "+ a printable mini-sheet from the bank (1 click)")}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );

  const slide7 = S(7)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>{tri(lang, "Офлайн — өлшенді, уәде емес", "Офлайн — измерено, не обещано", "Offline — measured, not promised")}</h2>
      <div className="grid grid-cols-3 gap-8 flex-1 items-center">
        <div className="text-center rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-8 shadow-[6px_6px_0_var(--ink)]">
          <p className="font-code font-bold text-[110px] leading-none text-[color:var(--primary)]">
            {sizeData.gzipKb ?? "—"}
          </p>
          <p className="text-[26px] font-semibold mt-2">KB gzip</p>
          <p className="text-[18px] text-[color:var(--ink-faint)] mt-1">
            {tri(lang, "қосымшаның салмағы — жинақтау кезінде өлшенді", "вес приложения — измерено при сборке", "app weight — measured at build time")} · {sizeData.files ?? 0} files
          </p>
        </div>
        <div className="text-center rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-8 shadow-[6px_6px_0_var(--ink)]">
          <Plane className="w-[90px] h-[90px] mx-auto" aria-hidden />
          <p className="text-[26px] font-bold mt-3">
            {offlineState === "ready" ? d.offlineReady : d.offlineNotReady}
          </p>
          <p className="text-[18px] text-[color:var(--ink-soft)] mt-2">
            {tri(lang, "белгі SW белсенді ЖӘНЕ қабық CacheStorage-де нақты тексерілгенде ғана пайда болады — дәл қазір, осы слайдта", "значок появляется только когда SW активен И оболочка проверена в CacheStorage — прямо сейчас, на этом слайде", "the badge appears only when the SW is active AND the shell is verified in CacheStorage — right now, on this slide")}
          </p>
        </div>
        <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-8 shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[24px] font-bold mb-3">{d.install.airplane}</p>
          <ol className="list-decimal pl-6 space-y-2 text-[20px]">
            <li>{tri(lang, "Қосымшаны бір рет аш", "Открой приложение один раз", "Open the app once")}</li>
            <li>{tri(lang, "Ұшақ режимін қос", "Включи авиарежим", "Turn on airplane mode")}</li>
            <li>{tri(lang, "Жаңарт — тренажёр толық жұмыс істейді", "Обнови — тренажёр работает полностью", "Reload — the trainer keeps working in full")}</li>
          </ol>
          <p className="text-[17px] mt-4 text-[color:var(--ink-faint)] font-code">
            ?demo=offline — {tri(lang, "жазылған сессия, демо желіге тәуелді емес", "записанная сессия, демо не зависит от сети", "a recorded session — the demo does not depend on the network")}
          </p>
        </div>
      </div>
    </div>
  );

  const slide8 = S(8)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>{tri(lang, "Технологиялар және қауіпсіздік", "Технологии и безопасность", "Technology and safety")}</h2>
      <div className="grid grid-cols-2 gap-10 flex-1">
        <div className="flex flex-col justify-center gap-3 text-[22px]">
          {[
            ["PWA (React 19 + Next 16)", tri(lang, "офлайн-бірінші, кэш-шелектері, өлшенетін салмақ", "офлайн-первый, кэш-бакеты, измеримый вес", "offline-first, cache buckets, a measurable weight")],
            ["Next API ⇄ Prisma (SQLite)", tri(lang, "сыныптар, синхрондау, мәтіндер банкі", "классы, синхронизация, банк текстов", "classes, sync, the text bank")],
            ["z-ai SDK (сервер)", tri(lang, "жолдамалар, соқыр шешім, генератор, тұжырымдар", "подсказки, слепое решение, генератор, выводы", "hints, blind review, the generator, insights")],
            ["IRT/BKT-модель θ", tri(lang, "дәлелдік қақпа 25%, 500-оқушылық симуляция", "доказательный гейт 25%, 500-студентная симуляция", "a 25% evidence gate, a 500-student simulation")],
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
            {tri(lang, "Қауіпсіздік және адалдық", "Безопасность и честность", "Safety and integrity")}
          </p>
          <ul className="space-y-2.5 text-[21px]">
            <li>✓ {tri(lang, "оқушы аттары ешқашан ЖИ-ға кетпейді (тек тапсырма мәтіндері)", "имена учеников никогда не уходят в ИИ (только тексты задач)", "student names never go to the AI (only task texts)")}</li>
            <li>✓ {tri(lang, "zod-схема + 2 автоповтор + қателер таксономиясы", "zod-схема + 2 автоповтора + таксономия ошибок", "zod schema + 2 retries + an error taxonomy")}</li>
            <li>✓ {tri(lang, "ағаштатөзгіш: жолдамалар серверде тексеріледі (нұсқа/№, жауап сөздері, стем-үлесі)", "утечкостоп: подсказки проверяются сервером (вариант/№, слова ответа, стем-доля)", "leak-stopper: hints are verified server-side (option/№, answer words, stem share)")}</li>
            <li>✓ {tri(lang, "жариялау — мұғалім тексергеннен кейін ғана", "публикация только после проверки учителем", "published only after the teacher's review")}</li>
            <li>✓ {tri(lang, "QR/кодтар тек инициал+код тасиды, толық ат емес", "QR/коды несут только инициалы+код, не ФИО", "QR codes carry only initials + a code, never full names")}</li>
            <li>✓ {tri(lang, "промпт-инъекция: оқушы жауабы — дерек, нұсқау емес", "инъекции промптов: ответ ученика — данные, не инструкции", "prompt injection: a student's answer is data, not instructions")}</li>
          </ul>
        </div>
      </div>
    </div>
  );

  const slide9 = S(9)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>{tri(lang, "Сапа дәлелдері — сандар, сөз емес", "Доказательства качества — числа, не слова", "Quality evidence — numbers, not words")}</h2>
      <div className="grid grid-cols-3 gap-8 flex-1">
        <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-6 shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[24px] font-bold mb-2">{tri(lang, "Контент банкі", "Банк контента", "Content bank")}</p>
          <div className="space-y-2 text-[20px] font-code">
            <p>✓ {tri(lang, "zod-схема: 14/14 пакет", "zod-схема: 14/14 пакетов", "zod schema: 14/14 packs")}</p>
            <p>✓ {tri(lang, "жауап позициялары теңгерілген", "позиции ответов сбалансированы", "answer positions are balanced")}</p>
            <p>
              ✓ length-cue: ≤35% ({qaData?.lengthCue ? Math.max(
                Math.round((qaData.lengthCue.longest / Math.max(1, qaData.lengthCue.totalChoice)) * 100),
                Math.round((qaData.lengthCue.shortest / Math.max(1, qaData.lengthCue.totalChoice)) * 100)
              ) : "—"}% max)
            </p>
            <p>✓ {tri(lang, "соқыр шешім — ЖИ-мәтіндерді жариялау қақпасы", "слепое решение — ворота публикации ИИ-текстов", "blind review — the publication gate for AI texts")}</p>
          </div>
        </div>
        <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-6 shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[24px] font-bold mb-2">
            {tri(lang, "500 оқушы × 40 сұрақ симуляциясы", "Симуляция 500 учеников × 40 вопросов", "A simulation of 500 students × 40 questions")}
          </p>
          <div className="space-y-1.5 text-[19px] font-code">
            {simData.results?.map((r: { policy: string; mae: number; masteredShare: number }) => (
              <p key={r.policy} className={r.policy === "adaptive_evidence" ? "font-bold text-[color:var(--primary)]" : "text-[color:var(--ink-soft)]"}>
                {POLICY_LABELS[r.policy as keyof typeof POLICY_LABELS]?.[lang] ?? r.policy}: MAE {r.mae.toFixed(3)} · {(r.masteredShare * 100).toFixed(1)}%
              </p>
            ))}
          </div>
          <p className="text-[17px] mt-3 text-[color:var(--ink-faint)]">
            {tri(lang, "детерминді сид; қайта есептеу: bun run sim", "детерминированный сид; пересчитать: bun run sim", "deterministic seed; recompute: bun run sim")}
          </p>
        </div>
        <div className="rounded-2xl border-[3px] border-[color:var(--ink)] bg-card p-6 shadow-[6px_6px_0_var(--ink)]">
          <p className="text-[24px] font-bold mb-2">{tri(lang, "Өлшеу адалдығы", "Честность измерений", "Measurement integrity")}</p>
          <div className="space-y-2 text-[19px]">
            <p>✓ PRE/POST — {tri(lang, "параллель нұсқалар + адал ескерту («әсердің дәлелі емес»)", "параллельные формы + честная оговорка («не доказательство эффекта»)", "parallel forms + an honest caveat (\"not proof of impact\")")}</p>
            <p>✓ {tri(lang, "демо-сынып бар жерде «демо» деп белгіленген", "демо-класс помечен «демо» везде", "the demo class is labeled \"demo\" everywhere")}</p>
            <p>✓ {tri(lang, "θ-модель симуляциямен калибрленді (+0.22 смещение, +1.10-ға қарсы)", "θ-модель калибрована симуляцией (смещение +0.22 против +1.10)", "the θ model is calibrated by simulation (bias +0.22 vs +1.10)")}</p>
            <p className="text-[color:var(--ink-faint)] border-t-2 border-dashed pt-2">
              {tri(lang, "мектепте нақты пилот жоқ — біз бұны тікелей айтамыз (research/ ішінде 8-апталық пилот хаттамасы дайын)", "реального пилота в школе нет — мы говорим это прямо (протокол пилота на 8 недель готов в research/)", "there is no real school pilot yet — we say so plainly (an 8-week pilot protocol is ready in research/)")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const slide10 = S(10)(
    <div className="h-full flex flex-col">
      <h2 className={h2}>{tri(lang, "Команда «The Valkyries»", "Команда «The Valkyries»", "Team «The Valkyries»")}</h2>
      <div className="grid grid-cols-3 gap-6 flex-1">
        {TEAM.map((m) => (
          <div
            key={m.name}
            className={`relative rounded-2xl border-[3px] bg-card p-6 text-center shadow-[6px_6px_0_var(--ink)] flex flex-col items-center justify-center ${
              m.captain ? "border-[color:var(--primary)]" : "border-[color:var(--ink)]"
            }`}
          >
            {m.captain && (
              <span className="absolute -top-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-lg border-2 border-[color:var(--ink)] bg-primary text-primary-foreground px-3 py-1 text-[17px] font-bold whitespace-nowrap shadow-[3px_3px_0_var(--ink)]">
                <Crown className="w-4 h-4" aria-hidden />
                {tri(lang, "Капитан", "Капитан", "Captain")}
              </span>
            )}
            <div className="w-[104px] h-[104px] mt-2 rounded-full border-[3px] border-[color:var(--ink)] bg-marker-soft flex items-center justify-center text-[44px] font-bold shadow-[4px_4px_0_var(--ink)]">
              {tri(lang, m.initials, m.initials, m.initialsEn)}
            </div>
            <p className="text-[30px] font-bold mt-4 leading-tight">{tri(lang, m.name, m.name, m.nameEn)}</p>
            <p className="text-[22px] font-semibold text-[color:var(--teal-ink)] mt-1.5">{tri(lang, m.role.kk, m.role.ru, m.role.en)}</p>
            <p className="text-[19px] text-[color:var(--ink-soft)] mt-1.5 flex items-center gap-1.5">
              <MapPin className="w-5 h-5" aria-hidden />
              {tri(lang, `${m.city.kk} қ.`, `г. ${m.city.ru}`, m.city.en)}
            </p>
            {m.handle && (
              <p className="font-code text-[17px] mt-2.5 flex items-center gap-2 text-[color:var(--ink-faint)]">
                <a
                  href="https://github.com/emixor"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[color:var(--ink)] underline decoration-dotted"
                >
                  <Github className="w-4 h-4" aria-hidden /> GitHub
                </a>
                <span>·</span>
                <a
                  href="https://linkedin.com/in/emixor"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[color:var(--ink)] underline decoration-dotted"
                >
                  <Linkedin className="w-4 h-4" aria-hidden /> LinkedIn
                </a>
                <span>·</span> {m.handle}
              </p>
            )}
          </div>
        ))}
      </div>
      {/* compact AI-use declaration (п. 6.3) */}
      <div className="rounded-xl border-2 border-dashed border-[color:var(--ink)] bg-card/70 px-5 py-3 mt-5">
        <p className="text-[17px] leading-snug">
          <span className="font-bold">
            {tri(lang, "ЖИ пайдалану декларациясы (6.3-т.): ", "Декларация использования ИИ (п. 6.3): ", "AI use declaration (clause 6.3): ")}
          </span>
          {tri(lang, "зерттеу / жоспар / дизайн / код — ИИ-ассистент құралымен, барлық шешім команданың; контент — ЖИ жобалайды → схемамен валидация → соқыр шешім → мұғалім мақұлдауы.", "исследование / план / дизайн / код — с ИИ-ассистентом (как инструментом), все решения за командой; контент — ИИ генерирует черновики → валидация схемой → слепое решение → одобрение учителем.", "research / planning / design / code — with an AI assistant (as a tool), every decision stays with the team; content — the AI drafts it → schema validation → blind review → teacher approval.")}
        </p>
      </div>
      <p className="text-center text-[19px] mt-3 text-[color:var(--ink-soft)]">
        {d.footer.case} · {d.footer.version} {APP_VERSION}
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
            className="btn-hard bg-card min-h-11 font-semibold"
            onClick={() => setScriptOpen(true)}
          >
            <ScrollText className="h-4 w-4 mr-1.5" aria-hidden /> {d.pitch.script}
          </Button>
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

      {/* 3:00 speech script for the recorded video pitch */}
      <PitchScriptDialog open={scriptOpen} onOpenChange={setScriptOpen} />
    </div>
  );
}
