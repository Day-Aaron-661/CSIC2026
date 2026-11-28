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

## 2026-11-23 — 只擋原封不動的 AI 失敗說明，佔位答案仍可核准
**What:** Mentor 核准時，如果答案和 AI 失敗的固定說明文字完全一樣（前後空白不計），後端回 422；demo 用的佔位答案（placeholder）仍然可以直接核准。待審佇列（`status=pending`）不設預設筆數上限。相關 PR：#12（D 在 #12 的 review 中提出）。
**Why:** 失敗說明不是答案，原封不動核准會讓新人看到一則「Mentor 審核過」、卻沒有人寫過的回答。佔位答案在接上真正的 AI 前是 demo 流程的一部分，先保留；之後是否也要擋，等團隊決定。佇列不設上限，是為了讓等最久的題目不會被擠出畫面。
**Led by:** Vincent (A)

## 2026-11-24 — 本輪 code review 與 merge 流程
**What:** 本輪由 code steward（Vincent）負責 merge；steward 自己的 PR 交給其他組員 review（#12、#13 由 D 提出 review 意見、B approve）。merge 一律用一般 merge commit，堆疊 PR 依賴的分支在下游 PR merge 前不刪除；merge 前確認 PR head 和 approve 的版本一致、CI 通過，並在本機把 PR 和最新的 `main` 合起來跑過測試。
**Why:** 依 CP1 的 definition of done，程式碼要經 steward approve 並 merge；steward 不審自己的程式，避免球員兼裁判。保留 merge commit 和分支，堆疊 PR 改 base 時不會出錯，也方便追蹤每個 PR 的內容。
**Led by:** Vincent (A, code steward)

## 2026-11-27 — 用 CP2_AI 切換 AI，改用 Claude 並保留 Gemini
**What:** 後端用環境變數 `CP2_AI` 選擇草稿來源：`placeholder`（預設）、`claude` 或 `gemini`。`claude` 透過 Anthropic API（`claude-opus-5-5`）呼叫，接在 B 的 `RagGenerator` pipeline 上，B 的檢索、prompt 和引用檢查不變；`gemini` 保留 B 原本的 adapter。兩種模式都會檢索 Mentor 核准過的答案。值打錯時 server 拒絕啟動。demo 用的 API key 尚待取得（TODO）。相關 PR：#24。
**Why:** 課堂提供 Claude 的使用資源，所以改用 Claude 產生草稿。做法上只多接一個呼叫函式，不必改寫 B 已經 merge 的程式，B 的 Gemini adapter 也保留下來，可以比較或備援。預設維持佔位答案，CI 和沒有 key 的組員不受影響；值打錯就停止啟動，避免 demo 時在沒人發現的情況下退回佔位答案。
**Led by:** Vincent (A)

## 2026-11-27 — 中文引用格式問題先列為 minor issue
**What:** #16 review 時發現：接在中文字後面的引用標記（例如「資料夾[1]」）不會被辨識為引用。這次先列為 minor issue，不擋 #16 merge，由 B 之後修正（review 中已附一行修法）。
**Why:** 修正只要改一行，且不影響英文答案和其他功能；先讓 AI 功能整合進 `main`，避免卡住後續的接線和 demo 準備。
**Led by:** Vincent (A, code steward)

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

## 2026-11-23 — 找不到相關文件時回傳 failed，不讓 LLM 硬答
**What:** 檢索不到任何相關段落時，不呼叫 LLM，直接回傳 `failed`，錯誤代碼 `no_context`。其他失敗也只回傳簡短的錯誤代碼：`llm_not_configured`（沒有 key）、`llm_error:<類型>`、`empty_response`、`empty_question`、`pipeline_error:<類型>`；A 會把題目存成 `ai_status="failed"`，交給 Mentor 回答。相關 PR：#16。
**Why:** `ai_status="ok"` 應該只代表「真的有根據文件產生的草稿」。沒有文件可依據時讓 LLM 自由回答，等於產生無法核對的答案；直接標成失敗，新人會看到 A 定義的固定說明，題目照樣進 Mentor 審核。錯誤代碼不含路徑、prompt 或 key，可以安全地存進資料庫。
**Led by:** Joey (B)

## 2026-11-24 — 文件資料夾排除金鑰檔，文件只在變動時重新讀取
**What:** 讀取文件時排除金鑰和憑證類檔案（`credentials*`、`*secret*`、`service-account*`、`.env`、`.env.*`、`*.pem`、`*.key`、`gemini_api_keys*` 等，`.env.example` 除外），也不讀取指到文件資料夾以外的 symlink；走訪資料夾時直接略過 `node_modules`、`.git` 等目錄。切好的段落依檔案的修改時間快取，文件沒變動時不重新讀取。相關 PR：#16（回應 #15、#16 的 review）。
**Why:** 文件內容會送進 LLM，也可能被引用到新人看到的答案裡，金鑰檔一旦被讀進去就會外流。每題都重新掃描和切段會吃掉 30 秒的時間預算，快取讓文件多的時候也不會變慢。
**Led by:** Joey (B)

## 2026-11-29 — 送進 LLM 的資料與 API 方案
**What:** 每題會把新人的問題、檢索到的文件段落和 Mentor 核准過的答案送到外部的 LLM 服務。demo 以 Anthropic API（`CP2_AI=claude`）為主，依 [Anthropic 的說明](https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training)，預設不會把輸入和輸出拿來訓練模型。備援的 Gemini 目前使用免費額度，依 [Gemini API 條款](https://aistudio.google.com/docs/terms)，免費服務的輸入和輸出會被 Google 用來改進產品，也可能由人工審查，條款明確要求不要送出敏感、機密或個人資料；付費服務（Cloud 專案綁定計費帳戶）則不會用來改進產品，只為防範濫用保留有限期間的紀錄。因此使用免費的 Gemini 時，文件資料夾只放專案本身的說明文件（例如 `docs/`），不放內部或機密文件；要放內部文件，必須使用 Claude API 或付費的 Gemini 方案。
**Why:** 這是公司內部的新人導覽工具，文件很可能包含不該外流的內容；用哪一種 API 方案，決定了這些內容會不會被第三方拿去使用。組外 review（#19）指出設計中沒有說明資料會送到哪裡，所以把限制和換方案的條件寫清楚。
**Led by:** Joey (B)

## 2026-11-29 — 答案文字不再附上 Sources 清單，來源只放在 citations
**What:** B 會拿掉 `ai_answer` 結尾的「Sources: [1] 檔名」文字，來源只透過結構化的 `citations` 回傳。為了不影響 CP2 已完成的 prototype，程式修改在 CP2 截止後另開 PR；在那之前，Mentor 核准前可以手動刪掉那段文字（已核准答案重用時，B 已經會先清掉 `[n]` 和 Sources）。相關 issue：#29。
**Why:** 當初附上 Sources 文字，是因為前端還不會顯示 `citations`；C 的 #18 已經會顯示結構化的引用，文字版的 Sources 會重複出現，Mentor 沒刪就核准時還會進到核准答案。由 B 在產生答案時拿掉，D 的預填和其他前端都不用另外處理。
**Led by:** Joey (B)
