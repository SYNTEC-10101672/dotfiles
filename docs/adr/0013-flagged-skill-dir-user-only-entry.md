---
status: accepted
---

# `disable-model-invocation` 實測有效，user-only 入口改用 flag 包裝 skill 目錄（部分 supersede ADR-0001）

ADR-0001 記錄該 flag 在 opencode 1.18.22 + OmO 4.19.4 為 no-op，user-only 入口因此採自包含 `commands/*.md` 並刪除 skill 檔。前提已反轉：opencode v2.7.0 以 control-group listing 探測實測——帶 `disable-model-invocation: true` 的 skill 不出現在 fresh session 的 skill listing，未帶 flag 的對照組 skill 出現，flag 對 model 隱藏有效且 Skill tool 仍可載入。據此 pstack 系列（show-me-your-work、create-verification-skill、maintain-verification-skill，自 cursor/plugins repo 的 `pstack/` 目錄 vendor）改用新包裝形式：upstream skill 目錄原樣 vendor（SKILL.md 逐字同步 + `scripts/`、`references/`），frontmatter 保留 flag，`commands/` 側加同名薄 wrapper 轉發，保持 slash 觸發習慣；本地差異記於 SKILL.md 檔尾「本地客製（非 upstream）」段。本 ADR 僅 supersede ADR-0001 的「刪除 skill 檔以達零 ambient」機制；matt 系列不回改（自包含形式運作中，回改是無收益的 churn，且 ADR-0001 的附錄內聯等後果仍適用於該系列）。

## Considered Options

- 沿用 ADR-0001 自包含形式 port pstack 系列：拒絕——三個 skill 各帶 scripts 與 references 目錄（decision-log script 的 formula-injection 防護是 deterministic 安全控制），內聯成單一 command md 會拆散目錄結構、破壞 upstream diff 對齊。
- `permission.skill: <name>: deny` 藏 skill：拒絕（ADR-0001 已否決的理由不變）——deny 連 Skill tool 載入都擋掉，wrapper 轉發會壞。
- matt 系列一併回改成 flag 包裝形式：拒絕——out of scope；現存自包含 commands 無 ambient 成本問題，改寫只增加驗證負擔。

## Consequences

- pstack 系列的 vendor 基準與 per-item 本地差異記錄於 `opencode/VENDORED.md` 的 pstack 系列節。
- flag 有效性是版本相依事實：升級 opencode 後以同一 control-group 探測複驗（flagged skill 不在 listing、對照組在、wrapper 能載入）再假設其成立。
- ADR-0001 標記 partially superseded（僅刪檔機制條款）；其餘內容（dual-entry 保留、附錄內聯後果）不變。
- GLOSSARY 的 user-only 入口與 wrapper command 詞條隨本 ADR 改寫：user-only 入口不再限自包含形式，wrapper 不再限 grill 系列。
- 探測僅能在 fresh session 執行（subagent session 內無法重現 listing 狀態）；本 ADR 的事實來源是設計期 live 探測，reproduce 步驟如上。
