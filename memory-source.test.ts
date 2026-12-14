import assert from "node:assert/strict";
import test from "node:test";

import {
  findQuoteSource,
  formatCandidateCard,
  formatMemoryLine,
  normalizeQuote,
  type HistoryRow,
} from "./memory-source";

const rows: HistoryRow[] = [
  { id: 1, role: "user", content: "猫が好き", createdAt: new Date("2026-12-04T00:00:00Z") },
  { id: 2, role: "assistant", content: "引っ越したいんだね", createdAt: new Date("2026-12-04T00:01:00Z") },
  { id: 3, role: "user", content: "来年の春までに転職したい", createdAt: new Date("2026-12-05T12:10:00Z") },
  { id: 4, role: "user", content: "やっぱり猫が好き", createdAt: new Date("2026-12-05T12:11:00Z") },
];

test("抜き書きは前後の空白とカギ括弧を外す", () => {
  assert.equal(normalizeQuote("  「転職したい」 \n"), "転職したい");
  assert.equal(normalizeQuote("　『猫が好き』　"), "猫が好き");
});

test("抜き書きは絵文字も1字と数えて100字まで", () => {
  assert.equal(normalizeQuote("🐈".repeat(101)), "🐈".repeat(100));
});

test("文字列以外や空の抜き書きは null", () => {
  for (const value of [undefined, null, 12, "", "   ", "「」"]) {
    assert.equal(normalizeQuote(value), null, String(value));
  }
});

test("本人の発言にある抜き書きは、新しい方の id と日時を返す", () => {
  assert.deepEqual(findQuoteSource(rows, "転職したい"), { id: 3, createdAt: rows[2]!.createdAt });
  assert.deepEqual(findQuoteSource(rows, "猫が好き"), { id: 4, createdAt: rows[3]!.createdAt });
});

test("凪の発言だけにある抜き書きや、作り話は null", () => {
  assert.equal(findQuoteSource(rows, "引っ越したい"), null);
  assert.equal(findQuoteSource(rows, "犬を飼いたい"), null);
  assert.equal(findQuoteSource(rows, ""), null);
});

test("候補カードに根拠と日本時間を出す", () => {
  assert.equal(
    formatCandidateCard({
      type: "goal",
      content: "来年春までに転職したい",
      quote: "来年の春までに転職したい",
      sourceAt: new Date("2026-12-05T12:10:00Z"),
    }),
    "記憶候補\n種類：目標\n内容：来年春までに転職したい\n根拠：「来年の春までに転職したい」（12/5 21:10）",
  );
});

const memory = {
  id: 12,
  type: "goal" as const,
  content: "来年春までに転職したい",
  sourceQuote: "来年の春までに転職したい",
  // 日本時間では 12/6 になる時刻。
  sourceAt: new Date("2026-12-05T15:30:00Z"),
  confirmedAt: new Date("2026-12-07T01:00:00Z"),
};

test("記憶の行に番号と根拠と確認日を日本時間で出す", () => {
  assert.equal(
    formatMemoryLine(memory),
    "#12 目標：来年春までに転職したい\n　根拠「来年の春までに転職したい」 12/6 ／ 確認 12/7",
  );
});

test("根拠の無い記憶は、確認日があっても出所なしにする", () => {
  assert.equal(
    formatMemoryLine({ ...memory, id: 3, type: "profile", content: "猫が好き", sourceQuote: null, sourceAt: null }),
    "#3 プロフィール：猫が好き\n　（出所なし）",
  );
});

test("長い抜き書きは20字で「…」にする", () => {
  const exact = formatMemoryLine({ ...memory, sourceQuote: "あ".repeat(20) });
  const long = formatMemoryLine({ ...memory, sourceQuote: "あ".repeat(21) });
  assert.ok(exact.includes(`「${"あ".repeat(20)}」`));
  assert.ok(long.includes(`「${"あ".repeat(20)}…」`));
});
