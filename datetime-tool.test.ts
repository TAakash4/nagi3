import assert from "node:assert/strict";
import test from "node:test";

import { formatCurrentDatetime } from "./datetime-tool";

test("世界標準時を日本時間の日付・曜日・時刻にする", () => {
  assert.equal(
    formatCurrentDatetime(new Date("2026-12-12T06:04:00Z")),
    "2026年12月12日(土) 15:04（日本時間）",
  );
});
