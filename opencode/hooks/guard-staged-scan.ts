#!/usr/bin/env bun
// Copilot CLI Secret Guard Layer 2: scan staged content before AI-driven commits.
// Standalone port of opencode/plugins/guard.ts (no OpenCode plugin API): the
// Copilot preToolUse hook feeds this script a JSON payload on stdin and reads
// the decision from stdout / the exit code (exit 2 = deny, Copilot semantics).
// Fail-closed policy: gitleaks missing or a scan error also denies the commit,
// because the hook timeout is fail-open in Copilot itself.
import { spawn } from "node:child_process"

const DENY_EXIT_CODE = 2

type RunResult = { exitCode: number; stdout: string; stderr: string }

// Resolve instead of reject so the caller decides the fail-closed outcome.
const run = (command: readonly string[], options?: { cwd?: string; env?: Record<string, string | undefined> }) =>
  new Promise<RunResult>((resolve) => {
    const child = spawn(command[0]!, [...command.slice(1)], {
      cwd: options?.cwd,
      env: options?.env,
    })
    let stdout = ""
    let stderr = ""
    child.stdout.on("data", (chunk) => (stdout += chunk))
    child.stderr.on("data", (chunk) => (stderr += chunk))
    child.on("error", (error) => resolve({ exitCode: -1, stdout, stderr: String(error) }))
    child.on("close", (code) => resolve({ exitCode: code ?? -1, stdout, stderr }))
  })

const deny = (reason: string): never => {
  process.stdout.write(JSON.stringify({ permissionDecision: "deny", permissionDecisionReason: reason }))
  process.exit(DENY_EXIT_CODE)
}

const readStdin = () =>
  new Promise<string>((resolve) => {
    let input = ""
    process.stdin.setEncoding("utf8")
    process.stdin.on("data", (chunk) => (input += chunk))
    process.stdin.on("end", () => resolve(input))
  })

// toolArgs arrives as an object OR as a JSON-encoded string (docs disagree);
// the shell command itself may be a string or an array of arguments.
const commandFromToolArgs = (toolArgs: unknown): string | undefined => {
  if (typeof toolArgs !== "string" && typeof toolArgs !== "object") return undefined
  let args: unknown = toolArgs
  if (typeof toolArgs === "string") {
    try {
      args = JSON.parse(toolArgs) as unknown
    } catch {
      return toolArgs
    }
  }
  if (typeof args === "string") return args
  if (Array.isArray(args)) return args.map(String).join(" ")
  if (args && typeof args === "object") {
    const command = (args as { command?: unknown }).command
    if (typeof command === "string") return command
    if (Array.isArray(command)) return command.map(String).join(" ")
  }
  return undefined
}

const commandDetails = (result: RunResult): string =>
  [result.stdout, result.stderr].filter(Boolean).join("\n")

const main = async () => {
  let payload: unknown
  try {
    payload = JSON.parse(await readStdin())
  } catch {
    deny("Commit blocked: gitleaks scan FAILED (fail-closed): unreadable hook payload. Do NOT bypass this guard.")
  }

  const command = commandFromToolArgs((payload as { toolArgs?: unknown } | undefined)?.toolArgs)
  if (typeof command !== "string" || !command.includes("git commit")) process.exit(0)

  const available = await run(["gitleaks", "version"])
  if (available.exitCode !== 0) {
    deny(
      "Commit blocked intentionally: gitleaks is required to scan staged content. Install it from https://github.com/gitleaks/gitleaks/releases, then retry the commit.",
    )
  }

  // Disable git colors so gitleaks cannot silently scan 0 bytes when
  // color.ui = always. The hook runs in the session project, so cwd is the
  // repo whose staged diff must be scanned.
  const result = await run(["gitleaks", "protect", "--staged", "--redact"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      GIT_CONFIG_COUNT: "1",
      GIT_CONFIG_KEY_0: "color.ui",
      GIT_CONFIG_VALUE_0: "off",
    },
  })

  if (result.exitCode === 0) process.exit(0)

  const details = commandDetails(result)
  if (result.exitCode === 1) {
    deny(
      `Commit blocked: gitleaks found a secret in staged files. Remove the secret from the staged files and do NOT bypass this guard.\n\n${details}`,
    )
  }

  deny(
    `Commit blocked: gitleaks scan FAILED (fail-closed). Exit code ${result.exitCode}. Fix the scanner environment (is this a git repo? is git available?) and retry — do NOT bypass this guard.\n\n${details}`,
  )
}

await main()
