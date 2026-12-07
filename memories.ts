import { pgTable, text, serial, bigint, timestamp } from "drizzle-orm/pg-core";

export const memoriesTable = pgTable("memories", {
  id: serial("id").primaryKey(),
  chatId: bigint("chat_id", { mode: "number" }).notNull(),
  content: text("content").notNull(),
  type: text("type", {
    enum: ["value", "principle", "goal", "learning", "profile"],
  }).notNull().default("profile"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Memory = typeof memoriesTable.$inferSelect;
