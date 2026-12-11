import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = new URL("../../", import.meta.url);
const reviewInstructions =
  "For every code change, review the final diff for input, error, and edge cases. " +
  "Refactor duplication or unnecessary complexity in the changed code while preserving behavior. " +
  "Investigate credible performance issues and verify any optimization with evidence. " +
  "Run relevant behavior tests and report remaining limitations. Follow all new-page review and reporting rules in AGENTS.md.";

function runChecks() {
  const outDir = mkdtempSync(join(tmpdir(), "lms-quality-"));
  const checks = [
    ["Oxlint", ["node_modules/oxlint/bin/oxlint", "--format", "unix"]],
    [
      "Production build",
      [
        "node_modules/vite/bin/vite.js",
        "build",
        "--outDir",
        outDir,
        "--emptyOutDir",
      ],
    ],
    [
      "Server tests",
      ["--test", "--test-timeout=30000", "tests/server/*.test.js"],
    ],
  ];

  try {
    return checks.map(([name, args]) => {
      const result = spawnSync(process.execPath, args, {
        cwd: root,
        encoding: "utf8",
        timeout: 45_000,
        windowsHide: true,
      });
      const output = [result.error?.message, result.stdout, result.stderr]
        .filter(Boolean)
        .join("\n")
        .trim();
      const passed = result.status === 0 && !result.error;
      return { name, passed, output };
    });
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}

export function runCodexHook() {
  const event = JSON.parse(readFileSync(0, "utf8"));
  if (event.hook_event_name === "UserPromptSubmit") {
    return {
      hookSpecificOutput: {
        hookEventName: "UserPromptSubmit",
        additionalContext: reviewInstructions,
      },
    };
  }

  if (event.hook_event_name !== "Stop")
    throw new Error("Unsupported code-quality hook event");

  const results = runChecks();
  const failures = results.filter((check) => !check.passed);
  if (!failures.length) {
    const warnings = results.find((check) => check.name === "Oxlint").output;
    return warnings
      ? { systemMessage: `Oxlint output:\n${warnings.slice(0, 2500)}` }
      : {};
  }

  const details = failures
    .map(({ name, output }) => `${name} failed.\n${output.slice(0, 2500)}`)
    .join("\n\n");
  if (event.stop_hook_active) {
    return {
      systemMessage: `Code quality checks still failing after a follow-up pass.\n${details}`,
    };
  }

  return {
    decision: "block",
    reason: `Review these check failures. Fix issues caused by the current task when permitted, rerun the checks, and report remaining blockers.\n\n${details}`,
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  for (const { name, passed, output } of runChecks()) {
    console.log(`[${passed ? "PASS" : "FAIL"}] ${name}`);
    if (output) console.log(output);
    if (!passed) process.exitCode = 1;
  }
}
