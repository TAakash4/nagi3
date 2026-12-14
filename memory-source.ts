// 記憶の「出所」を扱う関数。DB は使わない（テストしやすくするため）。
import type { ConversationRole, MemoryType } from "./enum-values";

const QUOTE_MAX_LENGTH = 100;

export const MEMORY_LABELS: Record<MemoryType, string> = {
  value: "価値観",
  principle: "原則",
  goal: "目標",
  learning: "学び",
  profile: "プロフィール",
};

export type HistoryRow = {
  id: number;
  role: ConversationRole;
  content: string;
  createdAt: Date;
};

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
