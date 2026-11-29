# Walking skeleton（CP2）

> **事後補寫：**當時沒有填 worksheet。本頁在 2026-11-29 依 GitHub 上的 PR 紀錄（#8、#9、#10）整理；PR 裡看不到的內容（出席、討論、反思）標成「待補」，請當時在場的成員補上。

- Merged PR：[#8 CP2: shared team scaffold, API contract and work boundaries](https://github.com/Day-Aaron-661/CSIC2026/pull/8)（Wyatt 開於 2026-11-17，Joey approve，2026-11-20 merge）
- 後續：[#9](https://github.com/Day-Aaron-661/CSIC2026/pull/9)（新人端實作）、[#10](https://github.com/Day-Aaron-661/CSIC2026/pull/10)（修正 #9 的 base branch，把新人端 merge 進 `main`，Aaron）
- 出席：待補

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

待補。PR 紀錄只看得到 Joey 的 approve，沒有留言或討論。請在場的成員補上：當天誰在、各自負責什麼、遇到什麼問題、學到什麼。

外部 review（#19，2026-11-23）指出：這個分工讓「把 B 的 AI 接到 A 的 API」沒有人負責，`main` 上的 AI 一直到 #24（2026-11-28）才接上。這是 walking skeleton 之後回頭看到的問題。
