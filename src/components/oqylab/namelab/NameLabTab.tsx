"use client";

// ============================================================
// NameLabTab — name research dashboard.
// OFFLINE FIRST: 16 Kazakh names with real etymologies, famous
// bearers, variants, popularity, name day — instant, deterministic
// (diacritics-insensitive + Latin aliases). When the name is in
// the bank, the AI only ENRICHES (mode=extra, hides gracefully).
// When NOT in the bank → AI full lookup (mode=full, zod strings-
// only validation); failure → honest "not found offline" card.
// ============================================================

import { useState } from "react";
import { z } from "zod";
import { useOqyLab } from "@/lib/oqylab/store";
import { t } from "@/lib/oqylab/i18n";
import { tri, type Lang } from "@/lib/oqylab/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BadgeCheck,
  BookMarked,
  CalendarDays,
  Crown,
  Loader2,
  Search,
  Sparkles,
  Star,
  Users2,
} from "lucide-react";

// ---------- name bank ----------

type Popularity = "high" | "mid" | "low";

interface NameRecord {
  name: string;
  meaning: { kk: string; ru: string };
  famous: Array<{ name: string; who: { kk: string; ru: string } }>;
  variants: string[];
  popularity: Popularity;
  nameDay: { kk: string; ru: string };
  aliases?: string[];
}

const NAURYZ: { kk: string; ru: string } = {
  kk: "наурыз (Наурыз мейрамына орай)",
  ru: "март (к празднику Наурыз)",
};

const BANK: NameRecord[] = [
  {
    name: "Абай",
    meaning: { kk: "«көреген, сақ» — ұқыпты да байқампаз", ru: "«внимательный, осторожный» — проницательный" },
    famous: [
      {
        name: "Абай Құнанбайұлы (1845–1904)",
        who: {
          kk: "ұлы ақын, ойшыл — қазақ жазба әдебиетінің негіздеушісі",
          ru: "великий поэт и мыслитель — основоположник казахской письменной литературы",
        },
      },
    ],
    variants: ["Абайхан"],
    popularity: "high",
    nameDay: { kk: "тамыз (Абай күні — 10 тамыз)", ru: "август (день Абая — 10 августа)" },
    aliases: ["abai"],
  },
  {
    name: "Абылай",
    meaning: { kk: "«абыройлы, құрметті» — ел құрметіне ие", ru: "«почётный, уважаемый» — пользующийся уважением народа" },
    famous: [
      {
        name: "Абылай хан (1711–1781)",
        who: {
          kk: "Орта жүз ханы, қазақ жерлерін біріктірген әмірші",
          ru: "хан Среднего жуза, объединитель казахских земель",
        },
      },
    ],
    variants: ["Абылайхан"],
    popularity: "high",
    nameDay: NAURYZ,
    aliases: ["abylai"],
  },
  {
    name: "Айгерім",
    meaning: { kk: "«ай» + сұлулық — айдай сұлу", ru: "«ай» (луна) + красота — прекрасная, как луна" },
    famous: [
      {
        name: "Айгерім (XIX ғасыр)",
        who: {
          kk: "Абайдың сүйікті әйелі — ақын оған өлеңдер арнаған",
          ru: "любимая жена Абая — поэт посвятил ей стихи",
        },
      },
    ],
    variants: ["Айгүл", "Айсұлу"],
    popularity: "high",
    nameDay: NAURYZ,
    aliases: ["aigerim", "айгерим"],
  },
  {
    name: "Аружан",
    meaning: { kk: "«ару» (сұлу) + «жан» — ару жан", ru: "«ару» (красавица) + «жан» (душа) — прекрасная душа" },
    famous: [
      {
        name: "Аружан Саин",
        who: {
          kk: "тележүргізуші, қайырымдылық қозғалысының белсендісі",
          ru: "телеведущая, деятель благотворительного движения",
        },
      },
    ],
    variants: ["Ару"],
    popularity: "high",
    nameDay: NAURYZ,
    aliases: ["aruzhan", "аружан"],
  },
  {
    name: "Дана",
    meaning: { kk: "«дана, данышпан» — ақылды, тәжірибелі", ru: "«мудрая» — разумная, сведущая" },
    famous: [
      {
        name: "Даная (көне грек мифі)",
        who: {
          kk: "грек мифологиясының кейіпкері — үндестігі жақын есім",
          ru: "персонаж древнегреческой мифологии — близкое по звучанию имя",
        },
      },
    ],
    variants: ["Данагүл", "Данара"],
    popularity: "mid",
    nameDay: NAURYZ,
    aliases: ["dana"],
  },
  {
    name: "Дарын",
    meaning: { kk: "«дарын» — табиғи талант, ерекше қабілет", ru: "«дар» — природный талант, особая способность" },
    famous: [
      {
        name: "«Дарын» олимпиадасы",
        who: {
          kk: "дарынды оқушыларға арналған республикалық байқау — есім осылай құрметтеледі",
          ru: "республиканский конкурс для одарённых школьников — имя звучит в его названии",
        },
      },
    ],
    variants: ["Дарынбек"],
    popularity: "mid",
    nameDay: NAURYZ,
    aliases: ["daryn"],
  },
  {
    name: "Ерасыл",
    meaning: { kk: "«ер» (батыр) + «асыл» (қымбат) — асыл батыр", ru: "«ер» (богатырь) + «асыл» (драгоценный) — драгоценный богатырь" },
    famous: [
      {
        name: "Ерасыл",
        who: {
          kk: "XXI ғасырда ұл балаларға қойылатын ең танымал есімдердің бірі",
          ru: "одно из самых популярных имён для мальчиков в XXI веке",
        },
      },
    ],
    variants: ["Ерасылбек"],
    popularity: "high",
    nameDay: NAURYZ,
    aliases: ["erasyl", "ерасил"],
  },
  {
    name: "Жанна",
    meaning: { kk: "французша Jeanne — Иоанна есімінің нұсқасы, «игілік, мәрхімет» мағынасында", ru: "французское Jeanne — вариант имени Иоанна, в значении «благодать»" },
    famous: [
      {
        name: "Жанна д'Арк (1412–1431)",
        who: {
          kk: "Францияның ұлттық батыры — есімнің ең атақты иесі",
          ru: "национальная героиня Франции — самая знаменитая носительница имени",
        },
      },
    ],
    variants: ["Жанель"],
    popularity: "mid",
    nameDay: { kk: "мамыр (Жанна д'Арк күніне орай — 30 мамыр)", ru: "май (к дню Жанны д'Арк — 30 мая)" },
    aliases: ["zhanna"],
  },
  {
    name: "Зарина",
    meaning: { kk: "парсыша «зар» — алтын: «алтындай нұрлы»", ru: "от персидского «зар» — золото: «золотая, лучезарная»" },
    famous: [
      {
        name: "Зарина",
        who: {
          kk: "көне деректерде айтылатын сақ патшайымы — батыл әйел бейнесі",
          ru: "царица саков из древних источников — образ отважной женщины",
        },
      },
    ],
    variants: ["Зария"],
    popularity: "high",
    nameDay: NAURYZ,
    aliases: ["zarina"],
  },
  {
    name: "Қайрат",
    meaning: { kk: "«қайрат» — күш, қуат, жігер", ru: "«кайрат» — сила, энергия, воля" },
    famous: [
      {
        name: "Қайрат Рысқұлбеков (1966–1986)",
        who: { kk: "Желтоқсан көтерілісінің батыры", ru: "герой Желтоксанского восстания 1986 года" },
      },
      {
        name: "Қайрат Нұртас",
        who: { kk: "белгілі әнші, танымал орындаушы", ru: "известный певец, популярный исполнитель" },
      },
    ],
    variants: ["Қайратбек"],
    popularity: "high",
    nameDay: { kk: "желтоқсан (16 желтоқсан — Желтоқсан күні)", ru: "декабрь (16 декабря — день Желтоксана)" },
    aliases: ["kairat", "кайрат"],
  },
  {
    name: "Меруерт",
    meaning: { kk: "«меруерт» — інжу-маржан, асыл тас", ru: "«меруерт» — жемчуг, драгоценный камень" },
    famous: [
      {
        name: "Меруерт",
        who: {
          kk: "қазақ әйел есімдеріндегі ең нәзік «асыл тас» атауларының бірі",
          ru: "одно из самых нежных «драгоценных» женских имён казахского языка",
        },
      },
    ],
    variants: ["Мерует", "Маржан"],
    popularity: "high",
    nameDay: NAURYZ,
    aliases: ["meruert"],
  },
  {
    name: "Нұрсұлтан",
    meaning: { kk: "«нұр» (жарық) + «сұлтан» — нұрлы билеуші", ru: "«нұр» (свет) + «султан» — светлый правитель" },
    famous: [
      {
        name: "Нұрсұлтан Назарбаев",
        who: { kk: "Қазақстанның тұңғыш президенті", ru: "первый президент Казахстана" },
      },
      {
        name: "Нұр-Сұлтан (2019–2022)",
        who: { kk: "ел астанасының бұрынғы атауы", ru: "прежнее название столицы страны" },
      },
    ],
    variants: ["Нұр", "Сұлтан"],
    popularity: "mid",
    nameDay: { kk: "шілде (Астана күні — 6 шілде)", ru: "июль (день столицы — 6 июля)" },
    aliases: ["nursultan", "нурсултан"],
  },
  {
    name: "Сәкен",
    meaning: { kk: "Смағұл есімінің қысқа түрі — Сәкен Сейфуллин есімімен қалыптасты", ru: "краткая форма имени Смагул — закрепилась благодаря Сакену Сейфуллину" },
    famous: [
      {
        name: "Сәкен Сейфуллин (1894–1938)",
        who: { kk: "жазушы, ақын — қазақ әдебиетінің классигі", ru: "писатель и поэт — классик казахской литературы" },
      },
    ],
    variants: ["Смағұл"],
    popularity: "low",
    nameDay: { kk: "қазан (Сәкен Сейфуллин күніне орай — 15 қазан)", ru: "октябрь (к дню Сакена Сейфуллина — 15 октября)" },
    aliases: ["saken", "сакен"],
  },
  {
    name: "Темірлан",
    meaning: { kk: "«темір» — берік, мықты; Әмір Темір есімінің қазақша нұсқасы", ru: "«темір» — железо, крепкий; казахский вариант имени Тимур (Тамерлан)" },
    famous: [
      {
        name: "Әмір Темір (1336–1405)",
        who: { kk: "орта ғасыр әмірі, әйгілі қолбасшы", ru: "средневековый эмир, прославленный полководец" },
      },
    ],
    variants: ["Тимур", "Темір"],
    popularity: "high",
    nameDay: { kk: "сәуір (Әмір Темірдің туған күні — 9 сәуір)", ru: "апрель (день рождения Амира Тимура — 9 апреля)" },
    aliases: ["temirlan", "темирлан"],
  },
  {
    name: "Ұлан",
    meaning: { kk: "«ұлан» — жас жігіт, сарбаз", ru: "«ұлан» — юноша, воин" },
    famous: [
      {
        name: "Улан-Батор",
        who: {
          kk: "Монғолия астанасы — монғолша «ұлан» — «қызыл» дегенді білдіреді",
          ru: "столица Монголии — по-монгольски «улан» значит «красный»",
        },
      },
    ],
    variants: ["Ұланбек"],
    popularity: "mid",
    nameDay: NAURYZ,
    aliases: ["ulan", "улан"],
  },
  {
    name: "Шыңғыс",
    meaning: { kk: "көне түркі «теңіз» сөзінен — «шексіз, ұлы»", ru: "от древнетюркского «теңиз» (море) — «беспредельный, великий»" },
    famous: [
      {
        name: "Шыңғыс хан (XII–XIII ғғ.)",
        who: { kk: "моңғол империясының негіздеушісі", ru: "основатель Монгольской империи" },
      },
      {
        name: "Шыңғыс Айтматов (1928–2008)",
        who: {
          kk: "қырғыз жазушысы, «Ғасырдан да ұзақ күн» романының авторы",
          ru: "киргизский писатель, автор романа «И дольше века длится день»",
        },
      },
    ],
    variants: ["Чингіз"],
    popularity: "high",
    nameDay: { kk: "желтоқсан (Айтматовтың туған күні — 12 желтоқсан)", ru: "декабрь (день рождения Айтматова — 12 декабря)" },
    aliases: ["чингис", "чингиз", "chingis", "genghis", "шынгыс"],
  },
];

// diacritics-insensitive normalization (ә→а, қ→к, …)
const DIACRITICS: Record<string, string> = {
  ә: "а", ғ: "г", қ: "к", ң: "н", ө: "о", ұ: "у", ү: "у", һ: "х", і: "и",
};

function norm(s: string): string {
  return s
    .toLowerCase()
    .split("")
    .map((ch) => DIACRITICS[ch] ?? ch)
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

function buildIndex(): Map<string, NameRecord> {
  const m = new Map<string, NameRecord>();
  for (const rec of BANK) {
    m.set(norm(rec.name), rec);
    for (const a of rec.aliases ?? []) m.set(norm(a), rec);
  }
  return m;
}

const BANK_INDEX = buildIndex();

function lookup(name: string): NameRecord | null {
  return BANK_INDEX.get(norm(name)) ?? null;
}

// ---------- client-side AI shape validation ----------

const extraSchema = z.object({
  extra: z.object({
    kk: z.string().min(1),
    ru: z.string().min(1),
    en: z.string().min(1).optional(),
  }),
});

const fullSchema = z.object({
  record: z.object({
    meaning: z.object({
      kk: z.string().min(1),
      ru: z.string().min(1),
      en: z.string().min(1).optional(),
    }),
    famous: z
      .array(
        z.object({
          name: z.string().min(1),
          who: z.object({
            kk: z.string().min(1),
            ru: z.string().min(1),
            en: z.string().min(1).optional(),
          }),
        })
      )
      .min(1)
      .max(6),
    variants: z.array(z.string().min(1)).max(8),
  }),
});

type ExtraReply = z.infer<typeof extraSchema>;
type FullReply = z.infer<typeof fullSchema>;

async function apiPost<T>(
  url: string,
  body: unknown,
  timeoutMs = 5000
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const json = (await res.json()) as { ok?: boolean; data?: T; error?: string };
    if (json && json.ok === true && json.data !== undefined)
      return { ok: true, data: json.data };
    return { ok: false, error: json?.error ?? "BAD_RESPONSE" };
  } catch {
    return { ok: false, error: "NETWORK" };
  } finally {
    clearTimeout(timer);
  }
}

// ---------- display record (bank or AI) ----------

interface DisplayRecord {
  name: string;
  meaning: { kk: string; ru: string; en?: string };
  famous: Array<{ name: string; who: { kk: string; ru: string; en?: string } }>;
  variants: string[];
  popularity: Popularity | null;
  nameDay: { kk: string; ru: string; en?: string } | null;
  source: "bank" | "ai";
}

/** Pick a localized string with graceful kk/ru fallback for bank records. */
function pick3(
  m: { kk: string; ru: string; en?: string },
  lang: Lang
): string {
  if (lang === "en") return m.en || m.ru || m.kk;
  return m[lang] || m.ru || m.kk;
}

const POP_BAR: Record<Popularity, { width: string; cls: string }> = {
  high: { width: "100%", cls: "bg-success" },
  mid: { width: "55%", cls: "bg-amber-ink" },
  low: { width: "30%", cls: "bg-ink-faint" },
};

const POP_LABEL: Record<Popularity, Record<Lang, string>> = {
  high: { kk: "өте жоғары", ru: "очень высокая", en: "very high" },
  mid: { kk: "орташа", ru: "средняя", en: "medium" },
  low: { kk: "сирек", ru: "редкая", en: "rare" },
};

// ---------- component ----------

const inputCls =
  "w-full rounded-md border-2 border-ink bg-card px-3 py-2.5 text-base min-h-11";

export function NameLabTab() {
  const profile = useOqyLab((s) => s.profile);
  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);

  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [record, setRecord] = useState<DisplayRecord | null>(null);
  const [extra, setExtra] = useState<{ kk: string; ru: string } | null>(null);
  const [extraPending, setExtraPending] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const research = async () => {
    const clean = query.replace(/[^\p{L}\-\s]/gu, "").replace(/\s+/g, " ").trim();
    if (!clean || busy) return;
    setBusy(true);
    setRecord(null);
    setExtra(null);
    setNotFound(false);

    const bankHit = lookup(clean);
    if (bankHit) {
      // instant deterministic dashboard
      setRecord({
        name: bankHit.name,
        meaning: bankHit.meaning,
        famous: bankHit.famous,
        variants: bankHit.variants,
        popularity: bankHit.popularity,
        nameDay: bankHit.nameDay,
        source: "bank",
      });
      setBusy(false);
      // AI enrichment — hides gracefully on failure
      setExtraPending(true);
      const res = await apiPost<ExtraReply>(
        "/api/oqylab/namelab",
        { name: bankHit.name, lang, mode: "extra" },
        5000
      );
      if (res.ok) {
        const parsed = extraSchema.safeParse(res.data);
        if (parsed.success) setExtra(parsed.data.extra);
      }
      setExtraPending(false);
      return;
    }

    // not in bank → AI full lookup (z-ai measured ≈3-6s; the route holds
    // an 8s deadline, the client waits up to 9s — bounded, never hangs)
    const res = await apiPost<FullReply>(
      "/api/oqylab/namelab",
      { name: clean, lang, mode: "full" },
      9000
    );
    if (res.ok) {
      const parsed = fullSchema.safeParse(res.data);
      if (parsed.success) {
        const r = parsed.data.record;
        setRecord({
          name: clean,
          meaning: r.meaning,
          famous: r.famous,
          variants: r.variants,
          popularity: null,
          nameDay: null,
          source: "ai",
        });
        setBusy(false);
        return;
      }
    }
    setNotFound(true);
    setBusy(false);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="pt-2">
        <h2 className="font-bold text-2xl flex items-center gap-2">
          <BookMarked className="h-6 w-6 text-primary" aria-hidden /> {d.namelab.title}
        </h2>
        <p className="text-sm text-muted-foreground mt-1 max-w-2xl">{d.namelab.intro}</p>
      </div>

      {/* search */}
      <Card>
        <CardContent className="space-y-3 py-2">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1">
              <label htmlFor="name-input" className="text-sm font-medium">
                {d.namelab.input}
              </label>
              <input
                id="name-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") research();
                }}
                maxLength={40}
                className={`mt-1 ${inputCls}`}
                placeholder={d.namelab.inputPh}
              />
            </div>
            <button
              onClick={research}
              disabled={!query.trim() || busy}
              className="btn-hard rounded-lg px-5 py-2.5 min-h-11 font-bold text-base bg-primary text-primary-foreground flex items-center justify-center gap-2"
            >
              {busy ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              ) : (
                <Search className="h-5 w-5" aria-hidden />
              )}
              {d.namelab.research}
            </button>
          </div>
          {/* quick suggestions */}
          <div className="flex flex-wrap gap-2">
            {BANK.slice(0, 6).map((r) => (
              <button
                key={r.name}
                onClick={() => {
                  setQuery(r.name);
                }}
                className="rounded-full border-2 border-border bg-paper-deep px-3.5 min-h-11 text-sm font-medium hover:bg-accent transition-colors"
              >
                {r.name}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* honest not-found card */}
      {notFound && (
        <Card className="border-2 border-coral/60">
          <CardContent className="py-4">
            <p className="font-bold text-coral">
              {tri(lang, "Бұл есім офлайн банкте жоқ", "Этого имени нет в офлайн-банке", "This name is not in the offline bank")}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {tri(
                lang,
                "Желі қолжетімді болғанда ИІ зерттеуі қайталанады. Қазір банкте 16 есім бар — үстіндегі ұсыныстарды байқап көр.",
                "Когда появится сеть, ИИ-поиск повторится. Сейчас в банке 16 имён — попробуй подсказки выше.",
                "When the network is available, the AI search will run again. The bank now has 16 names — try the suggestions above."
              )}
            </p>
          </CardContent>
        </Card>
      )}

      {/* dashboard */}
      {record && (
        <>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-xl">{record.name}</h3>
            <span
              className={`text-[10px] font-bold uppercase rounded px-1.5 py-0.5 border ${
                record.source === "ai"
                  ? "text-teal-ink border-teal-ink/50"
                  : "text-amber-ink border-amber-ink/50"
              }`}
            >
              {record.source === "ai" ? d.quizzes.aiBadge : d.quizzes.bankBadge}
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* meaning */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Star className="h-4 w-4 text-amber-ink" aria-hidden /> {d.namelab.meaning}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-read">{pick3(record.meaning, lang)}</p>
              </CardContent>
            </Card>

            {/* stats */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4 text-success" aria-hidden /> {d.namelab.stats}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {record.popularity ? (
                  <div>
                    <p className="text-sm font-medium mb-1.5">{d.namelab.popularity}</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-3 rounded-full bg-paper-deep overflow-hidden" aria-hidden>
                        <div
                          className={`h-full rounded-full ${POP_BAR[record.popularity].cls}`}
                          style={{ width: POP_BAR[record.popularity].width }}
                        />
                      </div>
                      <span className="text-xs font-semibold w-28 text-right">
                        {POP_LABEL[record.popularity][lang]}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {tri(lang, "Статистика банкте жоқ", "Статистики нет в банке", "No statistics in the bank")}
                  </p>
                )}
                {record.nameDay && (
                  <div className="flex items-start gap-2">
                    <CalendarDays className="h-4 w-4 mt-0.5 text-plum" aria-hidden />
                    <p className="text-sm">
                      <span className="font-semibold">{d.namelab.day}: </span>
                      {pick3(record.nameDay, lang)}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* famous */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Crown className="h-4 w-4 text-plum" aria-hidden /> {d.namelab.famous}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {record.famous.map((f) => (
                  <div key={f.name} className="rounded-lg border-2 border-border bg-paper-deep p-3">
                    <p className="font-bold text-sm">{f.name}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">{pick3(f.who, lang)}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* variants */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users2 className="h-4 w-4 text-teal-ink" aria-hidden /> {d.namelab.variants}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {record.variants.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {record.variants.map((v) => (
                      <span
                        key={v}
                        className="rounded-full border-2 border-ink bg-marker-soft px-3 py-1 text-sm font-semibold"
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {tri(lang, "Нұсқалары белгісіз", "Варианты неизвестны", "Variants unknown")}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* AI enrichment */}
          {record.source === "bank" && (
            <Card className="border-2 border-teal-ink/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-teal-ink" aria-hidden /> {d.namelab.aiBadge}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {extraPending ? (
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {d.common.loading}
                  </p>
                ) : extra ? (
                  <p className="text-read">{pick3(extra, lang)}</p>
                ) : (
                  <p className="text-sm text-muted-foreground">{d.namelab.fallbackNote}</p>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
