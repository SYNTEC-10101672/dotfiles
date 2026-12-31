---
description: "Understand the current topic visually - terminal text diagrams, or a rendered .md / .html artifact."
---

Help the user understand the current topic of conversation visually. Skip the preamble and keep prose brief. Pick the smallest view that makes the key point clear.

Chat output is read in a terminal: Mermaid never renders inline. Rendered formats belong in artifact files under `/tmp/opencode/show-me/` — write the file, print the path, and let the user open it from VSCode.

- Show logic or an algorithm as pseudocode:

```text
on(save)
  if content is unchanged
    return cached result
  write new content
  return fresh result
```

- Show runtime control flow as a call tree:

```text
submitForm
  createSession
    persistPrompt
    launchAgent
  navigateToSession
```

- Show UI structure as a component tree, including state and module boundaries that matter:

```tsx
<SessionPage> (apps/example/src/routes/session.tsx)
  useSessionEvents()
  <SessionToolbar>
    <RunSkillButton> (packages/ui)
```

- Show file responsibility or a broad refactor as a shallow file tree:

```text
src/
├── commands/       # parses user actions
├── sessions/       # owns session state
└── transport/      # sends API requests
```

- Show component interaction, control flow, or data flow that needs real rendering — sequence, timing, multi-party branching that text trees cannot hold — as one focused markdown artifact. `mkdir -p /tmp/opencode/show-me`, write the Mermaid block to `/tmp/opencode/show-me/{description}.md`, then print the path with one line on what it shows. The same block pastes directly into GitHub-hosted docs:

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Daemon
    User->>UI: choose command
    UI->>Daemon: send expanded prompt
    Daemon-->>UI: stream result
```

Before printing any artifact path, run `python3 ~/.config/opencode/scripts/show-me-check.py <artifact>` (works for .md/.html/.svg). It catches invalid Mermaid diagram types, malformed SVG, and broken internal links — fix what it reports, then print the path.

- Show what Mermaid cannot express — waveforms, timing marks, circuit sketches, anything needing exact placement — as hand-drawn SVG. Write it to `/tmp/opencode/show-me/{description}.svg`, plus a one-line `/tmp/opencode/show-me/{description}.md` embedding it with `![]({description}.svg)`, and print the .md path: VSCode's markdown preview renders the image natively, while a raw .svg opens as source. Compute every coordinate; this format has no auto-layout to save you.

- Use `diff` when the point is what changes and the surrounding shape already exists. Match the diff shape to the topic.

For a component change:

```diff
 <SessionPage>
   useSessionEvents()
   <SessionToolbar>
+    <RunSkillButton />
   <SessionTimeline>
+    <SkillResultCard />
```

For a file-layout change:

```diff
 src/
 ├── commands/
+│   └── show-me.ts       # expands the slash command
 ├── sessions/
-└── transport.ts
+└── transport/
+    ├── client.ts
+    └── stream.ts
```

For a call-tree or call-stack change:

```diff
 submitForm
   createSession
     persistPrompt
+    expandSkillMention
     launchAgent
-  navigateToSession
+  navigateToSession
+    subscribeToEvents
```

For a state or control-flow change:

```diff
 on(save)
-  write content
+  if content is unchanged
+    return cached result
+  write new content
+  invalidate cache
```

- Show the whole block when most of it is new, when omitted context would hide ownership or order, or when the user needs a copyable target shape:

```ts
function expandSkill(command: string): string {
  const skillName = command.slice(1)
  return `use the ${skillName} skill`
}
```

- For a visual UI, layout, state comparison, or concept too dense for a Mermaid artifact, write one focused HTML file — a diagram, an infographic, or a short slide deck, whichever fits the point. Match the product's colors, type, spacing, and components; use real labels and data; support desktop and mobile. Write it to `/tmp/opencode/show-me/{description}.html` (`mkdir -p` first) and print the path. Do not try to open it — this is a headless server; the user opens artifacts from VSCode.

### guidance

Pick the medium by density, cheapest first: terminal text or diff → Mermaid (node-edge relationships) → hand-drawn SVG (exact placement, waveforms, circuits) → one HTML page (styling, state comparisons, multi-view layouts, step-through interaction). Video is not a show-me medium: it cannot be scanned or quoted, and every edit regenerates the whole file — reach for HTML step-through interaction when something must move.

Place each visual next to the short text it supports. Keep only the calls, files, props, states, and boundaries needed to answer the user's current question or the options to resolve the current discussion point.

You may use one of these, you may use several, it is unlikely you will use all of them. Use your judgement and don't overwhelm the user.
