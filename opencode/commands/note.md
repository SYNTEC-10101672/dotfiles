---
description: "Distill conclusions into a five-part knowledge entry in Notion (Syntec KB or personal Notes KB), from this session or from a named memo; reuses existing tags, confirms routing before write, bootstraps missing structure, ticks the memo's 已整理 checkbox, and returns the page link"
---

# /note — 知識條目保存流程

把定案結論蒸餾成知識條目，存進 Notion。界線：**結論進 KB，懸案留 memo**。

## 模式判斷

- 使用者指名「某個 issue/topic 關於某主題的 memo」→ 先走 **Phase 0（memo 定位與結論判斷）**，再接 Phase 1–5
- 其他（預設）→ 蒸餾本 session，直接從 Phase 1 開始

依照以下階段執行：

## Phase 0: memo 定位與結論判斷（僅指名 memo 時）

1. 定位指名的 issue/topic 頁面（issue 在 `Syntec Issue`、topic 在 `Topics`）。不存在 → 走 Phase 4 bootstrap 補建
2. 在該頁面找 inline Memo database：以 schema 識別（`Name` title＋`已整理` checkbox）。Memo database 是 template 複製的 inline database，**每個 issue/topic 頁各有一份，沒有共用的 data source ID**
3. 以 Name（或主題關鍵字）比對找出指名的 memo row，讀取 row 的 title 與頁面本文
4. 判斷 memo 內容是否含**定案結論**：
   - 有 → 接 Phase 1，蒸餾對象為這則 memo（而非本 session）
   - 沒有（純疑問、擬稿、無定案討論）→ 回報使用者「無結論，memo 保留未整理」，**不建條目、不打勾**，流程結束

## Phase 1: 蒸餾

掃描本 session（memo 模式則為 Phase 0 找到的 memo 內容），只取**定案結論**：

- 收：明確解法、決策、可重複的原則
- 不收：懸案、過程敘述、無定案討論（這些留在對話或 memo，不進 KB）

把結論整理成五段結構（**無則省略**，至少要有「目的」與「結論」）：

1. `## 目的` — 這條知識解決什麼問題
2. `## 情境` — 適用條件與前提
3. `## 結論` — 定案做法或答案
4. `## 細節` — 可操作內容：指令、ID、步驟；讀者照做要知道結果長什麼樣
5. `## 陷阱` — 踩過的坑與規避方式

條目寫作遵循以下四條規則（同步自 `skills/writing-documents/SKILL.md`，更新時同步此區塊）：

> 1. **Orient the reader.** Put the purpose and the outcome, decision, or next action in the first relevant section. Include the context a reader needs without this conversation.
> 2. **Make the details usable.** Use common words in the document's language without adding translations in parentheses. Keep exact commands, identifiers, and glossary terms. Link to existing details rather than repeating them.
> 3. **Show relationships when it helps.** Put the smallest useful visual beside the text it supports.
> 4. **Check the draft before saving.** Scan for jargon and abbreviations; explain each must-keep term at first use with words the reader already knows.

## Phase 2: Tags 查詢與沿用

先查目標 database 的 `Tags` multi-select 現有選項，**沿用優先**：

- 有語意相符的既有 tag 就用它，不造同義新詞
- 僅在沒有同義詞時才提議新 tag
- API 限制：multi-select 選項不會在建立頁面時自動生成。要新 tag，先用 `update_data_source` 把選項加進 schema，再寫入頁面

## Phase 3: 路由建議與確認（單一確認點）

兩個目標，由 agent 建議、**使用者確認後才寫入**：

- **公司邊 `Syntec KB`**：內容只在 Syntec 的 repo 或工作環境有用，掛 `Issue` relation
- **個人邊 `Notes` KB**：通用技術知識，掛 `Topic` relation

識別目標 database 一律以 **properties** 為準：`Type` select（research / how-to / test-result / pitfall / decision）＋ `Issue`（或 `Topic`）relation。**不靠名稱**——頂層同時存在兩個叫 `Notes` 的 database。

向使用者顯示：路由建議與理由、五段草稿、properties 草案（`Type`、`Tags`、`Source`、relation 對象）。一句話可確認或改路由。

memo 模式下 relation 對象已被指名的 issue/topic 決定（issue → `Syntec KB`，topic → `Notes`），agent 確認的內容是條目草稿與 properties，不重問路由。

## Phase 4: bootstrap

確認後檢查缺件，**先查後建**，不重複建已存在的結構：

1. **目標 database 缺** → 照 schema 建立：
   - `Syntec KB`：`Name`（title）、`Type`（select：research / how-to / test-result / pitfall / decision）、`Tags`（multi-select）、`Source`（text：來源 repo、工具名或 URL）、`Issue`（relation → `Syntec Issue`）
   - `Notes`：同上，`Issue` 換成 `Topic`（relation → `Topics`，反向名 `知識`）
   - `Topics`：`Name`（title）、`Status`（status：Not Started / In Progress / Done）、`知識`（reverse relation）
2. **relation 對象缺**（`Syntec Issue` / `Topics`）→ 先建它，再建 relation
3. **topic 條目缺** → 在 `Topics` 建立，**必須帶 `template_id`**：Memo database 是 template 複製的 inline database，不帶 template 建立的 topic 頁面沒有 Memo 區
4. Notion API 限制：database 的 parent 不能是 database（放在一般頁面或頂層）

目前已知位置（失效時退回 properties 識別）：

- `Syntec KB` data source：`collection://4324ac85-5399-810c-bdc4-000be4e89b1f`
- `Notes` data source：`collection://4324ac85-5399-8192-af60-000be9efd507`
- `Topics` data source：`collection://4324ac85-5399-81fa-8cdd-000b28210bcc`
- `Topics` page template（Memo database 來源）：`4324ac85-5399-81a0-9290-fb7132a4112b`

## Phase 5: 存檔回連結

以確認過的 properties 與五段內容建立頁面，**回傳 page link** 給使用者。

memo 模式加一步：建立條目後，把 Phase 0 定位的 memo row 的 `已整理` checkbox 設為 true（update 該 row 的 properties）。

## 重要原則

- 無結論的 memo 不建條目、不打勾，留待之後
- 路由未經使用者確認，不得寫入
- Tags 先查後用，沿用既有詞彙
- 舊筆記與舊 `Content` database 不動、不搬、不補欄位
