import { pgTable, text, serial, bigint, integer, timestamp } from "drizzle-orm/pg-core";
import { memorySources, memoryTypes } from "./enum-values";

export const memoriesTable = pgTable("memories", {
  id: serial("id").primaryKey(),
  chatId: bigint("chat_id", { mode: "number" }).notNull(),
  content: text("content").notNull(),
  type: text("type", { enum: memoryTypes }).notNull().default("profile"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  source: text("source", { enum: memorySources }).notNull().default("legacy"),
  sourceQuote: text("source_quote"),
  // conversation_history の id。/clear で消えるので外部キーにしない。
  sourceMessageId: integer("source_message_id"),
  sourceAt: timestamp("source_at", { withTimezone: true }),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
});

export type Memory = typeof memoriesTable.$inferSelect;
