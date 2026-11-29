# Decisions Log

## 2026-09-21 — Initial code steward
**What:** 莊詔允 is the initial code steward for the team.
**Why:** volunteered

## 2026-10-23 — CP1 team charter, problem, design and evaluation plan
**What:**
- **Disagreement resolution:** 意見分歧時採投票表決；2:2 平手時，當週事務由當時的 code steward 決定，整體專案的重大決策由蘇祐生做最後定奪。
- **Definition of done:** 程式碼需經 code steward approve 並成功 merge 進 final project repo 的 main branch；決策需全員達成共識並記錄在 DECISION.md。
- **Communication outside class:** 平時以 LINE 群組溝通；每 2 週於週六晚上透過 Google Meet 開會追蹤進度，每次約 30~60 分鐘。
- **Problem:** 新人不熟悉專案文件與程式碼時找不到即時解答而須頻繁求助 Mentor，Mentor 則需反覆回答相似的基礎問題。
- **Tool design:** 新人提問 → AI 依專案資料生成解答 → Mentor 審核並透過對話修正 → 經確認的解答保留供後續新人檢索複用。
- **Human-AI boundary:** AI 生成初始解答並同步推播給新人與 Mentor；Mentor 審核並校正 AI 的幻覺與錯誤；新人對 AI 解答存疑時可主動求助 Mentor。
- **Evaluation plan:** 以交付第一項 task 的時間與詢問 Mentor 的次數衡量（與受試者平常交付相似難度 task 相比）；最低門檻為提問次數至少降低 40%，且 50% 以上受試者上手時間至少縮短 40%。透過前測／後測問卷與訪談收集資料，受試者為蘇祐生與許懷仁實驗室中新加入的專案人員，以 Email 邀請。

**Why:** 三位實驗室成員的訪談顯示，新人難以判斷哪些程式與自己的任務相關，而直接問 Mentor 成本高且重複、一般 LLM 缺乏專案背景且未經審核；因此設計結合 Mentor 審核與解答複用的工具，並以上手時間與對 Mentor 的依賴程度作為可量化的評估指標。團隊運作規則則讓決策、完成標準與溝通方式有明確依據。

## 2026-11-19 — Mentor 審核框預填 AI 草稿
**Led by:** 張予綸（與 Claude Code 討論後決定）
**What:** Mentor 每題的答案輸入框，一開始就預填該題的 `ai_answer`，Mentor 修改後再按 Approve。AI 草稿不會自動批准，一定要 Mentor 按下 Approve。（#11）
**Why:** Mentor 在草稿上修改，比從頭寫快，符合「AI 起草、Mentor 審核」的設計。捨棄的方案是答案框留空、草稿另外顯示，這樣 Mentor 每次都要複製貼上。已知限制：接上真的 AI 後，`ai_status="failed"` 時預填的會是失敗說明文字，見 2026-11-23「`ai_status` 的 Mentor 端處理另開 PR3」。

## 2026-11-20 — Demo placeholder 草稿暫時不擋批准
**Led by:** 張予綸
**What:** 預填的草稿如果是 `[DEMO PLACEHOLDER — NOT AI GENERATED]`，目前 Mentor 仍然可以直接批准。檢查函式和停用 Approve 的程式已經寫好，但先註解掉（`frontend/src/features/mentor/ReviewCard.jsx`）。（#11）
**Why:** CP2 時後端還沒接上 AI，所有草稿都是 placeholder，這時候擋批准，demo 就沒辦法跑完整個流程。有了 `ai_status` 之後，`placeholder` 要擋批准還是多一步確認，待團隊決定；決定後由 D 改用 `ai_status` 判斷，不再比對文字。

## 2026-11-20 — Mentor 待審佇列自動刷新
**Led by:** 張予綸
**What:** 頁面可見時每 5 秒刷新一次，頁面隱藏時暫停，回到頁面時立刻刷新。每次讀取最多等 15 秒，同一時間只有一個讀取，也保留手動 Refresh。刷新時保留 Mentor 正在編輯的草稿；題目被其他 Mentor 批准時顯示提示，不會無聲消失。（#11）
**Why:** 跟新人端的輪詢做法一致，用兩個瀏覽器 demo 時兩邊都會即時更新。捨棄的方案：只有手動 Refresh（Mentor 會漏看新題目）。

## 2026-11-21 — #11 review 修正：批准進行中照常刷新佇列
**Led by:** 張予綸（回應 reviewer 的 Request changes）
**What:**
- 批准請求還沒回來時，佇列照常刷新。正在批准的那張卡片原樣保留，這次 session 已經批准成功的題目，從讀取結果裡濾掉。
- 讀取進行中又需要重讀時（例如同時批准兩題），先記下來，這次讀完立刻再讀一次，409 的提示才不會晚到。
- 提示文字：批准失敗後又從佇列消失的題目，改用中性說法；錯誤訊息拿掉「Retrying is safe」。
- reviewer 第 5 點（placeholder 一鍵就能批准）不在 #11 改，見 2026-11-20「Demo placeholder 草稿暫時不擋批准」。（#11）

**Why:** 原本批准卡住時，整個佇列會停止更新。採用的修法只改 `features/mentor/`，不用動共用的 `api.js`。捨棄的方案是在 `api.js` 加取消機制，這樣 #11 要先跟隊友協調共用 API，範圍會變大。

## 2026-11-21 — 重用已核准答案：相似答案提示、一鍵帶入、搜尋
**Led by:** 張予綸
**What:** 每張待審卡片列出最多 3 筆相似、而且已經由 Mentor 核准的問答。按「Use as starting point」可以把舊答案帶進答案框；如果草稿已經改過，會先確認再覆蓋。帶入後仍要 Mentor 按 Approve。另外提供搜尋框，可以查所有已核准的答案（唯讀）。批准成功後會重讀已核准清單，剛核准的答案下一題就能用。（#14）
**Why:** 直接對應 Problem：「Mentor 需反覆回答相似的基礎問題」。後端已經有 `GET /api/knowledge`，不用改後端。後端或 AI 的語意檢索（B）、新人端顯示重用的答案（C）不在範圍內。

## 2026-11-21 — 相似答案用前端關鍵字比對，不用 AI
**Led by:** 張予綸
**What:** 在前端計算關鍵字重疊分數：拉丁字母和韓文以單字為單位，漢字和日文假名兩字一組，並去掉停用詞和重音符號。卡片配對和搜尋共用同一個函式，介面上標示「keyword match, not AI」。搜尋時如果拆不出關鍵字（例如只輸入一個中文字），改用子字串比對。（#14，子字串備援是 review 後加的）
**Why:** 不改後端，也不用等 B 的檢索，CP2 前做得完；介面明確標示不是 AI，避免 Mentor 誤會。代價是同一個問題換種說法可能配不到，B 的後端檢索成熟後可以替換。捨棄的方案：A 的 `/api/knowledge?q=` 是整串文字的子字串比對，多個關鍵字或換個說法就找不到；搜尋拆不出關鍵字時提示「請輸入更具體的關鍵字」，不如直接用子字串比對給結果實用。

## 2026-11-21 — 批准請求逾時後不自動重送
**Led by:** 張予綸
**What:** #11 刻意不改 `api.js`，所以批准請求沒有逾時。#14 再替 `api.js` 的 `review()` 和 `knowledge()` 加上可選的 `{ signal }`（HTTP 不變，`docs/API_CONTRACT.md` 同步更新）。批准超過 15 秒沒有回應時，顯示「no reply after 15 seconds; it may still have been saved」、保留草稿、重讀佇列，不會自動重送。（#11、#14）
**Why:** 分兩個 PR 做，#11 就不用先跟隊友協調共用 API。逾時不代表失敗，後端可能已經存好；自動重送可能造成重複批准，或回 409 讓 Mentor 困惑。重讀佇列可以確認實際狀態。

## 2026-11-23 — `ai_status` 的 Mentor 端處理另開 PR3（規劃中，尚未實作）
**Led by:** 張予綸
**What:** A 的 #12 加入 `ai_status`（placeholder／ok／failed）後，#11、#14 不跟著改，由 D 另開 PR3 處理：
- `failed`：答案框留空，顯示失敗原因，停用 Reset，避免 Mentor 直接核准失敗說明文字。
- `placeholder`：等團隊決定要擋批准還是多一步確認。
- `ok`：維持預填。
- 題目從佇列消失時，先查 `GET /api/questions/{id}` 的實際狀態，確認是 `approved` 才顯示「已被審核」，避免佇列被 `limit` 截斷時誤報。

**Why:** A 的改動向下相容，#11、#14 不改也能正常運作；分開做可以讓一個 PR 只做一件事。#24 接上真的 AI 後，`failed` 會變成常見情況，所以 PR3 要優先做。

## 2026-11-28 — 張予綸擔任 #12、#13、#24 的 code steward
**Led by:** 張予綸
**What:** 擔任以下三個 A 的後端 PR 的 code steward：
- #12（versioned schema、AI hook boundary、idempotent submit），2026-11-23：把 D 的 #11、#14 跟 #12 試合併測試，沒有衝突，留下 Comment review。指出待審列表預設只回傳 100 題，超過時最舊的題目不會出現在 Mentor 佇列；也提出 `ai_status="failed"` 的說明文字可以被原封不動核准，以及 `API_CONTRACT.md` 同一段文字的協調。（Approve 由 193193 送出）
- #13（審核狀態轉換、審核歷史），2026-11-23：測試跟 D 的相容性，沒有發現問題，留下 Comment review。確認 `GET /api/questions/{id}/reviews` 的格式足以顯示審核紀錄，並說明如果要開放修改已核准答案，後端需要擴充哪些地方。（Approve 由 193193 送出）
- #24（用 `CP2_AI` 選擇 AI generator、加入 Claude），2026-11-28：跟當時的 main 合併測試，後端 102 passed、1 skipped，前端 build 成功、e2e 45 passed，並實際操作沒有 key、模型正常回覆、`CP2_AI` 打錯字三種情況。留下 4 則逐行建議（呼叫逾時、profile 設定錯誤時的錯誤代碼、AI 與 Mentor 讀取的已核准答案筆數不同、草稿附帶的 Sources 段），之後 Approve。

**Why:** 這三個 PR 都改動 Mentor 端依賴的 API 或行為（`ai_status`、審核的 409、AI 草稿內容），由負責 Mentor 端的成員檢查相容性最直接。
