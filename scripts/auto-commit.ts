#!/usr/bin/env bun
import { existsSync, watch, type FSWatcher } from "node:fs";
import path from "node:path";

type CommitType =
  | "feat"
  | "fix"
  | "docs"
  | "style"
  | "refactor"
  | "perf"
  | "test"
  | "build"
  | "ci"
  | "chore";

type FileAction = "add" | "modify" | "delete" | "rename";

interface ChangedFile {
  path: string;
  oldPath?: string;
  action: FileAction;
  rawStatus: string;
}

interface AnalyzedFile extends ChangedFile {
  type: CommitType;
  scope: string;
  detail: string;
  addedLines: number;
  removedLines: number;
}

interface CommitPlan {
  type: CommitType;
  scope: string;
  subject: string;
  body: string;
  files: AnalyzedFile[];
}

interface CliOptions {
  debounceMs: number;
  pollIntervalMs: number;
  dryRun: boolean;
  once: boolean;
  noInitial: boolean;
  useAi: boolean;
}

const CWD = process.cwd();

const IGNORED_SEGMENTS = new Set([
  ".git",
  "node_modules",
  ".ipynb_checkpoints",
  "__pycache__",
  ".venv",
  "venv",
  ".next",
  "dist",
  "build",
]);

const IGNORED_FILE_PATTERNS = [
  /^~\$/, // Office lock files
  /\.tmp$/i,
  /\.swp$/i,
  /\.swo$/i,
  /~$/,
  /^\.DS_Store$/,
  /^Thumbs\.db$/i,
  /^desktop\.ini$/i,
];

const ANSI = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  magenta: "\x1b[35m",
  gray: "\x1b[90m",
};

function parseArgs(argv: string[]): CliOptions {
  let debounceMs = Number(process.env.AUTO_COMMIT_DEBOUNCE_MS ?? 3000);
  if (!Number.isFinite(debounceMs) || debounceMs < 500) debounceMs = 3000;

  let pollIntervalMs = 5000;
  let dryRun = false;
  let once = false;
  let noInitial = false;
  let useAi = Boolean(process.env.GEMINI_API_KEY);

  for (const arg of argv) {
    if (arg === "--dry-run") dryRun = true;
    else if (arg === "--once") once = true;
    else if (arg === "--no-initial") noInitial = true;
    else if (arg === "--no-ai") useAi = false;
    else if (arg.startsWith("--debounce=")) {
      const val = Number(arg.split("=")[1]);
      if (Number.isFinite(val) && val >= 500) debounceMs = val;
    } else if (arg.startsWith("--poll=")) {
      const val = Number(arg.split("=")[1]);
      if (Number.isFinite(val) && val >= 1000) pollIntervalMs = val;
    }
  }

  return { debounceMs, pollIntervalMs, dryRun, once, noInitial, useAi };
}

function timestamp(): string {
  const now = new Date();
  return now.toLocaleTimeString("en-GB", { hour12: false });
}

function logInfo(msg: string) {
  console.log(`${ANSI.gray}[${timestamp()}]${ANSI.reset} ${msg}`);
}

function logSuccess(msg: string) {
  console.log(`${ANSI.gray}[${timestamp()}]${ANSI.reset} ${ANSI.green}${msg}${ANSI.reset}`);
}

function logWarn(msg: string) {
  console.log(`${ANSI.gray}[${timestamp()}]${ANSI.reset} ${ANSI.yellow}${msg}${ANSI.reset}`);
}

function logError(msg: string) {
  console.error(`${ANSI.gray}[${timestamp()}]${ANSI.reset} ${ANSI.red}${msg}${ANSI.reset}`);
}

function runGit(args: string[]): { ok: boolean; stdout: string; stderr: string; code: number } {
  const result = Bun.spawnSync(["git", ...args], {
    cwd: CWD,
    stdout: "pipe",
    stderr: "pipe",
  });
  return {
    ok: result.exitCode === 0,
    stdout: Buffer.from(result.stdout).toString("utf8"),
    stderr: Buffer.from(result.stderr).toString("utf8"),
    code: result.exitCode,
  };
}

function isIgnoredPath(relPath: string): boolean {
  const normalized = relPath.replaceAll("\\", "/");
  const segments = normalized.split("/").filter(Boolean);
  for (const seg of segments) {
    if (IGNORED_SEGMENTS.has(seg)) return true;
  }
  const base = segments[segments.length - 1] ?? "";
  return IGNORED_FILE_PATTERNS.some((re) => re.test(base));
}

function isGitBusy(): string | null {
  const gitDir = path.join(CWD, ".git");
  if (existsSync(path.join(gitDir, "index.lock"))) return "index.lock active";
  if (existsSync(path.join(gitDir, "MERGE_HEAD"))) return "merge in progress";
  if (existsSync(path.join(gitDir, "REBASE_HEAD"))) return "rebase in progress";
  if (existsSync(path.join(gitDir, "CHERRY_PICK_HEAD"))) return "cherry-pick in progress";
  return null;
}

function getChangedFiles(): ChangedFile[] {
  const res = runGit(["status", "--porcelain=v1", "-uall", "-z"]);
  if (!res.ok || !res.stdout) return [];

  const tokens = res.stdout.split("\0");
  const files: ChangedFile[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const entry = tokens[i];
    if (!entry || entry.length < 4) continue;

    const status = entry.slice(0, 2);
    const filePath = entry.slice(3).replaceAll("\\", "/");

    let oldPath: string | undefined;
    let action: FileAction = "modify";

    if (status.includes("R")) {
      action = "rename";
      oldPath = tokens[i + 1]?.replaceAll("\\", "/");
      i++;
    } else if (status === "??" || status[0] === "A") {
      action = "add";
    } else if (status[0] === "D" || status[1] === "D") {
      action = "delete";
    } else {
      action = "modify";
    }

    if (isIgnoredPath(filePath)) continue;
    files.push({ path: filePath, oldPath, action, rawStatus: status });
  }

  return files;
}

function getDiffForFile(file: ChangedFile): { diff: string; whitespaceOnly: boolean } {
  if (file.action === "delete") return { diff: "", whitespaceOnly: false };

  if (file.action === "add") {
    // For newly added untracked text files, inspect head of content safely
    try {
      const fullPath = path.join(CWD, file.path);
      if (!existsSync(fullPath)) return { diff: "", whitespaceOnly: false };
      const ext = path.extname(file.path).toLowerCase();
      if ([".xlsx", ".xls", ".png", ".jpg", ".jpeg", ".gif", ".pdf", ".zip", ".ico", ".woff", ".woff2"].includes(ext)) {
        return { diff: "", whitespaceOnly: false };
      }
      const stat = Bun.file(fullPath);
      if (stat.size > 200_000) return { diff: "", whitespaceOnly: false };
      const text = new TextDecoder().decode(
        Bun.spawnSync(["git", "diff", "--no-index", "--", "/dev/null", file.path], {
          cwd: CWD,
          stdout: "pipe",
          stderr: "pipe",
        }).stdout
      );
      return { diff: text.slice(0, 12_000), whitespaceOnly: false };
    } catch {
      return { diff: "", whitespaceOnly: false };
    }
  }

  // Modified or renamed tracked file: check both unstaged and staged diff against HEAD
  const diffRes = runGit(["diff", "HEAD", "--", file.path]);
  const diff = (diffRes.ok ? diffRes.stdout : "").slice(0, 16_000);

  if (diff.length > 0) {
    const noWsRes = runGit(["diff", "HEAD", "-w", "--", file.path]);
    if (noWsRes.ok && noWsRes.stdout.trim().length === 0) {
      return { diff, whitespaceOnly: true };
    }
  }

  return { diff, whitespaceOnly: false };
}

function deriveScope(filePath: string): string {
  const normalized = filePath.replaceAll("\\", "/");
  const parts = normalized.split("/");
  const base = parts[parts.length - 1] ?? "";
  const lowerBase = base.toLowerCase();

  if (lowerBase === "readme.md") return "readme";
  if (lowerBase === "package.json" || lowerBase === "bun.lock" || lowerBase === "package-lock.json") {
    return "deps";
  }
  if (lowerBase === ".gitignore") return "git";
  if (normalized.startsWith(".github/workflows/")) return "ci";

  if (parts.length >= 2) {
    if (parts[0] === "src" && parts.length >= 3) {
      return sanitizeScope(parts[1]);
    }
    return sanitizeScope(parts[0]);
  }

  const stem = path.basename(base, path.extname(base));
  return sanitizeScope(stem || "repo");
}

function sanitizeScope(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20) || "repo";
}

function humanizeFileName(filePath: string): string {
  const base = path.basename(filePath);
  const ext = path.extname(base);
  const stem = ext ? base.slice(0, -ext.length) : base;

  // Keep well-known config filenames intact
  if (base.startsWith(".") || ["package.json", "README.md", "Dockerfile", "Makefile"].includes(base)) {
    return base;
  }

  // Make overly long underscore/hyphen names slightly cleaner while remaining recognizable
  if (stem.length > 36) {
    return `${stem.slice(0, 33)}...`;
  }
  return stem;
}

function extractDiffStats(diff: string): {
  added: string[];
  removed: string[];
  hunkContexts: string[];
} {
  const added: string[] = [];
  const removed: string[] = [];
  const hunkContexts: string[] = [];

  for (const line of diff.split(/\r?\n/)) {
    if (line.startsWith("@@")) {
      const match = line.match(/@@[^@]+@@\s*(.+)$/);
      if (match && match[1]) {
        hunkContexts.push(match[1].trim());
      }
    } else if (line.startsWith("+") && !line.startsWith("+++")) {
      added.push(line.slice(1));
    } else if (line.startsWith("-") && !line.startsWith("---")) {
      removed.push(line.slice(1));
    }
  }

  return { added, removed, hunkContexts };
}

function extractSymbolNames(lines: string[]): string[] {
  const symbols = new Set<string>();
  const patterns = [
    /\b(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)/,
    /\b(?:export\s+)?class\s+([A-Za-z_$][A-Za-z0-9_$]*)/,
    /\b(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][A-Za-z0-9_$]*)\s*=>/,
    /^\s*(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/,
    /^\s*class\s+([A-Za-z_][A-Za-z0-9_]*)\s*[:(]/,
  ];

  for (const line of lines) {
    for (const pattern of patterns) {
      const m = line.match(pattern);
      if (m && m[1] && m[1].length > 2) {
        symbols.add(m[1]);
        break;
      }
    }
  }

  return [...symbols].slice(0, 3);
}

function extractMarkdownHeading(lines: string[]): string | null {
  for (const line of lines) {
    const m = line.match(/^\s*#{1,4}\s+(.+)$/);
    if (m && m[1]) {
      return m[1].replace(/[`*_#]/g, "").trim().slice(0, 40);
    }
  }
  return null;
}

function extractCssSelector(lines: string[]): string | null {
  for (const line of lines) {
    const m = line.match(/^\s*([.#a-zA-Z][a-zA-Z0-9_\-:. >~+[\]="']*)\s*\{/);
    if (m && m[1]) {
      const sel = m[1].trim();
      if (sel.length > 1 && sel.length <= 32) return sel;
    }
  }
  return null;
}

function isCommentOnlyChange(added: string[], removed: string[]): boolean {
  const nonEmpty = [...added, ...removed].map((l) => l.trim()).filter(Boolean);
  if (nonEmpty.length === 0) return false;
  return nonEmpty.every(
    (l) =>
      l.startsWith("//") ||
      l.startsWith("#") ||
      l.startsWith("/*") ||
      l.startsWith("*") ||
      l.startsWith("*/") ||
      l.startsWith("<!--")
  );
}

function analyzeFile(file: ChangedFile): AnalyzedFile {
  const normalized = file.path.replaceAll("\\", "/");
  const lower = normalized.toLowerCase();
  const base = path.basename(normalized);
  const lowerBase = base.toLowerCase();
  const ext = path.extname(lowerBase);
  const scope = deriveScope(normalized);
  const label = humanizeFileName(normalized);

  const { diff, whitespaceOnly } = getDiffForFile(file);
  const { added, removed, hunkContexts } = extractDiffStats(diff);
  const addedText = added.join("\n");
  const addedLines = added.length;
  const removedLines = removed.length;

  let type: CommitType = "chore";
  let detail = `${file.action} ${label}`;

  // 1. Path-based strong conventions
  if (lower.startsWith(".github/workflows/") || lowerBase === ".gitlab-ci.yml") {
    type = "ci";
  } else if (
    lower.includes("__tests__/") ||
    lower.startsWith("tests/") ||
    lower.startsWith("test/") ||
    /\.(test|spec)\.[jt]sx?$/.test(lowerBase) ||
    /^test_.*\.py$/.test(lowerBase)
  ) {
    type = "test";
  } else if (
    lowerBase === "package.json" ||
    lowerBase === "bun.lock" ||
    lowerBase === "package-lock.json" ||
    lowerBase === "dockerfile" ||
    lowerBase === "makefile" ||
    lowerBase.startsWith("tsconfig") ||
    lowerBase.startsWith("vite.config") ||
    lowerBase.startsWith("webpack.config") ||
    /^scripts\/build/.test(lower)
  ) {
    type = "build";
  } else if (
    ext === ".md" ||
    ext === ".mdx" ||
    lower.startsWith("docs/") ||
    lowerBase === "license" ||
    isCommentOnlyChange(added, removed)
  ) {
    type = "docs";
  } else if (whitespaceOnly || [".css", ".scss", ".less", ".sass"].includes(ext)) {
    type = "style";
  } else if (
    lowerBase === ".gitignore" ||
    lowerBase === ".editorconfig" ||
    lowerBase.startsWith(".env") ||
    lower.startsWith("planning/") ||
    lower === "scripts/auto-commit.ts"
  ) {
    type = "chore";
  } else if (file.action === "delete") {
    type = "chore";
  } else if (file.action === "rename") {
    type = "refactor";
  } else if (file.action === "add") {
    // New code, notebooks, presentations, assets, or datasets are features
    if (
      [".ts", ".tsx", ".js", ".jsx", ".cjs", ".mjs", ".py", ".ipynb", ".html", ".svg", ".csv", ".json"].includes(ext)
    ) {
      type = "feat";
    } else {
      type = "chore";
    }
  } else {
    // Modified code / content file: inspect diff content for intent
    const fixRegex =
      /\b(fix|fixed|bug|error|fallback|guard|catch|throw|invalid|typo|patch|repair|prevent|edge case|undefined|null|nan)\b/i;
    const perfRegex = /\b(cache|memoize|debounce|throttle|lazy|batch|optimi[sz]e|perf|faster)\b/i;
    const newSymbols = extractSymbolNames(added);
    const removedSymbols = extractSymbolNames(removed);

    if (perfRegex.test(addedText)) {
      type = "perf";
    } else if (fixRegex.test(addedText) && addedLines <= Math.max(removedLines * 2 + 12, 25)) {
      type = "fix";
    } else if (newSymbols.length > removedSymbols.length && addedLines > removedLines) {
      type = "feat";
    } else if (addedLines > 0 && removedLines > 0 && Math.abs(addedLines - removedLines) <= Math.max(5, Math.min(addedLines, removedLines) * 0.4)) {
      type = "refactor";
    } else if (addedLines > removedLines * 1.5 && addedLines >= 6) {
      type = "feat";
    } else if (removedLines > 0 && addedLines > 0 && addedLines <= 8 && removedLines <= 8) {
      type = "fix";
    } else {
      type = "chore";
    }
  }

  // 2. Build specific, human-readable detail phrase
  if (file.action === "rename" && file.oldPath) {
    detail = `rename ${humanizeFileName(file.oldPath)} to ${label}`;
  } else if (file.action === "delete") {
    detail = `remove ${label}`;
  } else if (whitespaceOnly) {
    detail = `format ${label}`;
  } else if (file.action === "add") {
    if (ext === ".ipynb") detail = `add ${label} notebook`;
    else if (ext === ".csv") detail = `add ${label} dataset`;
    else if (ext === ".html" && lower.includes("present")) detail = `add ${label} presentation`;
    else if (ext === ".css") detail = `add ${label} stylesheet`;
    else if (ext === ".xlsx") detail = `add ${label} spreadsheet`;
    else if (lowerBase === "readme.md") detail = `add project README`;
    else if (lowerBase === ".gitignore") detail = `add git ignore rules`;
    else if (lowerBase === "package.json") detail = `initialize package configuration`;
    else detail = `add ${label}`;
  } else {
    // Modify action with diff-aware details
    if (ext === ".md") {
      const heading = extractMarkdownHeading(added);
      detail = heading ? `update "${heading}" section in ${label}` : `update ${label}`;
    } else if ([".css", ".scss", ".less"].includes(ext)) {
      const selector = extractCssSelector(added);
      detail = selector ? `update ${selector} styles in ${label}` : `update ${label} styles`;
    } else if (ext === ".ipynb") {
      const heading = extractMarkdownHeading(added);
      detail = heading ? `update ${heading} in ${label}` : `update ${label} notebook`;
    } else if (ext === ".csv") {
      const delta = addedLines - removedLines;
      const suffix = delta > 0 ? ` (+${delta} rows)` : delta < 0 ? ` (${delta} rows)` : "";
      detail = `update ${label} dataset${suffix}`;
    } else if (ext === ".html") {
      detail = lower.includes("present") ? `update ${label} presentation` : `update ${label} markup`;
    } else if (ext === ".xlsx") {
      detail = `update ${label} spreadsheet`;
    } else {
      const newSymbols = extractSymbolNames(added);
      const verb = type === "fix" ? "fix" : type === "refactor" ? "refactor" : type === "perf" ? "optimize" : "update";
      if (newSymbols.length > 0 && type === "feat") {
        detail = `add ${newSymbols[0]} in ${label}`;
      } else if (hunkContexts.length > 0) {
        const ctxSymbols = extractSymbolNames(hunkContexts);
        if (ctxSymbols.length > 0) {
          detail = `${verb} ${ctxSymbols[0]} in ${label}`;
        } else if (newSymbols.length > 0) {
          detail = `${verb} ${newSymbols[0]} in ${label}`;
        } else {
          detail = `${verb} ${label}`;
        }
      } else if (newSymbols.length > 0) {
        detail = `${verb} ${newSymbols[0]} in ${label}`;
      } else {
        detail = `${verb} ${label}`;
      }
    }
  }

  return {
    ...file,
    type,
    scope,
    detail,
    addedLines,
    removedLines,
  };
}

function truncateSubject(prefix: string, description: string): string {
  const cleanDesc = description
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.+$/, "");
  const full = `${prefix}: ${cleanDesc}`;
  if (full.length <= 72) return full;
  return `${full.slice(0, 69).trimEnd()}...`;
}

function buildCommitPlans(analyzed: AnalyzedFile[]): CommitPlan[] {
  // Group by (type, scope) so unrelated changes become separate atomic commits
  const groups = new Map<string, AnalyzedFile[]>();

  for (const file of analyzed) {
    const key = `${file.type}::${file.scope}`;
    const list = groups.get(key) ?? [];
    list.push(file);
    groups.set(key, list);
  }

  const plans: CommitPlan[] = [];

  for (const files of groups.values()) {
    const { type, scope } = files[0];
    const prefix = scope && scope !== "repo" && scope !== type ? `${type}(${scope})` : type;

    if (files.length === 1) {
      const f = files[0];
      plans.push({
        type,
        scope,
        subject: truncateSubject(prefix, f.detail),
        body: "",
        files,
      });
      continue;
    }

    // Multiple files in the same (type, scope) group
    const allAdd = files.every((f) => f.action === "add");
    const allDelete = files.every((f) => f.action === "delete");
    const allModify = files.every((f) => f.action === "modify");

    let summaryDesc: string;
    if (files.length === 2) {
      const names = files.map((f) => humanizeFileName(f.path)).join(" and ");
      const verb = allAdd ? "add" : allDelete ? "remove" : type === "fix" ? "fix" : "update";
      summaryDesc = `${verb} ${names}`;
    } else {
      const verb = allAdd ? "add" : allDelete ? "remove" : allModify && type === "fix" ? "fix" : "update";
      summaryDesc = `${verb} ${files.length} files in ${scope}`;
    }

    const bodyLines = files.map((f) => `- ${f.detail} (${f.path})`);

    plans.push({
      type,
      scope,
      subject: truncateSubject(prefix, summaryDesc),
      body: bodyLines.join("\n"),
      files,
    });
  }

  return plans;
}

async function refineSubjectWithGemini(plan: CommitPlan): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const fileSummary = plan.files
    .map((f) => `- [${f.action}] ${f.path} (+${f.addedLines}/-${f.removedLines}): ${f.detail}`)
    .join("\n");

  const prompt = [
    "Generate ONE Conventional Commit subject line (max 72 chars, imperative mood, lowercase description, no trailing period).",
    "Allowed types: feat, fix, docs, style, refactor, perf, test, build, ci, chore.",
    "Return ONLY the single commit subject line, nothing else.",
    "",
    "Changed files:",
    fileSummary,
  ].join("\n");

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 60 },
        }),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const candidate = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim().split(/\r?\n/)[0]?.trim();
    if (!candidate) return null;

    const validConventional = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore)(\([a-z0-9._/-]+\))?: .{3,}/;
    if (!validConventional.test(candidate)) return null;

    return candidate.slice(0, 72).replace(/\.+$/, "");
  } catch {
    return null;
  }
}

function stageFiles(files: AnalyzedFile[]): boolean {
  const pathsToStage = new Set<string>();
  for (const f of files) {
    pathsToStage.add(f.path);
    if (f.oldPath) pathsToStage.add(f.oldPath);
  }
  const res = runGit(["add", "-A", "--", ...pathsToStage]);
  if (!res.ok) {
    logError(`Failed to stage files: ${res.stderr.trim()}`);
    return false;
  }
  return true;
}

function commitPlan(plan: CommitPlan): { ok: boolean; hash?: string; error?: string } {
  if (!stageFiles(plan.files)) {
    return { ok: false, error: "staging failed" };
  }

  // Ensure there is actually something staged
  const checkStaged = runGit(["diff", "--cached", "--quiet"]);
  if (checkStaged.code === 0) {
    return { ok: false, error: "nothing staged" };
  }

  const commitArgs = ["commit", "-m", plan.subject];
  if (plan.body) {
    commitArgs.push("-m", plan.body);
  }

  const res = runGit(commitArgs);
  if (!res.ok) {
    return { ok: false, error: res.stderr.trim() || res.stdout.trim() };
  }

  const hashRes = runGit(["rev-parse", "--short", "HEAD"]);
  return { ok: true, hash: hashRes.ok ? hashRes.stdout.trim() : undefined };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  // Verify inside a git repository
  const insideGit = runGit(["rev-parse", "--is-inside-work-tree"]);
  if (!insideGit.ok || insideGit.stdout.trim() !== "true") {
    logError("Not inside a git repository. Run `git init` first.");
    process.exit(1);
  }

  const branchRes = runGit(["branch", "--show-current"]);
  const branch = branchRes.ok && branchRes.stdout.trim() ? branchRes.stdout.trim() : "HEAD";

  console.log("");
  console.log(`${ANSI.bold}${ANSI.cyan}Auto-Commit Watcher${ANSI.reset} ${ANSI.dim}(local only — NO git push)${ANSI.reset}`);
  console.log(`${ANSI.dim}────────────────────────────────────────────────────${ANSI.reset}`);
  console.log(`  Repo     : ${CWD}`);
  console.log(`  Branch   : ${ANSI.magenta}${branch}${ANSI.reset}`);
  console.log(`  Debounce : ${opts.debounceMs}ms`);
  console.log(`  Mode     : ${opts.dryRun ? "DRY RUN (preview only)" : opts.once ? "Single pass" : "Continuous watch"}`);
  console.log(`  Analyzer : ${opts.useAi ? "Gemini AI + Local Conventional Commits" : "Local Conventional Commits"}`);
  console.log(`  Stop     : Press ${ANSI.bold}Ctrl+C${ANSI.reset}`);
  console.log(`${ANSI.dim}────────────────────────────────────────────────────${ANSI.reset}`);
  console.log("");

  let totalCommits = 0;
  let isProcessing = false;
  let pendingRescan = false;
  let shuttingDown = false;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let watcher: FSWatcher | null = null;

  async function processChanges(triggerReason: string) {
    if (shuttingDown) return;
    if (isProcessing) {
      pendingRescan = true;
      return;
    }

    isProcessing = true;
    try {
      const busyReason = isGitBusy();
      if (busyReason) {
        logWarn(`Skipping commit cycle (${busyReason}), will retry...`);
        return;
      }

      const changed = getChangedFiles();
      if (changed.length === 0) return;

      logInfo(`Detected ${changed.length} changed file(s) [${triggerReason}]...`);
      const analyzed = changed.map(analyzeFile);
      const plans = buildCommitPlans(analyzed);

      for (const plan of plans) {
        if (opts.useAi) {
          const aiSubject = await refineSubjectWithGemini(plan);
          if (aiSubject) plan.subject = aiSubject;
        }

        if (opts.dryRun) {
          console.log(`${ANSI.yellow}[DRY-RUN]${ANSI.reset} ${ANSI.bold}${plan.subject}${ANSI.reset}`);
          if (plan.body) {
            for (const line of plan.body.split("\n")) {
              console.log(`          ${ANSI.dim}${line}${ANSI.reset}`);
            }
          }
          continue;
        }

        const result = commitPlan(plan);
        if (result.ok) {
          totalCommits++;
          logSuccess(`Committed ${result.hash ? `[${result.hash}] ` : ""}${plan.subject}`);
          if (plan.files.length > 1) {
            for (const f of plan.files) {
              console.log(`           ${ANSI.dim}• ${f.action}: ${f.path}${ANSI.reset}`);
            }
          }
        } else if (result.error !== "nothing staged") {
          logError(`Commit failed for "${plan.subject}": ${result.error}`);
        }
      }
    } finally {
      isProcessing = false;
      if (pendingRescan && !shuttingDown && !opts.once && !opts.dryRun) {
        pendingRescan = false;
        scheduleScan("queued changes");
      }
    }
  }

  function scheduleScan(reason: string) {
    if (shuttingDown) return;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      void processChanges(reason);
    }, opts.debounceMs);
  }

  if (opts.dryRun || opts.once) {
    await processChanges(opts.dryRun ? "dry-run" : "once");
    return;
  }

  if (!opts.noInitial) {
    await processChanges("startup");
  }

  logInfo("Watching for file changes...");

  try {
    watcher = watch(CWD, { recursive: true }, (_eventType, filename) => {
      if (!filename) return;
      const rel = String(filename).replaceAll("\\", "/");
      if (isIgnoredPath(rel)) return;
      scheduleScan(`change: ${rel}`);
    });

    watcher.on("error", (err) => {
      logWarn(`Watcher warning: ${err.message} (polling fallback active)`);
    });
  } catch (err) {
    logWarn(`fs.watch unavailable (${String(err)}), using polling fallback.`);
  }

  // Fallback poll in case OS watcher misses an event
  pollTimer = setInterval(() => {
    if (!debounceTimer && !isProcessing && !shuttingDown) {
      const changed = getChangedFiles();
      if (changed.length > 0) {
        void processChanges("poll");
      }
    }
  }, opts.pollIntervalMs);

  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log("");
    logInfo("Stopping auto-commit watcher...");
    if (debounceTimer) clearTimeout(debounceTimer);
    if (pollTimer) clearInterval(pollTimer);
    if (watcher) watcher.close();

    const finish = () => {
      logSuccess(`Stopped cleanly. Total commits created this session: ${totalCommits}`);
      process.exit(0);
    };

    if (!isProcessing) {
      finish();
    } else {
      const waitInterval = setInterval(() => {
        if (!isProcessing) {
          clearInterval(waitInterval);
          finish();
        }
      }, 100);
    }
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

void main();
