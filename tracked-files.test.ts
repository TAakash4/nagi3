import assert from "node:assert/strict";
import test from "node:test";

import {
  assertNoForbiddenTrackedFiles,
  formatForbiddenTrackedFiles,
  isForbiddenTrackedPath,
} from "./tracked-files";

test("node_modules と zip と .env を追跡対象外と判定する", () => {
  const forbidden = [
    "node_modules",
    "node_modules/left-pad/index.js",
    "packages/app/node_modules/pkg/index.js",
    "nagi-bot.zip",
    "archive/backup.zip",
    ".env",
    ".env.local",
    "bot/.env.production",
  ];
  const allowed = [
    "index.ts",
    "pnpm-lock.yaml",
    ".env.example",
    "config/.env.example",
    "notes.txt",
    "diagram.zip.txt",
  ];

  for (const filePath of forbidden) {
    assert.equal(isForbiddenTrackedPath(filePath), true, filePath);
  }
  for (const filePath of allowed) {
    assert.equal(isForbiddenTrackedPath(filePath), false, filePath);
  }
});

test("追跡違反のメッセージに gitignore と git rm --cached を書く", () => {
  const message = formatForbiddenTrackedFiles([
    "node_modules/lodash/index.js",
    ".env.local",
    "nagi-bot.zip",
  ]);

  assert.match(message, /add it to \.gitignore and run `git rm -r --cached node_modules`/);
  assert.match(message, /add it to \.gitignore and run `git rm -r --cached \.env\.local`/);
  assert.match(message, /add it to \.gitignore and run `git rm -r --cached nagi-bot\.zip`/);
});

test("git ls-files に node_modules や zip や .env が含まれない", () => {
  assertNoForbiddenTrackedFiles();
});
