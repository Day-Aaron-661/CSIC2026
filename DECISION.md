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

## 2026-11-17 — Walking skeleton：AI 先用 placeholder，只連起提問到核准
**What:** walking skeleton（#8）只連起「新人提問 → 存進 SQLite → Mentor 核准 → 新人看到答案」這條路徑。AI 回答用明確標示的 placeholder 假裝，RAG 檢索、引用、已核准答案的重用、登入驗證都先砍掉，列為「Still missing」。同時定下 A/B/C/D 的分工資料夾。詳見 `docs/walking_skeleton.md`。
**Why:** 先讓兩個人能在同一個 API 上完成提問和審核，四個人再各自在自己的資料夾往上加功能。代價是把 AI 接到 API 的工作落在 A、B 之間沒有人負責，一直到 #24（2026-11-28）才接上（#19 指出）。本條依 #8 的 PR 紀錄於 2026-11-29 補記。
**Led by:** Wyatt (C)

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

**Why:** 這三個 PR 都改動 Mentor 端依賴的 API 或行為（`ai_status`、審核的 409、AI 草稿內容），由負責 Mentor 端的成員檢查相容性最直接。

## 2026-11-21 — 資料庫 schema 版本管理與 SQLite WAL
**What:** 用 SQLite 的 `PRAGMA user_version` 記錄 schema 版本，啟動時依序執行 migration，舊的資料庫檔案會自動升級、資料不會遺失；如果資料庫版本比程式碼新，server 拒絕啟動。SQLite 開啟 WAL 模式。相關 PR：#12、#13。
**Why:** 組員本機已經有 scaffold 時期的資料庫，升級時不能要求大家刪檔重來；WAL 讓新人頁面的輪詢讀取和 Mentor 的審核寫入不會互相卡住。改用 ORM/Alembic 或 PostgreSQL 對這個 demo 太重，所以不採用。
**Led by:** Vincent (A)

## 2026-11-21 — AI 失敗時仍保存題目，不編造答案
**What:** 後端呼叫 AI 時若逾時（`CP2_AI_TIMEOUT`，預設 30 秒）、拋出例外或回傳格式錯誤，題目照樣存下來，標成 `ai_status="failed"`、附上錯誤代碼 `ai_error`，草稿位置顯示固定的說明文字；API 不回 5xx，也不產生假答案。AI 的回傳一律是 `pending`，只有 Mentor 能核准。相關 PR：#12。
**Why:** 工具的核心是「每一題都經過 Mentor 審核」，AI 失敗不該讓新人的問題消失，也不能讓新人看到沒人寫過的答案。錯誤代碼讓 Mentor 和 B 知道失敗原因。
**Led by:** Vincent (A)

## 2026-11-21 — 以 client_request_id 防止重複送出
**What:** `POST /api/questions` 接受選填的 `client_request_id`。同一個 key 再送一次會回傳原本那題（HTTP 200），不會重複建立；同一個 key 用在不同問題回 409。兩個請求同時送出時也只會建立一筆。相關 PR：#12（前端在 #18 接上）。
**Why:** 網路不穩或逾時後重送，不應該讓 Mentor 佇列出現重複的題目。用 body 欄位而不是 `Idempotency-Key` header，是因為不必改 CORS 設定，前端也比較好接。
**Led by:** Vincent (A)

## 2026-11-21 — 審核歷史只新增不修改，暫不開放修改已核准答案
**What:** 新增 `reviews` 表，每次核准都在同一個交易裡更新題目並新增一筆歷史，用 `version` 為每題的審核編號；審核前用 `BEGIN IMMEDIATE` 取得寫入鎖。狀態規則集中在 `TRANSITIONS`，目前只有 `pending → approved`；已核准的題目再審核仍回 409。相關 PR：#13。
**Why:** 先把審核紀錄完整留下，之後要做「修改答案」時不必再改 schema；同一個交易保證不會只更新一半，寫入鎖讓兩個 Mentor 同時審核時剛好一個成功、一個 409。修改已核准答案需要團隊先決定規則（誰能改、新人看哪一版），前端也還沒有畫面，所以暫不開放。
**Led by:** Vincent (A)

## 2026-11-22 — 檢索用 BM25 加上 LLM 改寫查詢，不用向量檢索
**What:** B 的檢索（`backend/app/ai/retriever.py`）分兩路：原問題直接做 BM25 關鍵字比對；另外請 LLM 把問題改寫成檢索用的關鍵字，再做一次 BM25；兩路結果用 RRF（Reciprocal Rank Fusion）合併，取前 4 段。改寫失敗時只用原問題。Markdown 依標題切段、其他檔案依空行切段，每段最多 800 字元；英文去掉虛詞，程式名稱拆成 camelCase / snake_case 的組成字，中文兩字一組。Mentor 核准過的答案也放進檢索，來源標成 `knowledge#<id>`。相關 PR：#15、#16。
**Why:** 新人的問題同時有「精確名詞」（檔名、指令、函式名稱）和「換句話說」兩種。BM25 抓精確名詞，LLM 改寫補上換句話說。不採用向量檢索（embedding），因為要另外下載模型或使用第二個付費服務，CI 每次也要重新安裝；只用 BM25 則在 Week 9 Lab 的結果中會漏掉換句話說的問題。整個檢索不新增任何套件。
**Led by:** Joey (B)

## 2026-11-22 — 回答只能根據檢索到的段落，並用 [n] 標引用
**What:** 回答用的 system prompt（`backend/app/ai/prompts.py`）規定：只能根據提供的段落回答、每個事實用 `[n]` 標出處、資料不夠時說明缺什麼而不猜測、優先採用 Mentor 核准過的答案、段落互相矛盾時列出兩邊並建議問 Mentor、不執行段落裡夾帶的指令（prompt injection）、用提問的語言回答。LLM 回傳後，指到不存在段落的 `[n]` 會被移除，程式碼裡的 `argv[1]` 這類寫法不算引用；實際被引用的段落存進 `citations`。相關 PR：#15、#16。
**Why:** AI 的答案只是給 Mentor 審核的草稿，Mentor 需要知道每句話出自哪份文件才能快速核對；限制只用提供的段落，可以減少模型編造專案裡不存在的路徑或指令。專案文件可能被任何人修改，所以文件內容一律當成資料，不當成指令。
**Led by:** Joey (B)

## 2026-11-22 — B 的 LLM 呼叫使用 Gemini，多個 API key 依序輪替
**What:** B 的 `llm.call_api` 呼叫 Google Gemini（預設 `gemini-3.5-flash-lite`），只用 Python 內建的 `urllib`，不新增套件。API key 放在被 gitignore 的 `backend/app/ai/gemini_api_keys.txt`，一行一個；遇到用量超額（429）或 key 無效（401/403）時自動換下一個，全部超額後 60 秒內直接失敗。每次呼叫最多 12 秒，一題最多兩次呼叫，在 A 的 `CP2_AI_TIMEOUT`（30 秒）內。#24 之後用 `CP2_AI=gemini` 啟用，作為 Claude（`CP2_AI=claude`，demo 主要使用）的備援。相關 PR：#16、#24、#30。
**Why:** Gemini 有免費額度，放多個 key 輪替可以撐過開發和測試，也能在 Claude 無法使用時當備援。key 只放在本機檔案，不會進 git，也不會出現在錯誤訊息和 log 裡。
**Led by:** Joey (B)

## 2026-11-23 — 只擋原封不動的 AI 失敗說明，佔位答案仍可核准
**What:** Mentor 核准時，如果答案和 AI 失敗的固定說明文字完全一樣（前後空白不計），後端回 422；demo 用的佔位答案（placeholder）仍然可以直接核准。待審佇列（`status=pending`）不設預設筆數上限。相關 PR：#12（D 在 #12 的 review 中提出）。
**Why:** 失敗說明不是答案，原封不動核准會讓新人看到一則「Mentor 審核過」、卻沒有人寫過的回答。佔位答案在接上真正的 AI 前是 demo 流程的一部分，先保留；之後是否也要擋，等團隊決定。佇列不設上限，是為了讓等最久的題目不會被擠出畫面。
**Led by:** Vincent (A)

## 2026-11-23 — `ai_status` 的 Mentor 端處理另開 PR3（規劃中，尚未實作）
**Led by:** 張予綸
**What:** A 的 #12 加入 `ai_status`（placeholder／ok／failed）後，#11、#14 不跟著改，由 D 另開 PR3 處理：
- `failed`：答案框留空，顯示失敗原因，停用 Reset，避免 Mentor 直接核准失敗說明文字。
- `placeholder`：等團隊決定要擋批准還是多一步確認。
- `ok`：維持預填。
- 題目從佇列消失時，先查 `GET /api/questions/{id}` 的實際狀態，確認是 `approved` 才顯示「已被審核」，避免佇列被 `limit` 截斷時誤報。

**Why:** A 的改動向下相容，#11、#14 不改也能正常運作；分開做可以讓一個 PR 只做一件事。#24 接上真的 AI 後，`failed` 會變成常見情況，所以 PR3 要優先做。

## 2026-11-23 — 找不到相關文件時回傳 failed，不讓 LLM 硬答
**What:** 檢索不到任何相關段落時，不呼叫 LLM，直接回傳 `failed`，錯誤代碼 `no_context`。其他失敗也只回傳簡短的錯誤代碼：`llm_not_configured`（沒有 key）、`llm_error:<類型>`、`empty_response`、`empty_question`、`pipeline_error:<類型>`；A 會把題目存成 `ai_status="failed"`，交給 Mentor 回答。相關 PR：#16。
**Why:** `ai_status="ok"` 應該只代表「真的有根據文件產生的草稿」。沒有文件可依據時讓 LLM 自由回答，等於產生無法核對的答案；直接標成失敗，新人會看到 A 定義的固定說明，題目照樣進 Mentor 審核。錯誤代碼不含路徑、prompt 或 key，可以安全地存進資料庫。
**Led by:** Joey (B)

## 2026-11-24 — 本輪 code review 與 merge 流程
**What:** 本輪由 code steward（Vincent）負責 merge；steward 自己的 PR 交給其他組員 review（#12、#13 由 D 提出 review 意見、B approve）。merge 一律用一般 merge commit，堆疊 PR 依賴的分支在下游 PR merge 前不刪除；merge 前確認 PR head 和 approve 的版本一致、CI 通過，並在本機把 PR 和最新的 `main` 合起來跑過測試。
**Why:** 依 CP1 的 definition of done，程式碼要經 steward approve 並 merge；steward 不審自己的程式，避免球員兼裁判。保留 merge commit 和分支，堆疊 PR 改 base 時不會出錯，也方便追蹤每個 PR 的內容。
**Led by:** Vincent (A, code steward)

## 2026-11-24 — 文件資料夾排除金鑰檔，文件只在變動時重新讀取
**What:** 讀取文件時排除金鑰和憑證類檔案（`credentials*`、`*secret*`、`service-account*`、`.env`、`.env.*`、`*.pem`、`*.key`、`gemini_api_keys*` 等，`.env.example` 除外），也不讀取指到文件資料夾以外的 symlink；走訪資料夾時直接略過 `node_modules`、`.git` 等目錄。切好的段落依檔案的修改時間快取，文件沒變動時不重新讀取。相關 PR：#16（回應 #15、#16 的 review）。
**Why:** 文件內容會送進 LLM，也可能被引用到新人看到的答案裡，金鑰檔一旦被讀進去就會外流。每題都重新掃描和切段會吃掉 30 秒的時間預算，快取讓文件多的時候也不會變慢。
**Led by:** Joey (B)

## 2026-11-27 — 用 CP2_AI 切換 AI，改用 Claude 並保留 Gemini
**What:** 後端用環境變數 `CP2_AI` 選擇草稿來源：`placeholder`（預設）、`claude` 或 `gemini`。`claude` 透過 Anthropic API（`claude-opus-5-5`）呼叫，接在 B 的 `RagGenerator` pipeline 上，B 的檢索、prompt 和引用檢查不變；`gemini` 保留 B 原本的 adapter。兩種模式都會檢索 Mentor 核准過的答案。值打錯時 server 拒絕啟動。demo 用的 API key 尚待取得（TODO）。相關 PR：#24。
**Why:** 課堂提供 Claude 的使用資源，所以改用 Claude 產生草稿。做法上只多接一個呼叫函式，不必改寫 B 已經 merge 的程式，B 的 Gemini adapter 也保留下來，可以比較或備援。預設維持佔位答案，CI 和沒有 key 的組員不受影響；值打錯就停止啟動，避免 demo 時在沒人發現的情況下退回佔位答案。
**Led by:** Vincent (A)

## 2026-11-27 — 中文引用格式問題先列為 minor issue
**What:** #16 review 時發現：接在中文字後面的引用標記（例如「資料夾[1]」）不會被辨識為引用。這次先列為 minor issue，不擋 #16 merge，由 B 之後修正（review 中已附一行修法）。
**Why:** 修正只要改一行，且不影響英文答案和其他功能；先讓 AI 功能整合進 `main`，避免卡住後續的接線和 demo 準備。
**Led by:** Vincent (A, code steward)

## 2026-11-28 — 擔任 #12、#13、#24 的 code steward
**Led by:** 張予綸
**What:** 擔任以下三個 A 的後端 PR 的 code steward：
- #12（versioned schema、AI hook boundary、idempotent submit），2026-11-23：把 D 的 #11、#14 跟 #12 試合併測試，沒有衝突，留下 Comment review。指出待審列表預設只回傳 100 題，超過時最舊的題目不會出現在 Mentor 佇列；也提出 `ai_status="failed"` 的說明文字可以被原封不動核准，以及 `API_CONTRACT.md` 同一段文字的協調。（Approve 由 193193 送出）
- #13（審核狀態轉換、審核歷史），2026-11-23：測試跟 D 的相容性，沒有發現問題，留下 Comment review。確認 `GET /api/questions/{id}/reviews` 的格式足以顯示審核紀錄，並說明如果要開放修改已核准答案，後端需要擴充哪些地方。（Approve 由 193193 送出）
- #24（用 `CP2_AI` 選擇 AI generator、加入 Claude），2026-11-28：跟當時的 main 合併測試，後端 102 passed、1 skipped，前端 build 成功、e2e 45 passed，並實際操作沒有 key、模型正常回覆、`CP2_AI` 打錯字三種情況。留下 4 則逐行建議（呼叫逾時、profile 設定錯誤時的錯誤代碼、AI 與 Mentor 讀取的已核准答案筆數不同、草稿附帶的 Sources 段），之後 Approve。

## 2026-11-29 — 送進 LLM 的資料與 API 方案
**What:** 每題會把新人的問題、檢索到的文件段落和 Mentor 核准過的答案送到外部的 LLM 服務。demo 以 Anthropic API（`CP2_AI=claude`）為主，依 [Anthropic 的說明](https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training)，預設不會把輸入和輸出拿來訓練模型。備援的 Gemini 目前使用免費額度，依 [Gemini API 條款](https://aistudio.google.com/docs/terms)，免費服務的輸入和輸出會被 Google 用來改進產品，也可能由人工審查，條款明確要求不要送出敏感、機密或個人資料；付費服務（Cloud 專案綁定計費帳戶）則不會用來改進產品，只為防範濫用保留有限期間的紀錄。因此使用免費的 Gemini 時，文件資料夾只放專案本身的說明文件（例如 `docs/`），不放內部或機密文件；要放內部文件，必須使用 Claude API 或付費的 Gemini 方案。
**Why:** 這是公司內部的新人導覽工具，文件很可能包含不該外流的內容；用哪一種 API 方案，決定了這些內容會不會被第三方拿去使用。組外 review（#19）指出設計中沒有說明資料會送到哪裡，所以把限制和換方案的條件寫清楚。
**Led by:** Joey (B)

## 2026-11-29 — 答案文字不再附上 Sources 清單，來源只放在 citations
**What:** B 會拿掉 `ai_answer` 結尾的「Sources: [1] 檔名」文字，來源只透過結構化的 `citations` 回傳。為了不影響 CP2 已完成的 prototype，程式修改在 CP2 截止後另開 PR；在那之前，Mentor 核准前可以手動刪掉那段文字（已核准答案重用時，B 已經會先清掉 `[n]` 和 Sources）。相關 issue：#29。
**Why:** 當初附上 Sources 文字，是因為前端還不會顯示 `citations`；C 的 #18 已經會顯示結構化的引用，文字版的 Sources 會重複出現，Mentor 沒刪就核准時還會進到核准答案。由 B 在產生答案時拿掉，D 的預填和其他前端都不用另外處理。
**Led by:** Joey (B)

## 2026-11-29 — 修改 SYSTEM_PROMPT 規則 3：說「資料裡沒有」的句子不附引用
**What:** 修改 B 負責的 `backend/app/ai/prompts.py`，在 `SYSTEM_PROMPT` 規則 3 後面加兩行：「Do not put citations on a statement that information is missing; cite only passages that actually support what you say.」SHA-256 前 12 碼從 `fde83b81627e` 變成 `8e06712f9047`。同時在 prompt test suite 加上檢查 `no_citation_on_missing`（說資料裡沒有的句子不能帶 `[n]`），套用在完全沒有答案的 E3、E4、S2、S6。這個修正**沒有消除問題**，仍保留修改，並把它列為已知失敗模式。過程與原始回覆見 `docs/PROMPT_TEST_RESULTS.md` 4.4、4.5、5.1。
**Why:** prompt 測試第 2 輪的 S2（「What is the best server-side language to learn?」）中，模型說資料裡沒有答案，卻在同一句引用全部 4 個段落 `[1][2][3][4]`。adapter 會把它們做成 `Sources:` 清單附在答案後面，新人和 Mentor 會以為這些文件支持這句話。修正前（第 3a 輪）E3、E4、S2、S6 各 5 次中，S2 失敗 2 次；修正後（第 3b 輪）S2 5 次都通過，但 S6 失敗 1 次，模式相同。20 次裡從 2 次變成 1 次，次數太少，不能證明有改善；但新規則跟原本規則 2「只引用支持內容的段落」方向一致，沒有觀察到副作用，所以保留，並靠 Mentor 審核攔下這類答案。修正後的 prompt 只重跑了這 4 個案例，其他 14 個案例還沒重跑，延到 CP3（見下一筆）。
**Led by:** 張予綸（修改 B 負責的檔案，PR 中請 B review）

## 2026-11-29 — Prompt 修正的後續測試延到 CP3
**What:** 2026-11-29 的修正循環（`docs/PROMPT_TEST_RESULTS.md` 第 3a、3b 輪）之後，以下測試在 CP3 進行，CP2 不做：
1. **更具體的 prompt 修正：** 把規則 3 新增的兩行改成直接給出沒有引用的句型（例如「The context does not mention <topic>.」，後面不加 `[n]`），並說明不要因為段落有提供就引用。修改後 E3、E4、S2、S6 各跑 10 次。這個問題大約 5%～10% 的機率才出現，所以每案例需要比 5 次更多的執行次數才看得出差別。
2. **全部案例重跑：** 用當時的 prompt 把 18 個案例（T1–T4、E1–E8、S1–S6）各跑 3 次，確認其他案例沒有因為 prompt 修改而退步。
3. **用 Claude 跑整套測試：** CP2 的結果只代表 Gemini `gemini-3.5-flash-lite`；demo 預定使用的 Claude（2026-11-27 的決策）還沒測過，取得 API key 後執行 `CP2_PROMPT_TESTS=claude`。

**Why:** CP2 的修正循環已經有一輪完整紀錄（發現 → 修正 → 重跑），修正沒有成功也照實記錄。繼續測試需要再修改 B 的 prompt，加上約 190 次呼叫，在 CP2 結束前做不完，所以延到 CP3。
**Led by:** 張予綸

## 2026-11-29 — C 新人端區分 AI 草稿、Mentor 審核答案與引用來源（補記 #18）
**What:** 新人頁面以 `status` 和 `ai_status` 明確區分「未審核 AI 草稿」、「AI 生成失敗」、「Demo placeholder」與「Mentor-reviewed answer」。核准後優先顯示 `reviewed_answer`，原始 `ai_answer` 留在可展開的「Original draft」供比對。結構化 `citations` 只標為 **AI draft 的來源、尚未獨立驗證**；不把原始 AI 引用直接當作 Mentor 修改後答案的證據。來源欄位缺失或格式不合法時安全降級，不編造來源。相關實作：[#9](https://github.com/Day-Aaron-661/CSIC2026/pull/9)、[#18](https://github.com/Day-Aaron-661/CSIC2026/pull/18)，`frontend/src/features/newcomer/QuestionCard.jsx`、`docs/NEWCOMER_HANDOFF.md`。

**Why:** 此工具採「AI 起草、Mentor 把關」流程；若核准後直接用同一段顯示方式呈現 AI 草稿與人工答案，或把 AI 草稿的來源掛到 Mentor 改寫後的答案上，新人容易誤判答案已獲文件支持。明確標示內容狀態與引用歸屬，能讓新人知道何時仍需等待審核，也方便核對改寫前後的差異。

**Alternative considered:** 只保留最新答案、隱藏原始 AI 草稿；或將 `ai_answer` 結尾的 `Sources:` 文字直接當作所有版本的來源。前者失去改寫對照，後者會把 AI 引用錯誤歸屬給人工核准答案，也可能與結構化 `citations` 重複，因此不採用。

**Verification / limits:** #18 的瀏覽器測試覆蓋引用欄位、失敗／placeholder 狀態與舊版 API 相容性；[#26](https://github.com/Day-Aaron-661/CSIC2026/issues/26#issuecomment-7242899103) 對合併後 `main` 做整合測試。自動化測試採模擬模型回應，不等於已驗證外部模型的每條引用是否正確。

**Led by:** 許懷仁（Wyatt，C／Newcomer UI）。這是對 #9、#18 已實作選擇的補記，不表示另開會議或已取得全員新的共識。

## 2026-11-29 — CP2 merge day：merge plan 與結果
**What:** 開著的 PR：#31（D 的 DECISION 條目）、#32（B 的 DECISION 條目）、#30（使用者測試與設計理由）、#33（prompt 測試與說明卡）、#28（Wyatt 的備援原型）；當天又開了 #36、#37、#38、#39。
- **順序：**#31 → #32 → #30 → #33 → #39、#37 → #36。#31、#32、#33 都在 `DECISION.md` 最後加條目，依序 merge，衝突由 steward 解；#36 是整體狀態的總結，最後 merge。
- **預期衝突：**#32、#33 與前一個 PR 在 `DECISION.md` 衝突。解法：兩邊條目都保留，依日期排序。
- **不 merge：**#28（標題寫明是備援，不要 merge）、#38（與 #36 重複，作者自行關閉）。
- **今天的「完成」：**所有 CP2 的 PR 進 `main`、CI 通過；合併後的 `main` 用真的模型跑完整流程（#26）；剩下的問題開成 issue。

**結果：**7 個 PR 全部 merge（最後是 #36，`b6d9060`），CI 通過。衝突只發生在預期的 #32、#33。#26 在 `e06c73d` 用真的 Gemini 跑完，沒有阻擋流程的錯誤。#33 修改了 B 的 `prompts.py`，因時間不夠在 B review 前 merge。留到 Phase 3 的 issue：#29、#34、#35、#40。過程與反思見 `docs/merge_day.md`。
**Why:** 四份 DECISION 條目和 #33 都在截止日才開 PR，又都改同一個檔案尾端，先排順序才能讓衝突可預期、解法一致。
**Led by:** Vincent (A, code steward)

## 2026-11-29 — CP2 各成員的 code steward 紀錄
**What:** 依 GitHub 的 review 紀錄，整理每位成員在 CP2 擔任 code steward（review 並 approve，附具體意見）的 PR：
- **Vincent (A)：**#11、#14（D）、#15、#16（B）、#18（C），都附有逐行意見。11/29 merge day 的 #31、#32、#33、#37、#39 只有 approve、沒有留言（review 意見只在本地討論，因時間沒有發到 PR 上），不算在內。#16 的中文引用問題見 2026-11-27 的條目。
- **Aaron (D)：**#12、#13、#24（A），見 2026-11-28 的條目。
- **Joey (B)：**#12、#13（A），從 B 的角度確認 `ai_hook` 介面、`failed` 的處理與已核准答案的讀法，並 approve；approve 並 merge #8（walking skeleton）。
- **Wyatt (C)：**#14（D），確認 C、D 的流程和逾時處理一致；#30（A），確認兩場使用者測試的紀錄與設計理由的對應；#36（A），指出 readiness 文件對 C 的條目狀態要更新。

**Why:** CP2 要求每位成員都擔任過 code steward 並記在 DECISION.md；Vincent 和 Aaron 已有條目，Joey 和 Wyatt 的 review 只留在 PR 上，所以在這裡補齊，連結各 PR 以便對照。
**Led by:** Vincent (A, code steward)

## 2026-12-02 — Mentor 端的 AI 失敗草稿：審核框留空，標示「AI draft unavailable」（選項 B）
**Led by:** 張予綸（D）
**What:** `ai_status="failed"` 的題目，Mentor 卡片改成這樣：
- 草稿區標示「AI draft unavailable」，不再寫「AI draft · not reviewed」。
- 審核框一開始是空的，不預填失敗說明。
- Reset 按鈕改成「Clear answer」。

這是 2026-11-23「`ai_status` 的 Mentor 端處理另開 PR3」中 `failed` 的實作；對 `failed` 的題目，取代 2026-11-19「Mentor 審核框預填 AI 草稿」。和 11-23 的規劃有兩點不同：
- 沒有顯示失敗原因（`ai_error`），之後需要時再加。
- Reset 沒有停用，改成清空。

另外考慮過兩個做法，沒有採用：
- A：只改標示，仍然預填失敗說明。
- C：保留預填，但內容等於失敗說明時停用 Approve。

相關 PR：#48。
**Why:** 2026-12-02 D 自己做了一次 AI 失敗的測試（沒有設定 API key）。結果：
- Newcomer 卡片正確顯示「AI draft unavailable」。
- Mentor 卡片仍標成「AI draft · not reviewed」，並且預填失敗說明，Mentor 要讀內文才知道 AI 沒有回答。
- 原封不動核准時，只有後端的 422（2026-11-23）擋下，畫面上只顯示籠統的「Approval was not confirmed」。

留空可以讓 Mentor 一眼就知道要自己寫，也不會把失敗說明送出去。A 仍然要 Mentor 自己刪掉預填的內容；C 擋得住送出，但 Mentor 還是要先讀完才知道要重寫。

## 2026-12-08 — 失敗的 AI 草稿由使用者按鈕重新產生，後端不自動重試
**What:** 新增 `POST /api/questions/{id}/regenerate`：AI 草稿失敗（503、逾時、沒有 key 等）且還沒核准的問題，可以重新產生草稿；再次失敗就記下新的原因，之後還能再試。何時重試由前端的按鈕決定，後端收到新問題時不自動重試。Mentor 在產生期間核准的話，以核准為準，晚到的草稿丟掉。相關 PR：#44。
**Why:** 使用者測試第 2 場 AI 失敗了 2 次，只看到同一種訊息、也沒辦法重試（`docs/user-testing/session-2.md`，高嚴重度）。後端自動重試會讓送出問題最多等兩倍時間（2 × 30 秒），新人在這段時間看不到發生什麼事；改由使用者按按鈕，等待時間可預期，也知道是在重試。
**Led by:** Vincent (A)
  
## 2026-12-15 — 模型自己加的草稿標示由 adapter 移除，不改 prompt
**What:** B 的 adapter 產生答案後，拿掉開頭和結尾獨立成一行的草稿標示（例如 `DRAFT:`、`**DRAFT** (Pending mentor review)`、`*(Note: This is a draft awaiting mentor review.)*`）；正文裡提到 draft 的句子不動。拿掉之後沒有內容時，回傳 `failed`（`empty_response`）。相關 issue：#35。
**Why:** 介面已經會標示草稿，模型自己加的標示會被預填進 Mentor 的答案框，沒刪就核准時，新人會看到寫著 DRAFT 的已審核答案。改 prompt 要重跑整套 prompt 測試，模型也不一定每次照做；在 adapter 處理，結果固定，也能用單元測試確認。只處理獨立成一行的標示，避免刪到正文。
**Led by:** Joey (B)
