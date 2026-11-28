import type { Bi, Lang } from "./schema";

// ============================================================
// OqyLab methodist desk — the human-in-the-loop queue. AI drafts
// packs (method "ai"), a methodist reviews and approves. Nothing
// reaches a printer or a child before a human pressed "принять":
// the print gate is closed by design (METHODIST_STRINGS.rule).
// ============================================================

export interface MethodistEntry2 {
  packId: string;
  title: Bi;
  status: "pending" | "approved";
  note: Bi;
  method: "ai" | "ai+human";
}

/** Two pending AI drafts (demo seed) — both await a human. */
export const METHODIST_SEED: MethodistEntry2[] = [
  {
    packId: "draft-bus-astana",
    title: {
      kk: "Астана автобусы: жаңа қысқы кесте (ИИ-драфт)",
      ru: "Автобус Астаны: новое зимнее расписание (ИИ-черновик)",
    },
    status: "pending",
    note: {
      kk: "Мәтін құрастырылды, редактор тексеруін күтуде",
      ru: "Черновик по правилам, ждёт проверки методиста",
    },
    method: "ai",
  },
  {
    packId: "draft-coal-price",
    title: {
      kk: "Көмір бағасы: наурыз есебі (ИИ-драфт)",
      ru: "Цена угля: расчёт на март (ИИ-черновик)",
    },
    status: "pending",
    note: {
      kk: "Мәтін құрастырылды, редактор тексеруін күтуде",
      ru: "Черновик по правилам, ждёт проверки методиста",
    },
    method: "ai",
  },
];

// ---------- strings ----------

export const METHODIST_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Методист үстелі",
    subtitle: "адам шеңберде: ИИ жазады — методист қабылдайды",
    pending: "күтуде",
    approved: "методист қабылдады",
    queue: "кезек",
    empty: "кезек бос",
    rule: "адам қабылдамаса — басып шығаруға тыйым",
  },
  ru: {
    title: "Стол методиста",
    subtitle: "человек в петле: ИИ черновит — методист принимает",
    pending: "ожидает",
    approved: "принято методистом",
    queue: "очередь",
    empty: "очередь пуста",
    rule: "без принятия человеком — печать запрещена",
  },
  en: {
    title: "Methodologist desk",
    subtitle: "human in the loop: AI drafts — the methodologist approves",
    pending: "pending",
    approved: "approved by the methodologist",
    queue: "queue",
    empty: "queue is empty",
    rule: "without human approval — printing is blocked",
  },
};
