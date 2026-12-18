import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const store = readFileSync(new URL("./conversation-store.ts", import.meta.url), "utf8");
const extraction = readFileSync(new URL("./memory-extraction.ts", import.meta.url), "utf8");

function functionSource(source: string, name: string): string {
  const start = source.indexOf(`export async function ${name}(`);
  assert.ok(start !== -1, `${name} が見つからない`);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    const char = source[i];
    if (char === "{") depth += 1;
    if (char === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`${name} の終わりが見つからない`);
}

test("会話に渡す履歴は loadHistoryRows の直近40件から役割と本文だけを取る", () => {
  const history = functionSource(store, "loadHistory");
  assert.match(history, /loadHistoryRows\(chatId, 40\)/);
  assert.doesNotMatch(
    history,
    /conversationHistoryTable/,
    "loadHistory に問い合わせを書かず、loadHistoryRows を使うこと",
  );
});

test("会話履歴の select は loadHistoryRows に一つだけで、古い順に返す", () => {
  const selects = store.match(/\.from\(conversationHistoryTable\)/g) ?? [];
  assert.equal(
    selects.length,
    1,
    "conversation_history の select をコピーせず、loadHistoryRows を使うこと",
  );

  const rows = functionSource(store, "loadHistoryRows");
  assert.match(rows, /\.from\(conversationHistoryTable\)/);
  assert.match(
    rows,
    /\.orderBy\(desc\(conversationHistoryTable\.createdAt\), desc\(conversationHistoryTable\.id\)\)/,
  );
  assert.match(rows, /\.limit\(limit\)/);
  assert.match(rows, /return rows\.reverse\(\)/);
});

test("記憶の抽出は同じ履歴を12件読む", () => {
  assert.match(extraction, /loadHistoryRows\(chatId, 12\)/);
});
