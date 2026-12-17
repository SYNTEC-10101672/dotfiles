---
status: accepted
---

# 知識集中於平坦 KB database，掛勾頁以 relation 顯示

技術知識（可重複的解法、決策、原則）此前累積在對話與 issue 過程中，任務結束即流失；散落的 `NOTE :` 筆記無固定欄位（type、tags、source），無法過濾檢索，也沒有為未來 RAG 預留統一 schema。決策：公司邊與個人邊各一組「掛勾 database（`Syntec Issue` / `Topics`）＋ 知識 database（`Syntec KB` / `Notes`）」，知識條目集中存放於平坦的知識 database（欄位：`Name`、`Type` select、`Tags` multi-select、`Source` text、掛勾 relation），issue / topic 掛勾頁面不持有自己的知識副本，僅透過雙向 relation 自動顯示指回自己的條目；手 key 原料（懸案、過程、無定案討論）留在掛勾頁內嵌的 Memo database，與知識分離——收錄界線為「結論進 KB，懸案留 memo」。驅動此形狀的硬約束：Notion template 無法對「本頁」做 self-filter（inline database 的 view 不能以「本頁」為過濾條件），因此掛勾頁要顯示自己的知識只有 relation 一途，filtered view 不可行。集中平坦的另一層動機：單一 schema 的語料基礎是 RAG 第一階段（Notion 原生 search）與之後向量化的前提，per-issue 分散存放會讓 schema 漂移（每個 database 各自長欄位、tags 各自演化），檢索時得跨 N 個 database 聯集。此架構難回頭： relation 已寫進 issue template 與 topic template（template 複製 inline 結構），條目累積後遷移需逐一搬移 relation 與 tags；有真實取捨：relation 顯示把「資料在哪」與「在哪看到」分離，開啟 issue 頁看不到底層 database 的全貌（要去 KB database 本體看全部），且兩個叫 `Notes` 的 database 並存使 API 對目標的識別必須以 properties（`Type` 五選項＋`Issue`/`Topic` relation）為準、不能靠名稱；事後會問為什麼：條目明明「屬於」某個 issue，為什麼不放在該 issue 下面。配套：保存入口為 user-only 指令 `/note`（`opencode/commands/note.md`，見 ADR-0001 自包含慣例），規劃類文件（spec / tickets）本文留在 `.scratch/`，Notion 只收 decision 摘要條目、`Source` 指向本 ADR，資料單份存放。

## Considered Options

- per-issue 子 database（每個 issue / topic 頁內嵌自己的知識 database）：拒絕——知識 schema 分散到 N 個 database，欄位與 tags 無法統一演化，RAG 前提（單一 schema 語料）不成立；跨主題檢索要聯集所有子 database，Notion search 也無法一次撈齊；且 template 無法 self-filter 的約束下，非目標 issue 的知識同樣進不了頁面。
- 雙寫索引（知識存 per-issue 子 database，另同步一份進中央索引 database）：拒絕——同一筆知識兩份存放，更新須同步兩處，遲早漂移成兩個版本；維護成本常駐，收益僅是「中央可搜」，而集中式一次就給。
- knowledge 條目直接寫進掛勾頁 body（不用 database）：拒絕——沒有 properties 就沒有 type / tags / source 過濾，退回 `NOTE :` 筆記的現狀，RAG 無從起步。
- Web Clippings 保存網頁參考：拒絕（既有機制移除）——外部知識改以蒸餾條目進 KB、`Source` 欄放原文連結，外部資料與內部結論進同一個檢索體系。

## Consequences

- 公司邊：`Syntec` 頁下 `Syntec KB` database（`Issue` relation → `Syntec Issue`，反向 relation 自動顯示於每個 issue 頁）；issue template 改版為 inline `Memo` database（`Name`＋`已整理`），舊 inline `Content` database 與 Web Clippings 移除。
- 個人邊同構：頂層（database 不能以 database 為 parent，故與舊 `Notes` 同層）`Topics`＋`Notes` 兩 database，topic template 帶 inline Memo database＋`知識` relation。
- spec 內部矛盾記錄：Out of Scope 曾寫「個人邊 Memo 機制先不做」，Implementation Decisions 則載明 topic template 帶 inline Memo database；實作依後者（個人邊與公司邊同構上線）。
- 認識目標 database 一律以 properties 為準（`Type` select 五選項＋`Issue`/`Topic` relation），不靠名稱——頂層同時存在兩個叫 `Notes` 的 database。
- 標籤治理：tags 集中在單一 database 內演化，配合 `/note` 的「先查後用、沿用優先」規則，避免同義詞分岔（如 `systemd` / `systemd-service`）。
- 舊 `NOTE :` 筆記與舊 `Content` database 不動、不搬、不補欄位——導入零風險，新舊並存直到 RAG 需要時再議。（此條已由 ADR-0012 取代：導入後一週內決定提前遷移，舊資料仍原地不動，以 agent 蒸餾方式轉入 KB。）
- 回退路徑：git history（`/note` 指令）＋ Notion 端結構為 live 資料，條目累積後回頭成本隨條目數線性增長——此為「難回頭」判準的來源，也是本 ADR 存在的理由。
