import { memoryCandidateStatuses, memoryTypes, type MemoryType } from "./enum-values";
import { bigint, integer, serial, text, timestamp, pgTable } from "drizzle-orm/pg-core";

export { memoryTypes, type MemoryType };

export const memoryCandidatesTable = pgTable("memory_candidates", {
  id: serial("id").primaryKey(),
  chatId: bigint("chat_id", { mode: "number" }).notNull(),
  type: text("type", { enum: memoryTypes }).notNull(),
  content: text("content").notNull(),
  status: text("status", { enum: memoryCandidateStatuses })
    .notNull()
    .default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  sourceQuote: text("source_quote"),
  sourceMessageId: integer("source_message_id"),
  sourceAt: timestamp("source_at", { withTimezone: true }),
});

export type MemoryCandidate = typeof memoryCandidatesTable.$inferSelect;
