// OpenCode Copilot Bridge: expose a project's GitHub Copilot configuration
// (`.github/mcp.json` + `.github/skills/*/SKILL.md`) to OpenCode, so target
// repos only need to maintain the Copilot harness. The harnessskill installer
// (a sibling project) writes that Copilot surface into `.github/`. Native
// OpenCode config always wins; the bridge only fills gaps.
// Copilot frontmatter `disable-model-invocation` is honored by registering the
// entry as a command only (user-only entry), matching the dotfiles convention
// that the flag itself is a no-op in OpenCode core.
import { Plugin, Skill } from "@opencode/plugin"
import { readFile, readdir } from "node:fs/promises"
import path from "node:path"

export type McpServerConfig = { type: "remote"; url: string }

export const parseMcpFile = (raw: string): Record<string, McpServerConfig> => {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return {}
  }
  const servers = (parsed as { mcpServers?: Record<string, Record<string, unknown>> } | null)
    ?.mcpServers
  if (!servers || typeof servers !== "object") return {}
  const result: Record<string, McpServerConfig> = {}
  for (const [name, server] of Object.entries(servers)) {
    // Copilot writes `type: "http"` (or omits type for URL servers); OpenCode
    // calls the same thing `remote`. Copilot-only fields such as `tools` are
    // dropped, and non-URL servers are skipped: only what OpenCode can express.
    const type = server?.type
    if (type !== "http" && type !== "remote" && type !== undefined) continue
    const url = server?.url
    if (typeof url !== "string" || url.length === 0) continue
    result[name] = { type: "remote", url }
  }
  return result
}

export type SkillSource = {
  name: string
  description: string
  argumentHint?: string
  modelInvocation: boolean
  body: string
  path: string
}

// Copilot command skills add one level of indirection: SKILL.md points at a
// command.md in the same directory holding the real steps. Bridging the
// pointer alone sends the model hunting for a file it cannot locate (the
// markdown link has no directory context), so the command body is inlined
// when present.
export const inlineCommandMd = (body: string, commandMd?: string): string =>
  commandMd === undefined ? body : `${body}\n\n${commandMd}`

const FRONTMATTER = /^---\r?\n(.*?)\r?\n---\r?\n?/s

export const parseSkillFile = (
  raw: string,
  fallbackName: string,
): Omit<SkillSource, "path"> => {
  const match = FRONTMATTER.exec(raw)
  const meta: Record<string, string> = {}
  if (match) {
    for (const line of match[1]!.split(/\r?\n/)) {
      const entry = /^([A-Za-z-]+):\s*(.*)$/.exec(line)
      if (entry) meta[entry[1]!] = entry[2]!
    }
  }
  return {
    // Copilot addresses the skill by the frontmatter name; the directory name
    // is only the fallback when the frontmatter omits it.
    name: meta.name ?? fallbackName,
    description: meta.description ?? "",
    argumentHint: meta["argument-hint"],
    modelInvocation: meta["disable-model-invocation"] !== "true",
    body: match ? raw.slice(match[0].length) : raw,
  }
}

// Substitution mirrors Copilot commands: `$ARGUMENTS` becomes the invocation
// text. When no arguments are given, the placeholder is left in place —
// Copilot command bodies describe their own missing-argument behavior in terms
// of `$ARGUMENTS`, and replacing it with an empty string would garble that.
export const commandText = (body: string, args: string): string =>
  args.trim().length > 0 ? body.replaceAll("$ARGUMENTS", args) : body

export const readCopilotConfig = async (directory: string) => {
  const skillsDir = path.join(directory, ".github", "skills")
  let entries: string[] = []
  try {
    entries = await readdir(skillsDir)
  } catch {
    // No .github/skills: nothing to bridge.
  }
  const skills: SkillSource[] = []
  for (const entry of entries) {
    const file = path.join(skillsDir, entry, "SKILL.md")
    let raw: string
    try {
      raw = await readFile(file, "utf8")
    } catch {
      continue
    }
    const parsed = parseSkillFile(raw, entry)
    let commandMd: string | undefined
    try {
      commandMd = await readFile(path.join(skillsDir, entry, "command.md"), "utf8")
    } catch {
      // Not every skill has a command.md wrapper companion.
    }
    skills.push({
      ...parsed,
      path: file,
      body: inlineCommandMd(parsed.body, commandMd),
    })
  }

  let mcpServers: Record<string, McpServerConfig> = {}
  try {
    mcpServers = parseMcpFile(await readFile(path.join(directory, ".github", "mcp.json"), "utf8"))
  } catch {
    // No .github/mcp.json: MCP side stays untouched.
  }
  return { mcpServers, skills }
}

export default Plugin.define({
  id: "copilot-bridge",
  async setup(ctx) {
    const { mcpServers, skills } = await readCopilotConfig(ctx.location.directory)
    if (Object.keys(mcpServers).length === 0 && skills.length === 0) return

    if (Object.keys(mcpServers).length > 0) {
      await ctx.mcp.transform((editor) => {
        // Native-first: only add servers the project has not configured itself.
        const existing = new Map(editor.list())
        for (const [name, config] of Object.entries(mcpServers)) {
          if (existing.has(name)) continue
          editor.set(name, config)
        }
      })
    }

    // Registry reads before our own transform see only native definitions.
    const existingCommands = new Set((await ctx.command.list()).data.map((c) => c.name))
    const commands = skills.filter((skill) => !existingCommands.has(skill.name))
    if (commands.length > 0) {
      await ctx.command.transform((editor) => {
        for (const skill of commands) {
          editor.add({
            name: skill.name,
            description: skill.argumentHint
              ? `${skill.description} ${skill.argumentHint}`
              : skill.description,
            execute: async ({ sessionID, prompt, delivery }) => {
              await ctx.session.prompt({
                ...prompt,
                sessionID,
                text: commandText(skill.body, prompt.text ?? ""),
                delivery,
              })
            },
          })
        }
      })
    }

    const existingSkills = new Set((await ctx.skill.list()).data.map((s) => s.id))
    const modelSkills = skills.filter((s) => s.modelInvocation && !existingSkills.has(s.name))
    if (modelSkills.length > 0) {
      await ctx.skill.transform((editor) => {
        for (const skill of modelSkills) {
          editor.add({
            id: Skill.ID.make(skill.name),
            name: Skill.Name.make(skill.name),
            description: skill.description,
            path: Skill.Info.fields.path.make(skill.path),
            content: skill.body,
          })
        }
      })
    }
  },
})
