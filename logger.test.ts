import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import pino from "pino";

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

test("OpenAI APIError 形のオブジェクトは status と code を返し、headers と鍵は出さない", () => {
  const secret = "sk-secretvalue123";
  const err = Object.assign(new Error(`Incorrect API key provided: ${secret}`), {
    status: 401,
    code: "invalid_api_key",
    type: "invalid_request_error",
    requestID: "req_abc",
    headers: { authorization: `Bearer ${secret}` },
    error: { message: `Incorrect API key provided: ${secret}` },
  });

  const described = describeError(err);
  assert.deepEqual(described, {
    errorType: "Error",
    message: "Incorrect API key provided: [redacted]",
    status: 401,
    code: "invalid_api_key",
    type: "invalid_request_error",
    requestId: "req_abc",
  });
  assert.equal(describeError({ message: "quota", status: 429, code: "insufficient_quota", request_id: "req_snake" }).status, 429);
  assert.equal(describeError({ message: "quota", status: 429, code: "insufficient_quota", request_id: "req_snake" }).requestId, "req_snake");

  const serialized = JSON.stringify(described);
  assert.equal(serialized.includes("headers"), false);
  assert.equal(serialized.includes(secret), false);
  assert.equal(serialized.includes("Bearer"), false);
  assert.equal(serialized.includes("authorization"), false);

  const lines: string[] = [];
  const log = pino({ level: "error" }, { write(chunk: string) { lines.push(chunk); } });
  log.error(described, "OpenAI API error (text)");
  const parsed = JSON.parse(lines.join("")) as Record<string, unknown>;
  assert.equal(parsed.msg, "OpenAI API error (text)");
  assert.equal(parsed.status, 401);
  assert.equal(parsed.code, "invalid_api_key");
  assert.equal(parsed.message, "Incorrect API key provided: [redacted]");
  assert.equal(parsed.err, undefined);
  assert.equal(JSON.stringify(parsed).includes(secret), false);
  assert.equal(JSON.stringify(parsed).includes("headers"), false);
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
