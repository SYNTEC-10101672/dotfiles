# VENDORED

第三方 skills/commands 的 vendor 基準線記錄（matt 系列、humanlayer 系列、pstack 系列、herdr skill）：每個 vendored 項目的 upstream path、版本基準、包裝形式與本地客製。包裝形式詞彙（model skill、dual-entry、user-only 入口、wrapper command、flag 包裝 skill 目錄）定義於 repo 根目錄 `GLOSSARY.md`；user-only 入口自包含化的決策見 ADR-0001（flag 包裝形式見 ADR-0013）。

**目前基準：[mattpocock/skills v1.3.2](https://github.com/mattpocock/skills/tree/v1.3.2) @ `d1478fc`**（升級方式：checkout upstream tag 後逐項 diff，保留記錄於此的本地差異）。

## Skills（`opencode/skills/`）

Upstream frontmatter 保持原文（含 `name:`）；目錄內含 upstream 的參考檔。狀態「zero-diff」= 與 upstream v1.3.2 對應目錄 `diff -r` 為零。

herdr skill 的 upstream 為本機 herdr binary 的 `herdr --skill` 輸出，基準 = **herdr 0.9.5**；升級 = 對新版輸出 diff 後重新 vendor（SKILL.md 為逐字輸出，含 HERDR_ENV guard 原文）。

| skill | upstream path | 形式 | v1.3.2 狀態 | 客製 |
|---|---|---|---|---|
| codebase-design | `skills/engineering/codebase-design` | model skill | SKILL.md + 參考檔同步 | `agents/openai.yaml` 未 vendor |
| code-review | `skills/engineering/code-review` | model skill | 本地客製 | OpenCode subagents 一律在背景執行；兩軸仍用各自的新 context 並行 review，等兩份報告都回來再彙整 |
| diagnosing-bugs | `skills/engineering/diagnosing-bugs` | model skill | zero-diff | 無 |
| domain-modeling | `skills/engineering/domain-modeling` | model skill（dual-entry 內容 home） | zero-diff | 無（`CONTEXT-FORMAT.md` 已隨 v1.3.1 改名 `GLOSSARY-FORMAT.md`，見 ADR-0004） |
| grilling | `skills/productivity/grilling` | model skill（dual-entry，grill-me / grill-with-docs 的內容來源） | zero-diff | 無 |
| herdr | `herdr --skill`（本機 binary 輸出） | model skill | herdr 0.9.5 逐字同步 | 無 |
| prototype | `skills/engineering/prototype` | model skill | SKILL.md + 參考檔同步 | `agents/openai.yaml` 未 vendor |
| research | `skills/engineering/research` | model skill | body 本地客製 | 可派 subagent 時在背景研究；已是 subagent 或無法委派時，直接執行同一套研究步驟，確認 Markdown 結果已儲存並回報路徑 |
| tdd | `skills/engineering/tdd` | model skill | zero-diff | 無（v1.3.1 sync 補回 `agents/openai.yaml`） |
| writing-for-agents | `skills/productivity/writing-for-agents` | model skill | zero-diff | 無 |

## Commands（`opencode/commands/`）

User-only 入口的改裝規則（ADR-0001）：剝除 `name:` 與 `disable-model-invocation`，其餘內文保持 upstream 原文，例外列於下表；需要參數的加 `argument-hint` 與 `$ARGUMENTS` 帶入行；upstream 引用的獨立參考檔以 `markdown` fenced block 內聯為附錄，`[file](./file.md)` 連結改寫為 in-page anchor。body 指定輸出語言為英文者，得以檔尾附加「本地客製（非 upstream）」段覆寫語言（upstream 段落維持逐字同步；案例：wait-what）。

| command | upstream path | 形式 | v1.3.2 狀態 | 客製 |
|---|---|---|---|---|
| grill-me | `skills/productivity/grill-me` | wrapper command | — | 薄轉發：`$ARGUMENTS` → Skill tool `grilling`（body 非 upstream 原文） |
| grill-with-docs | `skills/engineering/grill-with-docs` | wrapper command | — | 薄轉發：`$ARGUMENTS` → Skill tool `grilling` + `domain-modeling`（body 非 upstream 原文） |
| handoff | `skills/productivity/handoff` | user-only 自包含 | body 原文同步 | 剝 frontmatter；`argument-hint` + `$ARGUMENTS`（next session purpose） |
| implement | `skills/engineering/implement` | user-only 自包含 | body 同步至 upstream [`fe3b143`](https://github.com/mattpocock/skills/commit/fe3b143d813e0d9f0b22531e4e4c5f239745d643)（先 commit 再 review） | 剝 frontmatter；檔尾附加「本地客製（非 upstream）」段，開工前記下 `HEAD` 的 SHA，提交本次實作後明確傳給 `code-review` 作為 fixed point |
| implement-spec | `skills/engineering/implement-spec` | user-only 自包含 | body 原文同步 | 剝 frontmatter；`argument-hint` + `$ARGUMENTS`（spec or tickets） |
| improve-codebase-architecture | `skills/engineering/improve-codebase-architecture` | user-only 自包含 | body + 附錄同步 | 剝 frontmatter；`HTML-REPORT.md` 內聯為 `#html-report-format` 附錄（內容逐字一致） |
| retro | `skills/engineering/retro` | user-only 自包含 | body 原文同步 | 剝 frontmatter；`argument-hint` + `$ARGUMENTS`（session，預設 current） |
| setup-matt-pocock-skills | `skills/engineering/setup-matt-pocock-skills` | user-only 自包含 | body + 附錄同步 | 剝 frontmatter；5 個參考檔（issue-tracker github/gitlab/local、triage-labels、domain）內聯為附錄（內容逐字一致，anchor 連結化） |
| teach | `skills/productivity/teach` | user-only 自包含 | body 本地客製 + 附錄同步 | 剝 frontmatter；`argument-hint` + `$ARGUMENTS`；內聯 4 個 format 附錄，格式連結指向對應附錄（RESOURCES-FORMAT 內 `[SKILL.md](./SKILL.md)` 改寫為 `#philosophy`）；併入 upstream main 新增的引用規則一行（Only cite URLs you have opened this session，v1.3.2 後新增）；檔尾本地客製段：課本品質規則（一句一重點、三明治結構、SVG 禁 ASCII art、坡度檢查、練習答案入課本）＋課後檢查 `scripts/teach-check.py`；workspace 路徑以專案指定位置為準（本 repo 的 herdr 教學 workspace 見根目錄 `AGENTS.md`），未指定時才用呼叫目錄 |
| to-questionnaire | `skills/productivity/to-questionnaire` | user-only 自包含 | body 原文同步 | 剝 frontmatter；`argument-hint` + `$ARGUMENTS`（questionnaire topic） |
| to-spec | `skills/engineering/to-spec` | user-only 自包含 | body 原文同步 | 僅剝 frontmatter |
| to-tickets | `skills/engineering/to-tickets` | user-only 自包含 | body 本地客製 | 剝 frontmatter；只允許建立 parent–child 關係所需的變更，依 tracker 使用原生關係或文件指定的替代方式；不得關閉或做其他編輯 |
| wait-what | `skills/productivity/wait-what` | user-only 自包含 | body 原文同步（檔尾附加本地段） | 剝 frontmatter；檔尾附加「本地客製（非 upstream）」段覆寫輸出語言為繁中（upstream 段落逐字同步，無參數語意，不加 `argument-hint`） |
| wayfinder | `skills/engineering/wayfinder` | user-only 自包含 | body 本地客製 | 剝 frontmatter；map 與 ticket 操作依 tracker doc，ticket type 的儲存規則集中在 Tickets，每張 resolved ticket 只加一筆 context pointer；無法委派時直接呼叫 `research`；Local Markdown 用檔案路徑、`Type:` 和 `Status:`，`research/<name>` branch 留在本地；hosted tracker 保留 `wayfinder:` labels 與 push branch、不開 PR |
| writing-beats | `skills/in-progress/writing-beats` | user-only 自包含（upstream in-progress bucket） | body 原文同步 | 剝 frontmatter；`argument-hint` + `$ARGUMENTS`（raw material path） |
| writing-fragments | `skills/in-progress/writing-fragments` | user-only 自包含（upstream in-progress bucket） | body 原文同步 | 剝 frontmatter；`argument-hint` + `$ARGUMENTS`（fragments-save-path） |
| writing-shape | `skills/in-progress/writing-shape` | user-only 自包含（upstream in-progress bucket） | body 原文同步 | 剝 frontmatter；`argument-hint` + `$ARGUMENTS`（raw material path） |

## humanlayer 系列（`opencode/commands/`）

**來源：[humanlayer/skills](https://github.com/humanlayer/skills)** main @ `bba9d13`（2026-09-12；upstream 無 release tag，以 commit 為基準，升級 = 對 commit diff）。

| command | upstream path | 形式 | 客製 |
|---|---|---|---|
| show-me | `plugins/show-me/skills/show-me/SKILL.md` | user-only 自包含 | 剝 `name:`/`disable-model-invocation`，改掛 opencode command `description`；加 terminal 環境說明行（inline Mermaid 不渲染）；Mermaid inline 節改寫為 .md artifact（`mkdir -p /tmp/opencode/show-me`、寫 `{description}.md`、印路徑 — VSCode markdown preview 觀看、GitHub-paste-ready）；新增 SVG 格式條目（`{description}.svg` + 一行 `{description}.md` 內嵌 `![]()`，手算座標、mermaid 表達不了的圖用）；guidance 加媒體樓梯（text/diff → mermaid → SVG → HTML，影片非 show-me 媒體）；HTML artifact 同目錄寫 `{description}.html` + 印路徑、移除 `open`（headless server）；text 格式、diff、guidance 保持 upstream 原文；artifact 印路徑前跑 `scripts/show-me-check.py`（mermaid 型別、SVG、內部連結，與 teach-check 共用檢查函式） |

## pstack 系列（`opencode/skills/` + `opencode/commands/`）

**來源：[cursor/plugins](https://github.com/cursor/plugins) 的 `pstack/` 目錄** @ `af458a9`（2026-12-03；upstream 無 tag，以 commit 為基準，比照 humanlayer 系列，升級 = checkout 該 commit 後逐項 diff，保留記錄於此的本地差異）。每個 skill 的包裝形式 = flag 包裝 skill 目錄（frontmatter 帶 `disable-model-invocation: true`，實測於 opencode v2.7.0 從 skill listing 隱藏，見 ADR-0013）＋ `commands/` 側同名薄 wrapper；upstream body 逐字同步（英文，含 frontmatter 的 `name:`/`description:` 與 flag 原文），`scripts/`、`references/` 逐字 vendor，本地差異一律記在 SKILL.md 檔尾「本地客製（非 upstream）」段。flag 為 upstream 原文（pstack 本身即 user-invoked 設計），非本地新增。

| 項目 | upstream path | 形式 | 客製 |
|---|---|---|---|
| show-me-your-work | `pstack/skills/show-me-your-work` | flag 包裝 skill 目錄（SKILL.md + `scripts/log.sh` + `references/decision-log-template.tsv` 逐字 vendor）+ wrapper | transcript 審計改讀 `opencode session export $OPENCODE_SESSION_ID`（變數缺席時 `opencode session list` 取最近 session 並在 log 記錄不確定性，取代 upstream 的 `agent-transcripts/` / `~/.cursor/projects/` 路徑）；cross-model reviewer subagent pin `github-copilot/gpt-6.2-sol`（本 harness subagents 一律背景執行）；unslop、encode-lessons-in-structure、poteto-mode Subagents 三個未 port 的引用以尾段一句白話規則取代 |
| create-verification-skill | `pstack/skills/create-verification-skill` | flag 包裝 skill 目錄（SKILL.md + `references/feature-map-example/` 逐字 vendor）+ wrapper | 產出目標 `.cursor/skills/verify-<app>/` 改為 target repo 的 `.opencode/skills/verify-<app>/SKILL.md`（frontmatter 僅 `name:`+`description:`、刻意 model-visible 不加 flag）；Cursor Task subagent 對應為背景 subagent；section 5 的 `/maintain-verification-skill` pointer 由本地同名 wrapper 滿足；Secret Guard：只讀 `.env.example` 型允許檔認識格式，真實憑證一律來自使用者、不讀 read-deny 檔 |
| maintain-verification-skill | `pstack/skills/maintain-verification-skill` | flag 包裝 skill 目錄（SKILL.md 僅此一檔，upstream 無 scripts/references）+ wrapper | step 0 目標定位 `.cursor/skills/verify-*` 改為 `.opencode/skills/verify-*`；step 2 source wave 改每 feature 檔一個背景唯讀 subagent（agent type `explore`）；poteto-models rule file 與 helpers rule source 未 port，以尾段白話規則取代；僅手動觸發（`/maintain-verification-skill`），不排程、不掛進既有 commands |
| show-me-your-work（command） | —（本地自製 wrapper） | wrapper command | 薄轉發：`$ARGUMENTS` → Skill tool `show-me-your-work`（body 非 upstream 原文） |
| create-verification-skill（command） | —（本地自製 wrapper） | wrapper command | 薄轉發：`$ARGUMENTS` → Skill tool `create-verification-skill`（body 非 upstream 原文） |
| maintain-verification-skill（command） | —（本地自製 wrapper） | wrapper command | 薄轉發：`$ARGUMENTS` → Skill tool `maintain-verification-skill`（body 非 upstream 原文） |

上游授權 MIT（(c) 2026 Lauren Tan，`pstack/LICENSE`），attribution 保留在各 SKILL.md 尾段。

## 暫不採用

| upstream skill | 理由 |
|---|---|
| `engineering/ask-matt` | upstream 的 user-invoked router（指引該用哪個 skill）；本環境 skills 總覽即本檔，router 無額外價值 |
| `engineering/pr` | PR body 撰寫（model-invoked）；PR 產出情境罕見，需要時再 vendor |
| `engineering/wizard` | 產生互動式 bash wizard 引導人工步驟（provisioning、credentials）；目前無對應使用場景 |
| `engineering/triage` | issue 分診狀態機（五個 triage label）；本環境 issue tracker 為 local markdown（`.scratch/`，狀態以 `Status:` 行記錄，見 `docs/agents/issue-tracker.md`），label 體系用不上 |

## 自製（非 vendored，不在 vendor 基準內）

- `commands/commit`：自製 command。
- `commands/land`：自製 command。

## 注意事項

- wrapper command（grill-me、grill-with-docs）的 body 是本地薄轉發，升級時不受 upstream body diff 影響，但轉發目標 skill（grilling、domain-modeling）的內容要同步。
- user-only 入口附錄以 `markdown` fence 內聯；upstream 更新參考檔時需同步對應附錄區塊（ADR-0001 記錄的後果）。
