---
status: accepted
---

# 舊 issue Content 遷移進 Syntec KB（推翻 ADR-0011 的「不搬」）

ADR-0011 導入時決定舊 `Content` database 與 `NOTE :` 筆記「不動、不搬、不補欄位，直到 RAG 需要時再議」；導入後一週內決定提前搬移：由 agent 逐 issue 頁蒸餾舊內容（Content 條目、頁身段落），「結論進 KB，懸案留 memo」界線不變——蒸餾得出結論的寫成 `Syntec KB` 條目（`Issue` relation 回填來源頁、`Source` 填 issue 頁連結、`Type`/`Tags` 按新 schema 判斷），蒸餾不出結論的留在原 `Content` database 原地不動。遷移不搬移舊資料、不預先複製：舊 `Content` 以歷史檔案形態與 KB 並存；刪除延期，觸發條件＝全部 issue 蒸餾完成且連續 4 週無回頭引用舊 Content，屆時再議是否刪除，非本 ADR 的既定結論。遷移不經人工抽查：品質修正靠日後使用者的認知回饋直接改 KB 條目。進度以 `.scratch/migrate-syntec-kb/` ticket 逐 issue 勾選追蹤，作為分批執行的恢復點。

## Considered Options

- 機械式批次搬移（腳本把 Content 條目全量複製進 KB）：拒絕——每條都進 KB，包含無定案的懸案，違反「結論進 KB，懸案留 memo」界線，KB 變垃圾場，RAG 前提（單一 schema 的乾淨語料）報廢。
- 遷移前 export / duplicate 舊 database 做快照：拒絕——舊資料反正原地不動，快照只在刪除前一刻有必要（Notion trash 另有緩衝）。
- 無結論條目搬進各 issue 頁的 Memo database：拒絕——需在每個舊 issue 頁補建 inline Memo database，動到全量頁面結構，違反「舊資料不動」原則。
- 人工抽查 gate：拒絕——蒸餾量隨 issue 數線性成長，抽查成本常駐；品質靠日後使用回饋修正。

## Consequences

- ADR-0011 的「舊 NOTE 筆記與舊 Content database 不動、不搬」條目由本 ADR 取代。
- 舊 issue 頁不建 Memo database（無結論條目留原 Content，避免動每一頁的結構）。
- 蒸餾由 agent 執行、無人工抽查 gate，KB 早期條目品質依賴回饋修正。
- `Syntec Issue` 中的 template 測試殘留頁（Untitled）於遷移前移除。
- `Tags` 從零開始演化，第一批蒸餾建立初始 tag 集，之後每批「先查後用、沿用優先」。
