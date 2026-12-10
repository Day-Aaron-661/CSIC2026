# Walking Skeleton: Team Worksheet
## One session, all four of you together | about 75 minutes | one worksheet per team

**What this is.** A single working session where your team gets the thinnest possible version of your tool running from input to output, together. It does not need to be good. It needs to **run**, and all four of you need to have had your hands on it.

**What this is not.** It is not a list of things to finish. If you only complete Parts 1 to 4, that is a good session. Your teamwork during these 75 minutes matters more than how much code you end up with.

**When.** First of the two team sessions, before merge day and before you submit CP2: by **[DATE]**. Pick a time when all four of you can be together, in the same room or on one call where you can share a screen.

**Already have something running?** Good. Part 2 has a route for you: you trace the path together, then build the next thin slice.

**What you hand in (for CP2).**
1. This worksheet, filled in and saved in your repo as `docs/walking_skeleton.md`
2. A link to the **merged pull request** from this session

*Companion pages: `team_sessions_guide.md` (what both team sessions are for) and `merge_day_worksheet.md` (the next session).*

**Before you start (5 minutes, everyone).** Each of you will build a piece, so make sure **everyone can clone the repo and run the project on their own machine**. You will also need **one shared screen** for connecting the pieces (Part 3b) and for the review (Part 4). API keys stay in environment variables. Never paste a key into the worksheet, the PR or a chat.

---

## How to use this worksheet

- **One person types** into this file while everyone talks. Swap the typist at each Part.
- Answers can be short. A sentence is fine.
- ★ marks the parts to protect if time runs short. Parts without a ★ can be shortened or skipped. Write "skipped, no time" and move on; that is a fine answer.
- If something blocks you, **do not hide it**. Write it in Part 5. A blocker found now is the point of this session.

---

> **說明：** 我們組沒有舉行這個 75 分鐘的 session。以下的 slice「把 placeholder 換成真正的 AI 草稿」是 2026-11-22～11-28 各自在 PR 中分頭完成的，Part 2-3 之後的表格依 PR 與 review 紀錄填寫。

## Part 1 ★ | Say what the tool does in one sentence (10 min)

Take turns: each person writes their own sentence **alone for 2 minutes**, then read all four aloud and agree on one.

> Our tool helps **[who]** to **[do what]** by **[how, in plain words]**.

| | Sentence |
|---|---|
| Person A | 我們的工具在新進人員有問題時，讓新人可以向 AI 詢問，AI 根據提供的專案相關文件生成答覆，此答覆經過 mentor 核准後再傳給新人參考，一方面減輕新人提問的壓力，另一方面減少 mentor 的工作。|
| Person B | 讓新人更快進入狀況，透過先向 AI 詢問，AI 根據專案文件或是 codebase 先初步產生回答稿，mentor 閱讀後決定需不需要修改，核准後新人就能收到 AI 經過 mentor 審核過的回答，可以不用甚麼事都麻煩 mentor 來回答|
| Person C | 想幫新夥伴更快融入專案環境。他們有問題時，AI 可以先查專案文件、寫出回答草稿，等 Mentor 確認沒問題後，再交回新人手上，這樣可以減少新人與 mentor 的溝通成本。|
| Person D | 我們的 tool 幫助新進人員快速上手當前團隊專案環境，新人提問後，AI 根據專案文件起草附引用的回答，經 Mentor 審核核准後，再給新人參考|
| **Agreed sentence** | 協助新成員快速熟悉團隊專案環境：新人提出問題後，由 AI 依據專案文件擬定附有出處的回覆，並交由 Mentor 審閱通過後，才提供給新人參考。|

**Did all four sentences match?** ☐ Yes ☑ Mostly ☐ No

If they did not match, that is a useful finding. Write down the difference you had to settle:

> AI 生成的文件需要附上該答覆的出處，供人類可以進一步核實、確認。

---

## Part 2 ★ | Draw the path and split the work (10 min)

**1. Draw the path (3 min).** On a whiteboard, paper or shared screen, draw the shortest path from **what the user gives the tool** to **what the tool gives back**. Three to five boxes is plenty.

```
[ Newcomer input question ] -> [ AI generate draft answer ] -> -> [ question management from backend ] -> [ Mentor reviewed and approved ] -> [ Output back to newcomer ]
```

**2. Check where you are.** *Can we do our main task from start to finish today, on one machine, without faking anything?*

☐ **No (Route 1).** Decide the smallest piece of this path that would count as "it runs" (one example going through). Cut everything else. Today you build that.

☑ **Yes (Route 2).** Your skeleton already walks. First **trace it (about 5 min):** for each box, someone **who did not write it** opens the code and explains it in a minute. Mark any box only its author could explain, and anything still hard-coded or faked. Then choose **the next thin slice** to build today, the first of these that applies:
1. something on the path that is still **faked or hard-coded**
2. **the second person:** CP2 needs a prototype "two people can use together"; if only one user can use it, connect the second
3. **one failure state** for the AI call (a time-out or a broken reply), with a test that uses a fake model (Week 11)

**Our goal for today** (one example, going in as ____, coming out as ____; or, Route 2: the slice we chose):

> the next thin slice：目前的 AI draft answer 還只是 placeholder（`[DEMO PLACEHOLDER — NOT AI GENERATED]`），不是真正的 AI 回覆。這次的目標是讓新人送出的問題，真正由 AI 依專案文件產生附引用的草稿，取代 placeholder，再進入 Mentor 審核。

**3. Split the building (with the hand-offs agreed).** Give each person, or each pair, **one building task**: usually one box, or one connection between boxes. Before anyone starts, agree **what each piece receives and returns** (for example "the model step receives the ticket text and returns `{category, summary}`"). This is what lets the pieces connect in Part 3.

| Person or pair | Building task | Receives | Returns | Branch name |
|---|---|---|---|---|
|蘇祐生（A，Vincent）| 定義 AI 介面 `ai_hook`（#12）；在 `main.py` 用 `CP2_AI` 接上 AI（#24） | 新人的問題文字 | `AnswerResult`：`answer`、`status`（ok/failed）、`citations`、`error` | `feature/a-schema-robustness`、`feature/a-ai-switch` |
|許懷仁（C，Wyatt）| 新人端顯示 AI 引用（#18） | question 物件的 `ai_answer`、`citations` | 畫面上的草稿與引用來源 | `feature/c-citations-idempotent-submit` |
|莊詔允（B，Joey）| 檢索與 prompt（#15）；Gemini 呼叫與 `RagGenerator`（#16） | 問題文字＋專案文件＋已核准答案 | 照 A 的介面回傳 `AnswerResult` | `feature/b-retrieval`、`feature/b-llm-generator` |
|張予綸（D，Aaron）| 沒有新增實作；review #24，從 Mentor 端驗證 AI 接上後的情境 | 合併後的後端 | review 結果（#24） | — |

**Route 2 only: boxes only their author could explain** (these become a pairing or review task after today):

> 沒有進行 trace（沒有舉行 session）。

**Things we are leaving out on purpose today:**

> 向量檢索（改用 BM25，`DECISION.md` 2026-11-22）

---

## Part 3 ★ | Build your piece, then connect them together (30 min)

**3a. Build (20 min, separately).** Each person or pair builds their task on their own branch, using the hand-offs from Part 2. AI tools are fine, but **you must be able to explain what you keep**. Stuck for about five minutes? **Fake it at your edge:** return a hard-coded answer in the agreed format so the others are not blocked, and write down what you faked.

**3b. Connect (10 min, together, one shared screen).** Bring the pieces into one branch (`skeleton`), **one piece at a time, in path order**. For each piece:
1. **Someone who did not write it** reads it and says in one or two sentences what it does. The author corrects them if needed
2. Merge it into `skeleton` and **run the example through**
3. If the connection fails, fix it together: usually the hand-off format did not match

| Piece | Built by | Explained by | Connected? (yes / with a fix / not yet) | What we had to fix at the connection |
|---|---|---|---|---|
| `ai_hook` 介面（#12） | 蘇祐生（A，Vincent） | 張予綸（D，Aaron，review #12） | yes | — |
| 檢索（#15） | 莊詔允（B，Joey） | 蘇祐生（A，Vincent，review #15） | yes | 建議修：會讀到 `.json`／`.yaml` 等可能含金鑰的檔案、每次提問都重建索引 |
| Gemini＋`RagGenerator`（#16） | 莊詔允（B，Joey） | 蘇祐生（A，Vincent，review #16，Request changes） | with a fix | 程式碼裡的 `argv[1]` 被當成引用；`[1, 3]` 格式抓不到；`Sources:` 寫進答案本身 |
| 接上 `main.py`（#24） | 蘇祐生（A，Vincent） | 張予綸（D，Aaron，review #24） | yes | 沒有衝突；`CP2_AI` 打錯字時會直接報錯，不會默默退回 placeholder |

**Where did it first run end to end?** (a time, or "not yet")

> 2026-11-28 在 PR #24 merge 後，AI draft answer 取代 placeholder；2026-11-29 在 `e06c73d` 用真的 Gemini 跑完 #26 的整合測試。

**What did we fake or stub?** (it is fine to fake things; write them down so you do not forget)

> 之前的前端自動測試裡的模型回覆用固定的假回應；瀏覽器測試強制使用 placeholder；預設的 `CP2_AI` 仍是 placeholder，要設定 key 才會用真的 AI。

---

## Part 4 ★ | Open the pull request together (15 min)

1. Open **one pull request** from your `skeleton` branch to `main` (it keeps everyone's commits, so all four of you show in the history), using your PR template. Fill in **"What this PR does"** in your own words, with the **author reading it aloud**.
2. The **current code steward** reviews it **on screen with everyone watching**. The steward leaves at least one real comment: a question, a concern, or a specific suggestion. "Looks good" on its own does not count.
3. The author responds to the comment (answers it or changes the code).
4. The steward approves and merges.

If your team is changing stewards, the incoming steward approves this one as their first action. If you are unsure whose turn it is, check `DECISIONS.md`.

| | |
|---|---|
| Link to the merged PR | https://github.com/Day-Aaron-661/CSIC2026/pull/16 |
| Steward who reviewed | 蘇祐生（A，Vincent） |
| Steward's comment (copy it here) | Request changes：「程式碼裡的 `argv[1]`、`items[3]` 會被當成引用標記」（`pipeline.py` L22、`adapter.py` L19），另有 2 個建議修、2 個 nit |
| How the author answered | 莊詔允（B，Joey）修正全部 5 點和 3 個 nit 並補測試；蘇祐生（A，Vincent）在合併後跑過後端 89、e2e 45 個測試後 approve |

**Add one line to `DECISIONS.md`** about the biggest choice you made today (for example, what you cut, what you faked, or a hand-off format you agreed):

> 已有：`DECISION.md` 2026-11-22「檢索用 BM25 加上 LLM 改寫查詢，不用向量檢索」（#15、#16）。不採用向量檢索，因為要另外下載模型或付費服務、CI 每次要重裝；用 LLM 改寫查詢補上 BM25 漏掉的換句話說。
---

## Part 5 | Team check (5 min)

Answer these together, honestly. Nobody is graded on how good the answers sound.

1. **What worked well in how we worked together today?**

   > 沒有開 session，無法回答。

2. **What was hard or awkward?** (for example: one person doing most of the typing, long silences, disagreeing about direction, tool problems)

   > 沒有一起把路徑接起來。#9（新人端）的 base branch 選錯，要靠 #10 才進 `main`；外部 review #19（2026-11-23）指出「把 B 的 AI 接到 A 的 API」沒有人負責，`main` 上的 AI 到 #24（2026-11-28）才接上。

3. **Who had the least chance to contribute, and what would help next time?** (Route 2: was there a box only one person could explain? What will we do about it?)

   > 這個 slice 中 D 沒有實作，只做 review（#12、#24）。沒有做 trace，所以不知道哪些 box 只有作者能解釋。下次 trace 時由非作者解釋每個 box。

4. **What is the one thing we will do differently in the next team session** (merge day)?

   > 一起開 session，四個人一起把各自的部分接起來。

5. **Blockers we found** (technical or otherwise) and who will follow up:

   > AI 接上 API 沒人負責：A（Vincent）在 #24 補上，已解決。#26 整合測試發現的問題開成 #34（Wyatt）和 #35（Joey），CP2 之後修。

---

## Quick checklist (for you, not for grading)

☐ All four of us were present for the session
☐ All four of us built a piece, and each piece was explained by someone who did not write it
☐ We have one agreed sentence about what the tool does
☐ The pieces connected and something ran from input to output (Route 2: the new slice works), even if some parts were faked
☐ The PR was reviewed by the steward with at least one real comment, and merged
☐ We saved this worksheet as `docs/walking_skeleton.md` and added a line to `DECISIONS.md`

If you could not tick all of these, that is okay. Write what happened in Part 5 and submit what you have.

