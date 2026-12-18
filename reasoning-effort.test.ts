import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { relative, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  chatCompletionsReasoning,
  parseReasoningEffort,
  reasoningEfforts,
} from "./reasoning-effort";

const root = fileURLToPath(new URL(".", import.meta.url));

function listTypeScriptSources(): string[] {
  const files: string[] = [];
  for (const directory of [root, join(root, "bot")]) {
    for (const name of readdirSync(directory)) {
      if (!name.endsWith(".ts")) continue;
      if (name === "reasoning-effort.ts" || name === "reasoning-effort.test.ts") continue;
      files.push(join(directory, name));
    }
  }
  return files.sort();
}

test("未設定の推論の強さはリクエストに reasoning_effort を付けない", () => {
  for (const raw of [undefined, "", "   "]) {
    assert.equal(parseReasoningEffort("LLM_REASONING_EFFORT", raw), undefined);
  }

  const request = {
    model: "gpt-4o-mini",
    ...chatCompletionsReasoning(parseReasoningEffort("LLM_REASONING_EFFORT", "   ")),
  };
  assert.equal("reasoning_effort" in request, false);
  assert.deepEqual(request, { model: "gpt-4o-mini" });
});

test("none を含む受け付ける強さは reasoning_effort として送る", () => {
  for (const effort of reasoningEfforts) {
    assert.equal(parseReasoningEffort("LLM_REASONING_EFFORT", `  ${effort}  `), effort);
    const request = { model: "gpt-6-luna", ...chatCompletionsReasoning(effort) };
    assert.deepEqual(request, { model: "gpt-6-luna", reasoning_effort: effort });
  }
});

test("知らない推論の強さは環境変数名つきで起動時に止まる", () => {
  assert.throws(
    () => parseReasoningEffort("SEARCH_REASONING_EFFORT", "None"),
    { message: "SEARCH_REASONING_EFFORT must be one of: none, minimal, low, medium, high" },
  );
});

test("Chat Completions の reasoning_effort は reasoning-effort.ts だけが書く", () => {
  const offenders = listTypeScriptSources().filter((file) =>
    readFileSync(file, "utf8").includes("reasoning_effort"),
  );
  assert.deepEqual(
    offenders.map((file) => relative(root, file)),
    [],
    "推論の強さは chatCompletionsReasoning() をスプレッドする。reasoning_effort キーを呼び出し側で組み立てない",
  );
});

test("推論の強さの一覧は reasoning-effort.ts だけが定義する", () => {
  const offenders = listTypeScriptSources().filter((file) =>
    /(?:const|let)\s+reasoningEfforts\b/.test(readFileSync(file, "utf8")),
  );
  assert.deepEqual(
    offenders.map((file) => relative(root, file)),
    [],
    "受け付ける値の追加は reasoning-effort.ts の reasoningEfforts だけを変える",
  );
});
