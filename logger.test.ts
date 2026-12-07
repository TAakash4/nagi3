import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { describeError } from "./logger";

test("Error は名前とメッセージを返す", () => {
  class FooError extends Error {
    override name = "FooError";
  }
  assert.deepEqual(describeError(new FooError("boom")), { errorType: "FooError", message: "boom" });
});

test("Error 以外は UnknownError と文字列化したメッセージを返す", () => {
  assert.deepEqual(describeError("oops"), { errorType: "UnknownError", message: "oops" });
  assert.deepEqual(describeError(undefined), { errorType: "UnknownError", message: "undefined" });
});

test("エラーの整形は logger.ts の describeError に集約されている", () => {
  const sources = [".", "bot"].flatMap((dir) =>
    readdirSync(dir)
      .filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts") && name !== "logger.ts")
      .map((name) => join(dir, name)),
  );
  const offenders = sources.filter((file) => /instanceof Error \?/.test(readFileSync(file, "utf8")));
  assert.deepEqual(
    offenders,
    [],
    `err instanceof Error ? ... の手書きは禁止。logger.ts の describeError(err) を使うこと: ${offenders.join(", ")}`,
  );
});
