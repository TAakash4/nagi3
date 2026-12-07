import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const MAX_BUFFER = 32 * 1024 * 1024;
const EXAMPLE_LIMIT = 8;

function git(args: string[], env?: NodeJS.ProcessEnv): Buffer {
  return execFileSync("git", args, {
    cwd: process.cwd(),
    env,
    maxBuffer: MAX_BUFFER,
  });
}

function parseNul(output: Buffer): string[] {
  return output.toString("utf8").split("\0").filter((filePath) => filePath.length > 0);
}

// Lists paths in the index. Pass a commit or tree to read that tree into a
// temporary index first, so the real index stays untouched.
export function listTrackedFiles(tree?: string): string[] {
  if (!tree) {
    return parseNul(git(["ls-files", "-z"]));
  }

  const directory = mkdtempSync(join(tmpdir(), "tracked-files-"));
  const env = { ...process.env, GIT_INDEX_FILE: join(directory, "index") };
  try {
    git(["read-tree", tree], env);
    return parseNul(git(["ls-files", "-z"], env));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

export function isForbiddenTrackedPath(filePath: string): boolean {
  const segments = filePath.split("/").filter((segment) => segment.length > 0);
  if (segments.includes("node_modules")) return true;
  if (segments.some((segment) => segment.endsWith(".zip"))) return true;

  const base = segments.at(-1) ?? "";
  if (base === ".env") return true;
  if (base.startsWith(".env.") && base !== ".env.example") return true;
  return false;
}

// Anything under node_modules is removed as that directory. Other paths
// (a zip archive, an env file) are removed as themselves.
export function removalTarget(filePath: string): string {
  const segments = filePath.split("/");
  const index = segments.indexOf("node_modules");
  if (index >= 0) return segments.slice(0, index + 1).join("/");
  return filePath;
}

export function formatForbiddenTrackedFiles(paths: string[]): string {
  const examples = paths.slice(0, EXAMPLE_LIMIT).map((filePath) => `- ${filePath}`);
  const remaining = paths.length - examples.length;
  if (remaining > 0) examples.push(`- ... and ${remaining} more`);

  const fixes = [...new Set(paths.map(removalTarget))].map(
    (target) => `Fix: add it to .gitignore and run \`git rm -r --cached ${target}\`.`,
  );

  return [
    `Tracked files that should be gitignored (${paths.length}):`,
    ...examples,
    "",
    ...fixes,
  ].join("\n");
}

export function assertNoForbiddenTrackedFiles(tree?: string): void {
  const forbidden = listTrackedFiles(tree).filter(isForbiddenTrackedPath);
  if (forbidden.length > 0) {
    throw new Error(formatForbiddenTrackedFiles(forbidden));
  }
}
