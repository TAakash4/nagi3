// 記憶の「出所」を扱う関数。DB は使わない（テストしやすくするため）。
import type { ConversationHistory } from "./conversation-history";
import type { MemoryType } from "./enum-values";

const QUOTE_MAX_LENGTH = 100;
const LIST_QUOTE_LENGTH = 20;

export const MEMORY_LABELS: Record<MemoryType, string> = {
  value: "価値観",
  principle: "原則",
  goal: "目標",
  learning: "学び",
  profile: "プロフィール",
};

// 会話履歴のうち、出所の照合に使う列。テーブルの型から取るので、列の型がずれない。
export type HistoryRow = Pick<ConversationHistory, "id" | "role" | "content" | "createdAt">;

// 前後の空白とカギ括弧を外して100字までにする。使えないものは null。
export function normalizeQuote(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const bare = value.replace(/^[\s「『]+|[\s」』]+$/g, "");
  // Array.from で数えると、絵文字も1字になり途中で割れない。
  const quote = Array.from(bare).slice(0, QUOTE_MAX_LENGTH).join("").trimEnd();
  return quote || null;
}

// 抜き書きがそのまま含まれる本人の発言を、新しい方から探す。rows は古い順。
export function findQuoteSource(
  rows: readonly HistoryRow[],
  quote: string,
): { id: number; createdAt: Date } | null {
  if (!quote) return null;
  const row = [...rows].reverse().find((item) => item.role === "user" && item.content.includes(quote));
  return row ? { id: row.id, createdAt: row.createdAt } : null;
}

function japanParts(date: Date): Record<string, string> {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

export function formatCandidateCard(candidate: {
  type: MemoryType;
  content: string;
  quote: string;
  sourceAt: Date;
}): string {
  const { month, day, hour, minute } = japanParts(candidate.sourceAt);
  return [
    "記憶候補",
    `種類：${MEMORY_LABELS[candidate.type]}`,
    `内容：${candidate.content}`,
    `根拠：「${candidate.quote}」（${month}/${day} ${hour}:${minute}）`,
  ].join("\n");
}

function formatJapanDay(date: Date): string {
  const { month, day } = japanParts(date);
  return `${month}/${day}`;
}

// /memory の1件分。根拠の抜き書きが無い記憶は「出所なし」にする。
export function formatMemoryLine(memory: {
  id: number;
  type: MemoryType;
  content: string;
  sourceQuote: string | null;
  sourceAt: Date | null;
  confirmedAt: Date | null;
}): string {
  const head = `#${memory.id} ${MEMORY_LABELS[memory.type]}：${memory.content}`;
  if (!memory.sourceQuote) return `${head}\n　（出所なし）`;

  const chars = Array.from(memory.sourceQuote);
  const quote = chars.length > LIST_QUOTE_LENGTH
    ? `${chars.slice(0, LIST_QUOTE_LENGTH).join("")}…`
    : memory.sourceQuote;
  const said = memory.sourceAt ? ` ${formatJapanDay(memory.sourceAt)}` : "";
  const confirmed = memory.confirmedAt ? ` ／ 確認 ${formatJapanDay(memory.confirmedAt)}` : "";
  return `${head}\n　根拠「${quote}」${said}${confirmed}`;
}
