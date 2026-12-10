# 成效測試流程（CP3）

> **狀態：已執行（2026-12-10）。**結果和實際執行與本流程不同的地方，見 `docs/EVALUATION_REPORT.md` 第 2 節。
> - 2026-12-10 決定：測試專案用我們自己的 repo。
> - 2026-12-10 決定：受試者是**不懂中文的外籍人士**。測的情境是：外籍新人加入一個文件中英混雜的專案。

CP2 的兩場使用者測試看的是「能不能用」：受試者能完成提問、審核、看到答案。CP3 要的是「有沒有效」：課程寫明「使用者說喜歡不算成效證據」。這份流程依 CP1 的評估計畫（`DECISION.md` 2026-10-23）量測：

| 指標 | CP1 的門檻 |
|---|---|
| 詢問 Mentor 的次數 | 至少降低 40% |
| 交付第一項 task 的時間 | 50% 以上受試者縮短至少 40% |

比較對象是「受試者沒有這個工具時」，資料來源是實際量測，加上前測／後測問卷與訪談。

## 1. 設計

**同一位受試者做兩項難度相近的 task：一項不用工具、一項用工具。**兩種情況都由同一個人做，可以直接比較，人數少也能看出差異。

- **不用工具**：有問題只能看文件或直接問 Mentor。
- **用工具**：先在新人頁面提問，看 AI 草稿和 Mentor 審核後的答案；**仍然可以直接問 Mentor**。CP1 的設計是「新人對 AI 解答存疑時可主動求助 Mentor」，禁止直接問會讓結果失真。
- **輪流順序**：一半受試者先做 task A，另一半先做 task B；task 和工具的搭配也輪流（見第 5 節的排程表）。這樣「第二項 task 比較熟所以比較快」的影響和 task 本身的難度差異，在各受試者間可以互相抵銷。
- **每項 task 最多 25 分鐘**。時間到還沒完成就記「未完成」，時間記 25 分鐘以上。
- **task 是情境任務，不是問答題。**受試者拿到的是一個情境和要交出的成果（例如一份 PR 描述），不是寫好的問題。真正的新人得自己判斷該問什麼；如果直接給問題，用工具時只要把題目貼進去就有答案，測到的是 AI 問答準不準，而不是上手有沒有變快。

### 1.1 語言情境

我們的 repo 中英混雜：README、API 合約、工作流程等是英文，`DECISION.md` 大部分是中文。外籍新人加入這種專案時，有些規定只能從中文文件得知。工具在這個情境的可能幫助是：提問會先被改寫成英文關鍵字再檢索，中文段落也能被找到，回答則用提問的語言寫（`backend/app/ai/prompts.py`）。

- **每項 task 有 4 個計分重點：2 個答案在英文文件，2 個完整答案只寫在中文的 `DECISION.md`。**兩項 task 結構一樣，語言造成的困難不會只落在其中一項。
- 每個中文重點，英文文件裡都有一個不完整的線索，只看英文最多拿 0.5 分。分數分開記「英文重點」和「中文重點」，可以看出受試者是只找到英文線索，還是真的拿到中文決策的內容。
- **翻譯工具：**允許瀏覽器內建的網頁翻譯（例如 Chrome 翻譯），禁止 ChatGPT、Copilot 這類對話式 AI（2026-12-10 決定，第一位受試者開始採用）。真實的外籍新人一定會用翻譯；禁止的話，不用工具那組的中文重點幾乎只能靠問 Mentor，結果會偏向工具。觀察者記下受試者翻譯了哪些檔案。
- AI 文件資料夾**保留** `DECISION.md`，和實際使用時一樣。

### 1.2 Mentor 的回應規則

兩種情況都一樣，事前和 Mentor 講好：

- 一律用**英文**回答。
- 直接詢問**一律透過聊天室**（現場也一樣），不當面講，才有時間紀錄，也不會因為坐在旁邊就比較快。
- Mentor 收到直接詢問，**固定等 2 分鐘才回**，模擬前輩在忙。審核工具裡的問題也一樣：看到新問題後等 2 分鐘再審核。審核時照文件修正 AI 草稿的錯誤，用英文寫。
- 回答方式像平常的前輩：簡短說明，或指出在哪份文件。**不替受試者寫成果**，也不主動提示受試者沒問到的事。
- 受試者問到只寫在中文文件裡的事，**照樣簡短回答**，不要只回「看 DECISION.md」。真實情況下，前輩也會直接講給外籍新人聽。

這些規則會讓「直接問 Mentor」比實際上方便（真實的前輩可能半小時才回），所以結果對工具是偏保守的。

### 1.3 「詢問 Mentor」怎麼算

分開記，報告裡分開寫：

| 名稱 | 定義 | 為什麼要分開 |
|---|---|---|
| 直接詢問 | 受試者在聊天室問 Mentor | 這是 CP1 要降低的「打斷 Mentor」的次數 |
| 透過工具提問 | 在新人頁面送出的問題 | Mentor 仍要審核，但可以集中處理、也會留下可重用的答案 |
| Mentor 花的時間 | 回答直接詢問的時間，加上審核的時間 | 避免工具只是把負擔換個地方，Mentor 卻沒有比較輕鬆 |

## 2. 角色

| 角色 | 人選 | 做什麼 |
|---|---|---|
| 受試者 | 組外、**沒看過我們 repo**、**不懂中文**的人。用前測問卷第 2 題確認；可以讀中文的人不算這個版本的受試者。最好不是這門課的學生：PR 範本、steward 等規定來自課程，修過課的人不用查就知道。若是修課學生，報告要寫明 | 做兩項 task，填問卷、接受訪談 |
| Mentor | 組員，**每一場都同一位**，英文溝通沒問題。2026-12-10 由 Vincent 擔任 | 照 1.2 節的規則回答直接詢問、在 Mentor 頁面審核。**不要主動提示或走過去幫忙** |
| 主持人 | 組員，用英文主持 | 說明流程、發問卷、訪談；task 進行中不回答專案問題 |
| 觀察者 | 組員 | 計時、記錄直接詢問的次數和內容、記下卡住的地方，以及受試者怎麼用工具和翻譯（見第 4 節） |

主持人和觀察者可以由同一人兼任，但兩個人比較不會漏記。

## 3. 事前準備

### 3.1 專案和 task

**專案：我們的 repo（CSIC2026）。**受試者沒看過這個專案；Mentor 是熟悉它的組員。兩種情況下受試者都可以瀏覽 repo（GitHub 網頁或本機資料夾）。不用另外取得授權，題目和標準答案也能由我們自己出。

**兩項 task** 都是情境任務：給受試者一個情境，請他交出一份文字成果。不需要安裝或執行任何東西，遠距也公平。題目卡用英文。

| Task | 情境 | 要交出的成果 |
|---|---|---|
| A | 剛以後端成員的身分加入團隊，用 AI 幫忙寫好一個 API 修改，準備送出第一個 PR | branch 名稱、完整的 PR 描述、送出後到 merge 之間由誰做什麼，以及和 reviewer 意見不合時怎麼決定 |
| B | Mentor 請你讓工具改用 Claude；下一位同學接手後要放實驗室的內部文件 | 一份交接筆記：怎麼設定、AI 失敗時會怎樣、怎麼改用 Gemini 備援、內部文件能不能放 |

- **題目卡、計分重點和標準答案都不放進 repo**（受試者會瀏覽 repo）。另外存在組內雲端，測試時印出或私訊給受試者，一次只給一項 task。這份流程只寫情境，不寫計分重點。
- **完成條件**：受試者覺得完成了就交出成果，同時停止計時。事後對照計分重點，每項 task 有 4 個重點，每個 0、0.5 或 1 分。過程中不告訴他對錯。
- 正式測試前，**由一位沒參與出題的人試做一次**，最好也不懂中文，確認兩項 task 花的時間差不多；差太多就調整題目。

### 3.2 系統設定

**版本（2026-12-10 決定）：**

| | 版本 | 說明 |
|---|---|---|
| 受試者看的文件 | `fa7da84`（當時的 `main`） | 給固定在這個 commit 的 GitHub 連結，不要連到 `main`，測試期間其他 PR merge 才不會改到文件 |
| 主持人電腦上跑的工具 | `f3dd5cd`（#45 的 head） | `fa7da84` 加上修正後的橫幅（#34）。#45 只改前端，文件和 `fa7da84` 相同。#45 若在測試前又被修改，要換成新的 commit |
| AI 讀的文件資料夾 | `fa7da84` | 和受試者看的文件同一版 |

不包含 #44：重試按鈕在 #46，只有 #44 時畫面上看不出差別。報告要寫明測試用的是還沒 merge 的 #45。

**連線方式：**受試者和主持人連同一個 Wi-Fi，受試者用自己的電腦開主持人電腦的 IP。校園 Wi-Fi 若擋裝置互連，改用手機熱點。

**只做一次的準備**（都在主持人電腦上，不推上 GitHub）：

1. 把 `f3dd5cd` checkout 到另一個資料夾，裝前端套件：
   ```bash
   git -C CSIC2026 fetch origin pull/45/head
   git -C CSIC2026 worktree add ../CSIC2026-cp3test f3dd5cd
   (cd CSIC2026-cp3test/frontend && npm ci)
   ```
2. 從 `fa7da84` 建 AI 讀的文件資料夾，放在 repo 外面。排除三樣：prompt 測試紀錄（假的事實和注入指令，#40）、`docs/user-testing/`（這份流程）、程式碼（檢索只讀 `.md` 和 `.json`）。
   ```bash
   mkdir -p ~/cp3-test/src ~/cp3-test/docs
   git -C CSIC2026 archive fa7da84 | tar -x -C ~/cp3-test/src
   rsync -a --exclude prompt_tests --exclude PROMPT_TEST_RESULTS.md --exclude user-testing \
     ~/cp3-test/src/docs/ ~/cp3-test/docs/docs/
   cp ~/cp3-test/src/{README.md,DECISION.md,TEAM_AI_guideline.md,.github/PULL_REQUEST_TEMPLATE.md} ~/cp3-test/docs/
   ```
3. 啟動腳本 `~/cp3-test/start.sh`（不放進 repo）。它會檢查 key 和 port、用 Wi-Fi 的 IP 啟動後端和前端，並確認從 IP 連得到後端。
4. **macOS 防火牆要允許 Python 接受連入連線。**2026-12-10 實測時，前端連得到，後端從 IP 連不到。腳本偵測到時會印出要執行的指令。
5. **檢索預檢（中文重點）**已在 2026-12-10 用 Claude 跑過：4 個中文重點只有 B3 穩定找得到、A3 看問法，A4、B4 都找不到；找不到時草稿會說文件沒寫、請問 Mentor，沒有編造。這是工具的限制，照實寫進報告，**不要為了測試改文件或檢索程式**。

**每一場：**

1. 在 export 了 key 的終端機執行 `~/cp3-test/start.sh check`。用受試者會用的網址送一題測試問題，確認有 AI 草稿和 Sources，橫幅寫的是 Claude 模式。
2. Ctrl+C 停掉，改成 `~/cp3-test/start.sh P3`（受試者代號）。**每位受試者一個新的資料庫檔案**（`~/cp3-test/db/cp3-P3.sqlite3`，在 repo 外面），資料不會混在一起，也方便事後匯出。
3. 受試者開腳本印出的 `http://<IP>:5173`，只用 Newcomer 頁面；Mentor 在主持人電腦開 `http://localhost:5173`，點 Mentor。
4. 結束後 Ctrl+C，前端和後端會一起停掉。

**每位受試者用新的資料庫，還是累積下去？**（2026-12-10 採用新的資料庫）
- 新的資料庫：每個人的條件一樣，但量不到「重用已核准答案」的效果。
- 累積下去：後面的受試者會看到前面的人問過、Mentor 核准過的答案，比較接近實際使用，但每個人的條件不同。
- 建議：用新的資料庫，報告寫明沒有量到重用的效果。

### 3.3 要帶的東西

- 這份流程
- 給受試者看的英文說明：[participant-guide.md](participant-guide.md)，填好兩項 task 的說明再印出或傳給受試者
- 每位受試者一份紀錄表（附錄 C）
- 前測、後測問卷（附錄 A、B，英文）
- 計時器
- 兩項 task 的英文題目卡（紙本或另一個視窗）

## 4. 每一場的流程（約 70 分鐘）

| 時間 | 步驟 | 誰 | 內容 |
|---|---|---|---|
| 5 分 | 說明與同意 | 主持人 | 說明目的（測工具，不是測受試者）；資料只用代號（P3、P4…），不記姓名和聯絡方式；可以隨時停止。取得口頭同意 |
| 5 分 | 前測問卷 | 受試者 | 附錄 A。第 2 題確認不懂中文 |
| 3 分 | 工具介紹 | 主持人 | 只介紹新人頁面怎麼提問、怎麼看草稿和已審核答案，不示範專案內容。提醒：部分文件是中文，可以用瀏覽器翻譯（若 1.1 節決定允許） |
| ≤25 分 | 第 1 項 task | 受試者 | 依排程表決定是哪一項 task、用不用工具。觀察者計時、記錄 |
| 2 分 | 休息 | | Mentor 處理完佇列裡剩下的問題 |
| ≤25 分 | 第 2 項 task | 受試者 | 另一項 task，換另一種情況 |
| 5 分 | 後測問卷 | 受試者 | 附錄 B |
| 5–10 分 | 訪談 | 主持人 | 附錄 B 的訪談題，記下原話 |

**task 進行時：**
- 計時：受試者讀完 task 說明、說「start」就開始；達到完成條件、或滿 25 分鐘就停止。
- 觀察者記下每一次直接詢問：時間、問題、Mentor 回答花多久，以及問的是不是只寫在中文文件裡的事。
- 觀察者記下受試者**有沒有打開中文文件、有沒有翻譯、翻譯了哪些檔案**。
- Mentor 照 1.2 節的規則：直接詢問和工具裡的新問題，都等 2 分鐘再處理。審核花的時間由資料庫記錄（見第 6 節）。
- 用工具的那一項，觀察者另外記：
  - 受試者有沒有把情境或成果要求**直接貼進工具**，還是拆成自己的問題。
  - 受試者有沒有**點開引用核對原文**；引用是中文時，有沒有翻譯來核對。
  - 受試者有沒有**沒等 Mentor 審核就直接用 AI 草稿**，以及草稿有沒有錯。
- 受試者卡住超過 5 分鐘、也沒有問任何人時，觀察者記下來，但不要介入。

## 5. 排程表

| 受試者 | 第 1 項 | 第 2 項 |
|---|---|---|
| P3 | task A，不用工具 | task B，用工具 |
| P4 | task A，用工具 | task B，不用工具 |
| P5 | task B，用工具 | task A，不用工具 |
| P6 | task B，不用工具 | task A，用工具 |

至少要做 P3、P4 兩位；四位都做，四種組合各一次。代號從 P3 開始，P1、P2 是 CP2 的受試者。

**為什麼 P3、P4 對調的是「用不用工具」，不是順序：**只做兩位時，task 和工具的搭配、做的順序沒辦法同時平衡，優先平衡搭配。P3、P4 搭配相反，task 本身的難度差在兩人之間抵銷；第 2 項的熟練效果一次落在用工具、一次落在不用工具，也會抵銷。沒平衡的只有「先做 A」，這對兩種情況的影響相同。（2026-12-10 修正：原本 P3、P4 只對調順序，兩人都是 A 不用工具、B 用工具，工具的效果會和 task 的難度差混在一起。）

## 6. 資料怎麼取得

| 資料 | 來源 |
|---|---|
| 每項 task 的時間、是否完成 | 紀錄表（觀察者計時） |
| 每項 task 的成果得分，分英文重點、中文重點 | 受試者交出的成果，對照計分重點 |
| 受試者怎麼用工具和翻譯 | 紀錄表（觀察者記錄）：是否直接貼上、是否核對引用、是否沒等審核就用草稿、翻譯了哪些檔案 |
| 直接詢問的次數、內容、Mentor 花的時間 | 紀錄表（觀察者畫記） |
| 透過工具提問的題數和內容 | 資料庫：每題一列 |
| AI 草稿有沒有引用到中文條目 | 資料庫：`citations` 表的 `source` |
| Mentor 多久回覆 | 資料庫：`reviewed_at` − `created_at` |
| Mentor 改了多少 | 資料庫：比較 `ai_answer` 和 `reviewed_answer` |
| AI 失敗幾次、原因 | 資料庫：`ai_status`、`ai_error` |
| 主觀感受、平常的情況 | 前測、後測問卷與訪談 |

匯出一位受試者的資料（後端停止後執行）：

```bash
sqlite3 -header -csv ~/cp3-test/db/cp3-P3.sqlite3 \
  "SELECT id, question, ai_status, ai_error, status, created_at, reviewed_at,
          ai_answer, reviewed_answer FROM questions ORDER BY id" > cp3-P3.csv
sqlite3 -header -csv ~/cp3-test/db/cp3-P3.sqlite3 \
  "SELECT question_id, source, locator FROM citations ORDER BY question_id" > cp3-P3-citations.csv
```

資料庫和 CSV 只存在組員自己的電腦或組內雲端，**不要 commit 進 repo**；報告只放整理後、去識別的數字和原話。

## 7. 報告怎麼寫

寫進 `docs/EVALUATION_REPORT.md` 的評估章節，期末報告的評估章節也用這份資料：

- **列出每位受試者的原始數字**：兩項 task 的時間、成果得分（英文重點、中文重點分開）、直接詢問次數、透過工具的題數、Mentor 花的時間。人數少，不做統計檢定，也不只寫平均。
- **對照 CP1 的門檻，照實寫幾位達到、幾位沒有。**沒有達到也照寫，並說明可能的原因。
- **中文重點單獨討論**：用工具時，中文重點的得分有沒有比不用工具時高？是 AI 草稿找到中文條目、受試者自己翻譯，還是問 Mentor 得到的？
- **限制要寫清楚**：
  - 人數少。
  - task 很短，而且成果是文字，不是真的「第一項 task」。
  - task 的答案都寫在文件裡，剛好是工具最擅長的類型；不代表所有入門問題都能這樣解決。
  - **task 是刻意設計成需要中文文件的。**結果只適用於「不懂中文的新人加入中英混雜的專案」，不能直接推論到看得懂所有文件的新人。
  - 允不允許翻譯工具會影響結果，報告要寫明當時的規則。
  - Mentor 固定 2 分鐘回覆是我們設定的，真實情況可能更慢或更快。
  - 測試專案是我們自己的 repo，不是受試者真正要加入的專案。
  - Mentor 是組員，可能偏向工具。
  - 受試者如果不是實驗室真正的新成員，要寫明。
  - 沒有量到答案重用（如果用新的資料庫）。
  - AI 失敗的次數。
- 每一個重要發現都要有後續：issue、PR 或 DECISION 條目。CP2 的使用者測試也是這樣要求的。已知的一項：英文的 README 和中文的 `DECISION.md` 2026-11-29 對「能不能放內部文件」寫法不一致。

## 附錄 A：前測問卷（英文，給受試者）

1. What is your current role (student / employed), and how many years of programming experience do you have?
2. How well can you read Chinese? (Not at all / I recognize a few characters / I can read it)
3. Have you seen this project before? (No / Seen but not used / Used it)
4. Think of the last time you joined a new project. Roughly how long did it take to finish your first task?
5. In that same experience, roughly how many times did you ask a senior teammate or mentor for help?
6. When you have a question, what do you usually do? (Select all that apply: read the documents / search the web / ask an AI tool / ask a senior teammate / leave it for later / use a translation tool)
7. 1–5: I feel uncomfortable asking people when I don't understand something. (1 = not at all, 5 = very much)
8. 1–5: When part of a project's documentation is in a language I can't read, I usually ask someone instead of translating it myself. (1 = never, 5 = always)

## 附錄 B：後測問卷與訪談（英文，給受試者）

**Questionnaire** (1–5, 1 = strongly disagree, 5 = strongly agree)
1. In the task where I used the tool, I found the information I needed faster.
2. I trusted the content of the AI drafts.
3. The cited sources made me more confident in the answers.
4. With this tool, I needed to bother the mentor less.
5. The tool helped me with information that was only written in Chinese.
6. I would use this tool when I actually join a new project.

**Interview** (record exact words)
1. When you had the tool, when did you choose to ask the mentor directly instead of using the tool?
2. How did you decide what to ask the tool?
3. Did any AI draft mislead you or waste your time?
4. What did you do while waiting for the mentor's review? Did the waiting affect you?
5. When you found documents in Chinese, what did you do? How did that differ between the two tasks?
6. Which task felt harder, and why?
7. If you could change only one thing, what would it be?

**Mentor 的簡短訪談**（每場結束後，中文即可）
1. 兩項 task 中，哪一項讓你比較費力？
2. 審核 AI 草稿時，大部分是直接核准、小修改，還是重寫？
3. 受試者問你的問題裡，有幾題是只寫在中文文件裡的事？

## 附錄 C：紀錄表（每位受試者一份）

```
受試者：P__    日期：____    主持人：____    觀察者：____    Mentor：____
專案：____    commit：____    AI 模式：claude / gemini    資料庫檔案：____
中文能力（前測第 2 題）：____    翻譯工具規則：允許網頁翻譯 / 不允許

第 1 項：task A / B，用工具 / 不用工具
  開始 __:__   結束 __:__   完成：是 / 否（25 分鐘未完成）
  直接詢問 Mentor（聊天室）：
    # | 時間 | 問題（大意） | 是否只寫在中文文件 | Mentor 回答花多久
  打開的中文文件 / 翻譯的檔案：
  用工具時：直接貼上情境 是 / 否   核對引用 是 / 否（中文引用有翻譯核對 是 / 否）
            沒等審核就用草稿 是 / 否（草稿有錯：是 / 否）
  成果得分（事後填）：英文重點 __ / 2   中文重點 __ / 2   合計 __ / 4
  卡住 5 分鐘以上又沒有問人的地方：
  其他觀察：

第 2 項：task A / B，用工具 / 不用工具
  （同上）

前測、後測問卷已收：是 / 否
訪談重點（原話）：
資料已匯出：cp3-P__.csv、cp3-P__-citations.csv
```
