import { and, desc, eq } from "drizzle-orm";

import {
  conversationHistoryTable,
  db,
  memoriesTable,
  memoryCandidatesTable,
  preferencesTable,
  projectsTable,
} from "../db";
import type { ConversationRole } from "../enum-values";
import type { Memory } from "../memories";
import type { HistoryRow } from "../memory-source";

export async function loadHistory(
  chatId: number,
): Promise<Array<{ role: ConversationRole; content: string }>> {
  const rows = await db
    .select()
    .from(conversationHistoryTable)
    .where(eq(conversationHistoryTable.chatId, chatId))
    .orderBy(desc(conversationHistoryTable.createdAt))
    .limit(40);
  return rows.reverse().map((r) => ({ role: r.role, content: r.content }));
}

// 根拠の発言を指せるように、id と日時も返す。古い順。
export async function loadHistoryRows(chatId: number, limit: number): Promise<HistoryRow[]> {
  const rows = await db
    .select()
    .from(conversationHistoryTable)
    .where(eq(conversationHistoryTable.chatId, chatId))
    .orderBy(desc(conversationHistoryTable.createdAt), desc(conversationHistoryTable.id))
    .limit(limit);
  return rows.reverse();
}

export async function appendMessage(
  chatId: number,
  role: ConversationRole,
  content: string,
): Promise<number> {
  const [message] = await db.insert(conversationHistoryTable).values({ chatId, role, content }).returning({
    id: conversationHistoryTable.id,
  });
  if (!message) throw new Error("Failed to save conversation message");
  return message.id;
}

export async function clearHistory(chatId: number): Promise<void> {
  // 消える会話を指す id だけ外す。抜き書きと日時は記憶に残す。
  await db.transaction(async (tx) => {
    await tx.update(memoriesTable).set({ sourceMessageId: null })
      .where(eq(memoriesTable.chatId, chatId));
    await tx.update(memoryCandidatesTable).set({ sourceMessageId: null })
      .where(eq(memoryCandidatesTable.chatId, chatId));
    await tx.delete(conversationHistoryTable).where(eq(conversationHistoryTable.chatId, chatId));
  });
}

export async function loadMemoryRows(chatId: number): Promise<Memory[]> {
  return db
    .select()
    .from(memoriesTable)
    .where(eq(memoriesTable.chatId, chatId))
    .orderBy(desc(memoriesTable.createdAt));
}

export async function loadMemories(chatId: number): Promise<string[]> {
  const rows = await loadMemoryRows(chatId);
  return rows.map((r) => r.content);
}

export async function loadPreferences(chatId: number): Promise<Array<{ key: string; value: string }>> {
  return db.select({ key: preferencesTable.key, value: preferencesTable.value })
    .from(preferencesTable)
    .where(and(eq(preferencesTable.chatId, chatId), eq(preferencesTable.enabled, true)))
    .orderBy(preferencesTable.key);
}

export async function loadProjects(chatId: number) {
  return db.select().from(projectsTable).where(and(
    eq(projectsTable.chatId, chatId),
    eq(projectsTable.status, "active"),
  )).orderBy(desc(projectsTable.updatedAt));
}

export function japanDate(date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
