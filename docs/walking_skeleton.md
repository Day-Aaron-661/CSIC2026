# Walking skeleton（CP2）

> **事後補寫：**沒有開 walking skeleton session，也沒有填 worksheet。本頁在 2026-11-29 依 GitHub 上的 PR 紀錄（#8、#9、#10）和成員的說明整理。

- Merged PR：[#8 CP2: shared team scaffold, API contract and work boundaries](https://github.com/Day-Aaron-661/CSIC2026/pull/8)（Wyatt 開於 2026-11-17，Joey approve，2026-11-20 merge）
- 後續：[#9](https://github.com/Day-Aaron-661/CSIC2026/pull/9)（新人端實作）、[#10](https://github.com/Day-Aaron-661/CSIC2026/pull/10)（修正 #9 的 base branch，把新人端 merge 進 `main`，Aaron）
- 進行方式：**沒有開 session。**Wyatt 開 #8，四位成員在群組上確認沒有問題後，就各自認領 A/B/C/D 開始分工。

## 1. 一句話

新人在網頁上問一個專案問題，Mentor 在另一個分頁看到並核准答案，新人重新整理後看到已核准的答案。

## 2. 路徑

新人頁面送出問題 → `POST /api/questions` → 存進 SQLite，狀態 `pending`，附上 placeholder 草稿 → Mentor 頁面 `GET /api/questions?status=pending` → Mentor 編輯並 `POST /api/questions/{id}/review` → 狀態變成 `approved` → 新人頁面重新整理後顯示 Mentor 審核過的答案。

## 3. 做了什麼、連起來了什麼

依 #8 的說明：

- 後端：FastAPI + SQLite 的共用問答與審核 API，8 個自動測試。
- 前端：React/Vite 的新人頁面與 Mentor 頁面外殼，共用一個 HTTP API adapter。
- CI：GitHub Actions 跑後端 pytest 和前端 build。
- 文件：架構、API 合約（`docs/API_CONTRACT.md`）、資料夾分工、團隊工作流程（`docs/TEAM_WORKFLOW.md`）。

## 4. 砍掉和假裝的部分

- **假裝：**AI 回答。草稿是明確標示的 placeholder（`[DEMO PLACEHOLDER — NOT AI GENERATED]`），不是 AI 產生的。
- **砍掉：**RAG 檢索、引用、已核准答案的重用、登入驗證、使用者測試。#8 把這些列為「Still missing」。

最大的取捨記在 `DECISION.md` 2026-11-17「Walking skeleton：AI 先用 placeholder，只連起提問到核准」。

## 5. 一起開 PR

#8 由 Wyatt 開，要求 reviewer 實際執行測試、啟動前後端、走一次「新人提問 → Mentor 核准 → 新人重新整理」，並提出具體意見；由 steward review 後 merge。#8 同時定下 A/B/C/D 的分工資料夾，C 由 Wyatt 選定，其他三個角色之後由成員認領。

## 6. 團隊檢查與反思

沒有一起做團隊檢查。四位成員在群組上確認 #8 沒有問題，PR 上只有 Joey 的 approve，沒有留言或討論；檢查的內容沒有留下紀錄。

回頭看，沒有一起把整條路徑連起來，造成兩個問題：
- #9（新人端）的 base branch 選錯，靠 #10 才 merge 進 `main`。
- 外部 review（#19，2026-11-23）指出：這個分工讓「把 B 的 AI 接到 A 的 API」沒有人負責，`main` 上的 AI 一直到 #24（2026-11-28）才接上。如果當時一起開 session、由四個人一起把各自的部分接上，這兩個問題應該會更早發現。
