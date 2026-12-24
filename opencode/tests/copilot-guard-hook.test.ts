// Tests for the Copilot CLI Secret Guard staged-scan hook
// (opencode/hooks/guard-staged-scan.ts). The seam is external behavior: the
// script is executed standalone with a realistic preToolUse JSON payload on
// stdin, and assertions observe the exit code and stdout deny message.
// Mirrors opencode/tests/guard.test.ts: real gitleaks integration against a
// throwaway repo fixture, PATH manipulation for the gitleaks-missing case.
import { describe, expect, test, beforeAll } from "bun:test"
import { spawnSync } from "node:child_process"
import { mkdtemp, writeFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

const SCRIPT = path.join(import.meta.dir, "../hooks/guard-staged-scan.ts")

type HookResult = { exitCode: number; stdout: string; stderr: string }

const runHook = (payload: unknown, options?: { cwd?: string; env?: Record<string, string> }): HookResult => {
  // process.execPath (the bun binary) keeps the runner alive when tests
  // manipulate PATH to hide gitleaks from the script.
  const result = spawnSync(process.execPath, [SCRIPT], {
    input: JSON.stringify(payload),
    encoding: "utf8",
    cwd: options?.cwd,
    env: options?.env ? { ...process.env, ...options.env } : process.env,
  })
  return {
    exitCode: result.status ?? -1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  }
}

const bashPayload = (command: string, toolArgs?: unknown) => ({
  toolName: "bash",
  toolArgs: toolArgs ?? { command },
})

// A PATH that has git but not gitleaks (installed at ~/.local/bin).
const PATH_WITHOUT_GITLEAKS = "/usr/bin:/bin"

describe("tool command filtering", () => {
  test("allows non-commit bash commands (object toolArgs)", () => {
    const result = runHook(bashPayload("git status"), { cwd: process.cwd() })
    expect(result.exitCode).toBe(0)
  })

  test("allows non-commit bash commands (JSON-encoded string toolArgs)", () => {
    const result = runHook(bashPayload("", JSON.stringify({ command: "git push origin main" })), {
      cwd: process.cwd(),
    })
    expect(result.exitCode).toBe(0)
  })

  test("allows when toolArgs carries no command field", () => {
    const result = runHook({ toolName: "bash", toolArgs: { timeoutSec: 30 } }, { cwd: process.cwd() })
    expect(result.exitCode).toBe(0)
  })
})

describe("gitleaks missing (fail-closed)", () => {
  test("denies a commit with an actionable message and no secret plaintext", () => {
    const result = runHook(bashPayload("git commit -m x"), {
      cwd: process.cwd(),
      env: { PATH: PATH_WITHOUT_GITLEAKS },
    })

    expect(result.exitCode).toBe(2)
    const output = JSON.parse(result.stdout)
    expect(output.permissionDecision).toBe("deny")
    expect(output.permissionDecisionReason).toContain("gitleaks is required")
    expect(output.permissionDecisionReason).not.toContain("AKIA")
  })
})

// test.skipIf() evaluates at registration time, so probe gitleaks up front.
const gitleaksAvailable = spawnSync("gitleaks", ["version"], { encoding: "utf8" }).status === 0
let repo = ""

beforeAll(async () => {
  if (!gitleaksAvailable) return
  repo = await mkdtemp(path.join(tmpdir(), "copilot-guard-test-"))
  const git = (args: string[]) =>
    spawnSync("git", args, { cwd: repo, encoding: "utf8", env: process.env })
  git(["init", "--quiet"])
})

describe("integration with real gitleaks", () => {
  test.skipIf(!gitleaksAvailable)("allows a clean staged diff", async () => {
    await writeFile(path.join(repo, "notes.txt"), "just some notes\n")
    spawnSync("git", ["add", "notes.txt"], { cwd: repo, encoding: "utf8" })

    const result = runHook(bashPayload("git commit -m x"), { cwd: repo })
    expect(result.exitCode).toBe(0)
  })

  test.skipIf(!gitleaksAvailable)("denies a staged AWS key (object toolArgs)", async () => {
    // Assemble the fake key at runtime so this fixture does not trip
    // secret scanners on the repo's own staged content.
    const fakeAwsKey = ["AKIA", "Q7ZXW3LPE9TN4MVB"].join("")
    await writeFile(path.join(repo, "creds.txt"), `aws_key = ${fakeAwsKey}\n`)
    spawnSync("git", ["add", "creds.txt"], { cwd: repo, encoding: "utf8" })

    const result = runHook(bashPayload("git commit -m x"), { cwd: repo })
    expect(result.exitCode).toBe(2)

    const output = JSON.parse(result.stdout)
    expect(output.permissionDecision).toBe("deny")
    expect(output.permissionDecisionReason).toContain("gitleaks found a secret in staged files")
    expect(output.permissionDecisionReason).not.toContain(fakeAwsKey)

    // Unstage so later tests start from a clean index.
    spawnSync("git", ["reset", "--quiet"], { cwd: repo, encoding: "utf8" })
  })

  test.skipIf(!gitleaksAvailable)("denies a staged AWS key (JSON-encoded string toolArgs)", async () => {
    // Not the AWS-docs placeholder key: gitleaks' default allowlist ignores it.
    const fakeAwsKey = ["AKIA", "N4Q7TZ8YRX2BW6LM"].join("")
    await writeFile(path.join(repo, "token.txt"), `aws_key = ${fakeAwsKey}\n`)
    spawnSync("git", ["add", "token.txt"], { cwd: repo, encoding: "utf8" })

    const result = runHook(bashPayload("", JSON.stringify({ command: "cd repo && git commit" })), {
      cwd: repo,
    })
    expect(result.exitCode).toBe(2)
    expect(JSON.parse(result.stdout).permissionDecision).toBe("deny")

    spawnSync("git", ["reset", "--quiet"], { cwd: repo, encoding: "utf8" })
  })

  test.skipIf(!gitleaksAvailable)("cleans up the throwaway repo", async () => {
    await rm(repo, { recursive: true, force: true })
  })
})
