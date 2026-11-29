# Merge day（CP2）

> **事後補寫：**E3 上的 worksheet 範本沒有拿來用。本頁在 2026-11-29 merge 完成後，依 GitHub 上的 PR、review 和 issue 紀錄整理。merge plan 與結果另記在 `DECISION.md` 2026-11-29「CP2 merge day：merge plan 與結果」。

- 日期：2026-11-29
- Code steward：Vincent（A）
- 進行方式：沒有另外開會。由 steward 在 GitHub 上依序 review、解衝突和 merge，其他人在 PR 和 issue 上回應（#23 的分工與順序、#26 的整合測試）。

## 參與者

| 成員 | 這天做的事 |
|---|---|
| Vincent（A，steward） | review 並 merge #31、#32、#33、#37、#39；解 #32、#33 的衝突；在合併後的 `main` 用真的 Gemini 跑 #26；開 #34、#35；#30、#36 由 Wyatt review |
| Aaron（D） | #31（D 的 DECISION 條目）、#33（prompt 測試與說明卡）、#37（AI 使用準則）；在 #23 決定 #31 先 merge |
| Joey（B） | #32（B 的 DECISION 條目）；在 #29 決定 `Sources:` 的處理方式 |
| Wyatt（C） | #39（C 的 DECISION 條目）；review 並 approve #30、#36；#26 第 1 輪整合測試 |

## 開始時開著的 PR 和 merge 順序

| 順序 | PR | 內容 | 為什麼排這裡 |
|---|---|---|---|
| 1 | #31 | D 的 DECISION 條目 | 和 #32 都在 `DECISION.md` 最後加條目，先 merge 的不會衝突；D 在 #23 提議先 merge |
| 2 | #32 | B 的 DECISION 條目 | 預期和 #31 衝突，由 steward 解（兩邊都保留，依日期排） |
| 3 | #30 | 使用者測試與設計理由 | 只新增 `docs/` 檔案，不會衝突 |
| 4 | #33 | prompt 測試與說明卡 | 動到 `DECISION.md`，預期和 #32 衝突 |
| 5 | #39、#37 | C 的 DECISION 條目、AI 使用準則 | 傍晚才開，改的檔案互不重疊 |
| 6 | #36 | README 與 CP2 readiness | 最後 merge，內容是整體狀態的總結 |

**不 merge：**#28（Wyatt 的備援原型，標題寫明不要 merge），#38（Aaron 補 README 名字，與 #36 重複，作者自行關閉）。

**今天的「完成」：**所有 CP2 的 PR 都進 `main`、CI 通過；合併後的 `main` 用真的模型跑過一次完整流程（#26）；剩下的問題都開成 issue。

## 結果

- 7 個 PR 全部 merge，最後一個是 #36（`b6d9060`）。
- 預期的衝突都發生在 `DECISION.md`：#32 和 #33 由 steward 解，兩邊的條目都保留、依日期排序，與 `main` 比只有新增。
- #33 修改了 B 負責的 `prompts.py`，PR 有請 B review，但因為時間不夠，在 B review 前就 merge 了。
- #26 在 `e06c73d` 用真的 Gemini 跑完，沒有阻擋流程的錯誤。
- 留到 Phase 3 的 issue：#29（`Sources:` 被預填，B）、#34（頂部橫幅文字錯誤，C）、#35（模型自己加 DRAFT 標示，B）、#40（prompt 測試紀錄放在 `docs/`，會被 AI 當成文件）。

## 反思

- **做得好：**先排好 `DECISION.md` 的 merge 順序，衝突都可預期，解法也一致（依日期排）。合併後的 `main` 有真模型的端到端測試，不只是各自的 PR 通過 CI。
- **可以更好：**四份 DECISION 條目都拖到截止日才開 PR，全擠在同一個檔案尾端，造成連續衝突。#33 在負責人 review 前就 merge。steward 對 #31、#32、#33、#37、#39 的 approve 沒有在 PR 上留下意見。prompt 測試紀錄放進 `docs/` 的問題在 review 時就發現了，但因為時間沒有在 merge 前修。
- **下次：**DECISION 條目在做決定的 PR 裡一起寫；跨負責範圍的修改等負責人 review 再 merge。
