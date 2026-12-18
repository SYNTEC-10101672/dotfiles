// Tests for the Copilot Bridge plugin (opencode/plugins/copilot-bridge.ts).
// The filesystem is the seam: pure parsers are unit tested against fixture
// strings, plugin setup against a temp project directory and a fake ctx.
import { describe, expect, test, beforeAll, afterAll } from "bun:test"
import {
  parseMcpFile,
  parseSkillFile,
  commandText,
  readCopilotConfig,
  type SkillSource,
} from "../plugins/copilot-bridge"
import plugin from "../plugins/copilot-bridge"
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

describe("parseMcpFile", () => {
  test("translates copilot http servers to remote and drops copilot-only fields", () => {
    const raw = JSON.stringify({
      mcpServers: {
        atlassian: { type: "http", url: "https://mcp.example.com/v2/mcp", tools: ["*"] },
      },
    })
    expect(parseMcpFile(raw)).toEqual({
      atlassian: { type: "remote", url: "https://mcp.example.com/v2/mcp" },
    })
  })

  test("accepts remote type and a missing type when a url is present", () => {
    const raw = JSON.stringify({
      mcpServers: {
        a: { type: "remote", url: "https://a.example.com" },
        b: { url: "https://b.example.com" },
      },
    })
    expect(Object.keys(parseMcpFile(raw)).sort()).toEqual(["a", "b"])
  })

  test("skips non-URL servers", () => {
    const raw = JSON.stringify({
      mcpServers: {
        stdio: { type: "stdio", command: "npx", args: ["-y", "some-mcp"] },
        urlLess: { type: "http" },
      },
    })
    expect(parseMcpFile(raw)).toEqual({})
  })

  test("returns empty on invalid JSON or a missing mcpServers key", () => {
    expect(parseMcpFile("not json")).toEqual({})
    expect(parseMcpFile(JSON.stringify({ servers: {} }))).toEqual({})
  })
})

const SKILL = (frontmatter: string, body: string) => `---\n${frontmatter}\n---\n${body}`

describe("parseSkillFile", () => {
  test("prefers the frontmatter name over the directory fallback name", () => {
    const raw = SKILL(`name: front-name\ndescription: d`, "body")
    expect(parseSkillFile(raw, "dir-name").name).toBe("front-name")
    expect(parseSkillFile(SKILL("description: d", "body"), "dir-name").name).toBe("dir-name")
  })

  test("reads frontmatter fields and strips the frontmatter from the body", () => {
    const raw = SKILL(
      `name: debug-start
description: 啟動 debug 流程
argument-hint: <ISSUE_KEY>
disable-model-invocation: true`,
      "本次參數：$ARGUMENTS\n\n開案。",
    )
    expect(parseSkillFile(raw, "debug-start")).toEqual({
      name: "debug-start",
      description: "啟動 debug 流程",
      argumentHint: "<ISSUE_KEY>",
      modelInvocation: false,
      body: "本次參數：$ARGUMENTS\n\n開案。",
    })
  })

  test("model invocation defaults to enabled without the flag", () => {
    expect(parseSkillFile(SKILL("description: d", "body"), "debug-start").modelInvocation).toBe(true)
  })

  test("handles a file without frontmatter", () => {
    expect(parseSkillFile("just body", "debug-start")).toEqual({
      name: "debug-start",
      description: "",
      argumentHint: undefined,
      modelInvocation: true,
      body: "just body",
    })
  })
})

describe("commandText", () => {
  const body = "參數：`$ARGUMENTS` = issue key。\n本次參數：$ARGUMENTS"

  test("substitutes every placeholder with the given arguments", () => {
    expect(commandText(body, "ATEST-8479")).toBe(
      "參數：`ATEST-8479` = issue key。\n本次參數：ATEST-8479",
    )
  })

  test("keeps the placeholder when no arguments are given", () => {
    expect(commandText(body, "")).toBe(body)
    expect(commandText(body, "   ")).toBe(body)
  })
})

// ---------------------------------------------------------------------------
// Plugin setup against a temp project and a fake ctx.

type AddedCommand = {
  name: string
  description: string
  execute: (input: {
    sessionID: string
    prompt: { text?: string }
    delivery: "steer" | "queue"
  }) => Promise<void>
}

type FakeCtx = {
  location: { directory: string }
  command: {
    list: () => Promise<{ data: Array<{ name: string }> }>
    transform: (cb: (editor: { add: (c: AddedCommand) => void }) => void) => Promise<void>
  }
  skill: {
    list: () => Promise<{ data: Array<{ id: string }> }>
    transform: (cb: (editor: { add: (s: Record<string, unknown>) => void }) => void) => Promise<void>
  }
  mcp: {
    transform: (cb: (editor: {
      list: () => Array<[string, unknown]>
      set: (name: string, config: unknown) => void
    }) => void) => Promise<void>
  }
  session: { prompt: (input: Record<string, unknown>) => Promise<unknown> }
}

const makeCtx = (options: {
  existingCommands?: string[]
  existingSkills?: string[]
  existingMcp?: string[]
}): { ctx: FakeCtx; commands: AddedCommand[]; skills: Array<Record<string, unknown>>; mcp: Array<[string, unknown]>; prompts: Array<Record<string, unknown>> } => {
  const commands: AddedCommand[] = []
  const skills: Array<Record<string, unknown>> = []
  const mcp: Array<[string, unknown]> = []
  const prompts: Array<Record<string, unknown>> = []
  const ctx: FakeCtx = {
    location: { directory: "" },
    command: {
      list: () => Promise.resolve({ data: (options.existingCommands ?? []).map((name) => ({ name })) }),
      transform: async (cb) => cb({ add: (c) => commands.push(c) }),
    },
    skill: {
      list: () => Promise.resolve({ data: (options.existingSkills ?? []).map((id) => ({ id })) }),
      transform: async (cb) => cb({ add: (s) => skills.push(s) }),
    },
    mcp: {
      transform: async (cb) =>
        cb({
          list: () => (options.existingMcp ?? []).map((name) => [name, {}] as [string, unknown]),
          set: (name, config) => mcp.push([name, config]),
        }),
    },
    session: { prompt: async (input) => (prompts.push(input), {}) },
  }
  return { ctx, commands, skills, mcp, prompts }
}

let project = ""
const writeProject = async (files: Record<string, string>) => {
  project = await mkdtemp(path.join(tmpdir(), "copilot-bridge-test-"))
  for (const [rel, content] of Object.entries(files)) {
    const file = path.join(project, rel)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, content)
  }
}

beforeAll(async () => {
  await writeProject({
    ".github/mcp.json": JSON.stringify({
      mcpServers: {
        atlassian: { type: "http", url: "https://mcp.atlassian.com/v2/mcp", tools: ["*"] },
        native: { type: "http", url: "https://native.example.com" },
      },
    }),
    ".github/skills/debug-start/SKILL.md": SKILL(
      `name: debug-start
description: 啟動 debug 流程
argument-hint: <ISSUE_KEY>
disable-model-invocation: true`,
      "本次參數：$ARGUMENTS\n\n讀取同目錄的 [command.md](command.md)。",
    ),
    ".github/skills/debug-start/command.md": "# /debug-start — 開案階段\n\n參數：`$ARGUMENTS` = issue key。\n\n缺參數時：向使用者要 key。",
    ".github/skills/debug-flow/SKILL.md": SKILL(
      `name: debug-flow
description: debug 流程的共用參考`,
      "共用參考內文。",
    ),
    // A native command name: the bridge must not add a second one.
    ".opencode/commands/debug-flow.md": "native command",
    // A bare directory in .github/skills without SKILL.md must be ignored.
    ".github/skills/not-a-skill/placeholder.txt": "ignored",
  })
})

afterAll(async () => {
  await rm(project, { recursive: true, force: true })
})

describe("readCopilotConfig", () => {
  test("loads MCP servers and SKILL.md files from .github", async () => {
    const { mcpServers, skills } = await readCopilotConfig(project)
    expect(Object.keys(mcpServers).sort()).toEqual(["atlassian", "native"])
    expect(skills.map((s: SkillSource) => s.name).sort()).toEqual(["debug-flow", "debug-start"])
    expect(skills.find((s) => s.name === "debug-start")?.modelInvocation).toBe(false)
    expect(skills.find((s) => s.name === "debug-flow")?.modelInvocation).toBe(true)
  })
})

describe("plugin setup", () => {
  test("no .github configuration means no registrations", async () => {
    const empty = await mkdtemp(path.join(tmpdir(), "copilot-bridge-empty-"))
    const { ctx, commands, skills, mcp } = makeCtx({})
    ctx.location.directory = empty
    await plugin.setup?.(ctx as never)
    expect(commands).toHaveLength(0)
    expect(skills).toHaveLength(0)
    expect(mcp).toHaveLength(0)
    await rm(empty, { recursive: true, force: true })
  })

  test("bridges MCP, commands, and model-invocable skills; native definitions win", async () => {
    const { ctx, commands, skills, mcp } = makeCtx({
      existingCommands: ["debug-flow"],
      existingSkills: ["debug-flow"],
      existingMcp: ["native"],
    })
    ctx.location.directory = project
    await plugin.setup?.(ctx as never)

    // Only the gap: atlassian is new, native already exists.
    expect(mcp).toEqual([
      ["atlassian", { type: "remote", url: "https://mcp.atlassian.com/v2/mcp" }],
    ])

    // debug-start is a command (disable-model-invocation), debug-flow is
    // taken natively, so exactly one command and no skills are registered.
    expect(commands.map((c) => c.name)).toEqual(["debug-start"])
    expect(commands[0]?.description).toBe("啟動 debug 流程 <ISSUE_KEY>")
    expect(skills).toHaveLength(0)
  })

  test("the bridged command inlines command.md and substitutes $ARGUMENTS across both", async () => {
    const { ctx, commands, prompts } = makeCtx({ existingCommands: ["debug-flow"] })
    ctx.location.directory = project
    await plugin.setup?.(ctx as never)

    await commands[0]!.execute({
      sessionID: "ses-1",
      prompt: { text: "ATEST-8479" },
      delivery: "steer",
    })
    expect(prompts).toHaveLength(1)
    expect(prompts[0]).toMatchObject({
      sessionID: "ses-1",
      text: "本次參數：ATEST-8479\n\n讀取同目錄的 [command.md](command.md)。\n\n# /debug-start — 開案階段\n\n參數：`ATEST-8479` = issue key。\n\n缺參數時：向使用者要 key。",
      delivery: "steer",
    })

    // Without arguments the placeholders stay for the model to act on.
    await commands[0]!.execute({ sessionID: "ses-1", prompt: {}, delivery: "queue" })
    expect(prompts[1]).toMatchObject({
      text: "本次參數：$ARGUMENTS\n\n讀取同目錄的 [command.md](command.md)。\n\n# /debug-start — 開案階段\n\n參數：`$ARGUMENTS` = issue key。\n\n缺參數時：向使用者要 key。",
    })
  })

  test("a model-invocable skill is registered when no native skill exists", async () => {
    const { ctx, skills } = makeCtx({ existingCommands: ["debug-flow"] })
    ctx.location.directory = project
    await plugin.setup?.(ctx as never)
    const flow = skills.find((s) => String(s.name).includes("debug-flow"))
    expect(flow).toMatchObject({
      description: "debug 流程的共用參考",
      content: "共用參考內文。",
    })
    expect(String(flow?.path)).toBe(path.join(project, ".github/skills/debug-flow/SKILL.md"))
  })
})
