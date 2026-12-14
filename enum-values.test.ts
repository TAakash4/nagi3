import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

import {
  conversationRoles,
  memoryCandidateStatuses,
  memorySources,
  memoryTypes,
  preferenceSources,
  projectStatuses,
  summaryPeriodTypes,
} from "./enum-values";

const migrationsDir = new URL("./migrations/", import.meta.url);

const constantsByColumn: Record<string, readonly string[]> = {
  "conversation_history.role": conversationRoles,
  "memories.type": memoryTypes,
  "memories.source": memorySources,
  "memory_candidates.type": memoryTypes,
  "memory_candidates.status": memoryCandidateStatuses,
  "preferences.source": preferenceSources,
  "projects.status": projectStatuses,
  "summaries.period_type": summaryPeriodTypes,
};

function readCheckInLists(): Record<string, string[]> {
  const found: Record<string, string[]> = {};
  const files = readdirSync(migrationsDir).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files) {
    let table = "";
    for (const line of readFileSync(new URL(file, migrationsDir), "utf8").split("\n")) {
      table = line.match(/(?:CREATE TABLE IF NOT EXISTS|ALTER TABLE) "(\w+)"/)?.[1] ?? table;
      const check = line.match(/CHECK \("(\w+)" IN \(([^)]*)\)\)/);
      if (check) {
        found[`${table}.${check[1]}`] = [...check[2]!.matchAll(/'([^']*)'/g)].map((m) => m[1]!);
      }
    }
  }
  return found;
}

test("migrations の CHECK (… IN (…)) が enum-values.ts の定数と一致する", () => {
  const fromSql = readCheckInLists();
  for (const [column, constant] of Object.entries(constantsByColumn)) {
    assert.deepEqual(
      fromSql[column],
      [...constant],
      `${column}: migrations/*.sql の CHECK と enum-values.ts がずれている。新しい値は enum-values.ts に足し、新しい migration で CHECK を更新すること`,
    );
  }
});

test("enum-values.ts に未登録の CHECK (… IN (…)) が migrations にない", () => {
  const unregistered = Object.keys(readCheckInLists()).filter((column) => !(column in constantsByColumn));
  assert.deepEqual(
    unregistered,
    [],
    `enum-values.ts に定数を作り、このテストの constantsByColumn に登録すること: ${unregistered.join(", ")}`,
  );
});
