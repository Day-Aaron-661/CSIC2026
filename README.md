# Handoff README — Newcomer Q&A tool (CSIC2026)

This guide takes you from a fresh clone to a running app, with real AI drafts and passing tests, without needing to ask anyone. It describes `main` at `fbaf63b` (2026-12-24).

**What the tool does:**
1. A newcomer asks a project question.
2. The AI drafts an answer from the project's documents, with citations.
3. A mentor reviews, edits and approves the draft.
4. Only then does the newcomer see it as "Mentor-reviewed".
5. Approved answers are reused for similar questions later.

**The AI never approves anything.**

---

## 1. What you need

| Tool | Version | Check with |
|---|---|---|
| Git | any recent | `git --version` |
| Python | **3.11 or newer** (CI uses 3.11) | `python --version` (macOS/Linux may need `python3`) |
| Node.js | **20 or newer** (CI uses 20), includes npm | `node --version` |
| A Chromium browser | only for the browser tests; installed by Playwright in step 5 | — |

**Ports:** port **8000** (backend) and port **5173** (frontend) must be free.

**API keys:**
- **None are needed to run the app or the tests.**
- A key is needed only for real AI drafts (section 3).

## 2. Run it (no AI key, about 5 minutes)

### 2.1 Clone

```bash
git clone https://github.com/Day-Aaron-661/CSIC2026.git
cd CSIC2026
```

All commands below start from this repository root, called `<repo>`.

### 2.2 Backend (terminal 1)

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Windows (PowerShell):**
```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

If PowerShell refuses to run `Activate.ps1`, run this once and try again:
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

**Check it worked:** open http://localhost:8000/api/health. You should see:
```json
{"ok": true, "mode": "placeholder", "schema_version": 2}
```

- The database is created automatically at `backend/data/cp2.sqlite3`. It is gitignored.
- Older database files are migrated automatically when the backend starts.

### 2.3 Frontend (terminal 2)

```bash
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**.

### 2.4 Try the whole flow

Open two browser tabs at http://localhost:5173.

1. **Tab 1: choose Newcomer.**
   - Type a question in **Project question** and press **Submit question**.
   - The card shows "Awaiting mentor review" and a draft.
   - In placeholder mode, the draft is a labeled demo text, **not AI-generated**. The banner at the top of the page shows which AI mode is active.
   - The history shows **This browser** by default: only questions submitted from this browser. **All shared questions** shows everyone's.
2. **Tab 2: choose Mentor.**
   - The question appears under **Pending questions** within about 5 seconds. **Refresh queue** also works.
   - The answer box is pre-filled with the draft. Edit it and enter a name in **Reviewer (demo display name)**. The name is only a display string; there is no login.
   - With a real AI draft, the card also lists **Sources the AI draft cites**, and points out sentences to handle before approving, such as "Please confirm with a mentor". These are hints; they never block approval.
   - Press **Approve answer**.
3. **Back in tab 1.**
   - Within 5 seconds the card shows "Mentor reviewed" with your answer.
   - **Original draft** still shows the draft so you can compare.
4. **Reuse.**
   - Ask a similar question in tab 1.
   - In tab 2, the new card lists **Previously approved answers** (keyword match, not AI).
   - **Use as starting point** copies one into the answer box.
   - **Search approved answers** searches all approved answers.

Interactive API docs are at http://localhost:8000/docs. The full API contract is in `docs/API_CONTRACT.md`.

## 3. Real AI drafts (optional)

The backend picks the draft source at startup with the environment variable **`CP2_AI`**:

| `CP2_AI` | Draft comes from | Key needed |
|---|---|---|
| `placeholder` (default) | A fixed, labeled demo text | none |
| `claude` | B's retrieval pipeline plus Claude (Anthropic API). **This is the main mode.** | environment variable **`ANTHROPIC_API_KEY`** |
| `gemini` | B's retrieval pipeline plus Gemini. **This is the backup mode.** | a gitignored key file, see 3.4 |

**Any other value stops the server at startup.** This is on purpose, so a typo never silently falls back to placeholder.

### 3.1 Get a key

- Create an Anthropic API key in the Anthropic Console. The account needs API billing; a consumer chat subscription alone does not include API access.
- **Do not ask a teammate to send you their key, and never commit a key or put it in a file inside the repository.**

### 3.2 Prepare the documents the AI may cite

The AI only answers from the folder named by **`CP2_AI_DOCS_DIR`**.

- The default folder is `backend/app/ai/documents/`, which is **empty**. With the default, every question fails with `no_context`.
- To use this project's own docs, copy `docs/` **without** the prompt-test logs.
- Why exclude them: `docs/prompt_tests/` and `docs/PROMPT_TEST_RESULTS.md` contain synthetic facts and injected instructions, and the AI would cite them as if they were real project documents (open issue #40).

**macOS / Linux:**
```bash
rsync -a --exclude prompt_tests --exclude PROMPT_TEST_RESULTS.md docs/ /tmp/cp2-docs/
```

**Windows (PowerShell):**
```powershell
robocopy docs "$env:TEMP\cp2-docs" /E /XD prompt_tests /XF PROMPT_TEST_RESULTS.md
```
robocopy exits with code 1 when it copied files successfully. That is not an error.

**Other documents:**
- You can point `CP2_AI_DOCS_DIR` at any other project's docs folder. Every subfolder is searched.
- Key and credential files such as `.env`, `*.pem`, `*.key` and `*secret*` are skipped automatically.
- Do not put confidential documents there unless you use Claude or a paid Gemini plan (see section 7).

### 3.3 Start the backend with Claude

Stop the backend from 2.2 first. Then, with the virtual environment active:

**macOS / Linux:**
```bash
cd backend
export ANTHROPIC_API_KEY=<your key>     # this terminal only
export CP2_AI=claude
export CP2_AI_DOCS_DIR=/tmp/cp2-docs
uvicorn app.main:app --reload --port 8000
```

**Windows (PowerShell):**
```powershell
cd backend
$env:ANTHROPIC_API_KEY = "<your key>"   # this terminal only
$env:CP2_AI = "claude"
$env:CP2_AI_DOCS_DIR = "$env:TEMP\cp2-docs"
uvicorn app.main:app --reload --port 8000
```

**Check it worked:**
1. http://localhost:8000/api/health should show `"mode": "claude"`.
2. Ask `What should I name my branch when I start a new feature?` in the Newcomer tab.
3. After about 5–15 seconds you should get a draft with **Sources for AI draft**, citing `TEAM_WORKFLOW.md`.

If you see **AI draft unavailable**, look up the reason in section 6.

### 3.4 Gemini (backup) — known limitation

**Gemini does not read its key from an environment variable.** B's adapter (`backend/app/ai/llm.py`) reads keys from a text file, one key per line.

1. Copy `backend/app/ai/gemini_api_keys.example.txt` to `backend/app/ai/gemini_api_keys.txt`. The copy is gitignored.
2. Put your own Gemini API key in it.
3. Start the backend with `CP2_AI=gemini` and `CP2_AI_DOCS_DIR` set, as in 3.3.

Notes:
- To keep the file outside the repository, set **`CP2_GEMINI_KEYS_FILE`** to its path.
- With several keys, the adapter rotates to the next key on HTTP 429, 401 or 403.
- **Never commit this file, and never show it on screen in a demo.**

## 4. All settings (environment variables)

Only variable names are listed here, never values of keys. Set them in the terminal before starting the server.

**Backend:**

| Variable | Default | What it does |
|---|---|---|
| `CP2_AI` | `placeholder` | `placeholder`, `claude` or `gemini` (section 3) |
| `ANTHROPIC_API_KEY` | none | Anthropic API key, needed for `CP2_AI=claude` |
| `CP2_AI_DOCS_DIR` | `backend/app/ai/documents/` (empty) | Folder of documents the AI may cite |
| `CP2_AI_TIMEOUT` | `30` | Seconds to wait for a whole draft. After that, the question is saved as failed with `timeout` |
| `CP2_DB_PATH` | `backend/data/cp2.sqlite3` | SQLite file. Use a new path for a clean demo |
| `CP2_CORS_ORIGINS` | `http://localhost:5173` | Comma-separated frontend origins allowed to call the API |
| `CP2_CLAUDE_MODEL` | `claude-opus-5-5` | Claude model ID |
| `CP2_CLAUDE_EFFORT` | `low` | `low`, `medium`, `high`, `xhigh` or `max`. Each draft makes 2 calls that must finish within `CP2_AI_TIMEOUT` |
| `CP2_GEMINI_KEYS_FILE` | `backend/app/ai/gemini_api_keys.txt` | Path of the Gemini key file (3.4) |
| `CP2_GEMINI_MODEL` | `gemini-3.5-flash-lite` | Gemini model ID |
| `CP2_GEMINI_THINKING_LEVEL` | model default | Gemini thinking level |

**Frontend:**

| Variable | Default | What it does |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000` | Backend address used by the browser. Set it before `npm run dev` |

**Tests only:**

| Variable | Default | What it does |
|---|---|---|
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` | none | Use an already installed Chromium for browser tests |
| `CP2_PROMPT_TESTS` | unset (suite skipped) | `gemini` or `claude`: runs the prompt test suite against a real model |
| `CP2_PROMPT_RUNS` | `3` | Runs per prompt test case |
| `CP2_PROMPT_DELAY` | `4` | Seconds to wait before each model call (rate limits) |

## 5. Run the tests

Stop your dev servers on ports 8000 and 5173 first. The browser tests start their own servers with a throwaway database and placeholder AI, so they never touch your data or call a model.

**Backend tests** (from `<repo>`, virtual environment active):

macOS / Linux:
```bash
PYTHONPATH=backend python -m pytest -q backend/tests
```
Windows (PowerShell):
```powershell
$env:PYTHONPATH = "backend"; python -m pytest -q backend/tests
```

**Browser tests and build:**

Keep the backend virtual environment active. The test runner starts the backend with `python`.

```bash
cd frontend
npm ci
npx playwright install chromium        # first time only; Linux: npx playwright install --with-deps chromium
npm test
npm run build
```

**Prompt test suite (optional):**
- It calls a **real model** with synthetic documents and uses your quota.
- It takes about 10 minutes for 18 cases × 3 runs.
- It is skipped unless `CP2_PROMPT_TESTS` is set.

macOS / Linux:
```bash
PYTHONPATH=backend CP2_PROMPT_TESTS=claude python -m pytest -q backend/tests/test_prompt_suite.py
```
Windows (PowerShell):
```powershell
$env:PYTHONPATH = "backend"; $env:CP2_PROMPT_TESTS = "claude"; python -m pytest -q backend/tests/test_prompt_suite.py
```

- Each run writes a full record to `docs/prompt_tests/runs/<time>-<provider>.json` and `.md`.
- Earlier results are explained in `docs/PROMPT_TEST_RESULTS.md`.

**CI:** GitHub Actions (`.github/workflows/`) runs the backend tests, browser tests and build on every pull request.

## 6. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `No module named 'app'` when running pytest | `PYTHONPATH` not set | Run from `<repo>` with `PYTHONPATH=backend` (section 5) |
| `uvicorn: command not found` / `npm test` cannot start the backend | Virtual environment not active | Activate `.venv` (2.2) in that terminal |
| PowerShell says `npm.ps1 cannot be loaded because running scripts is disabled` | Windows execution policy | Use `npm.cmd` instead of `npm`, or change the policy as in 2.2 |
| Server stops at startup mentioning `CP2_AI` | Unknown value | Use `placeholder`, `claude` or `gemini` |
| Frontend shows **Cannot connect to backend** | Backend not running, wrong `VITE_API_URL`, or origin not in `CP2_CORS_ORIGINS` | Check http://localhost:8000/api/health; see "Other devices" below |
| `address already in use` / browser tests fail at start | Port 8000 or 5173 is busy | Stop the other server, then retry |
| Draft says **AI draft unavailable** | The AI step failed; the question is still saved for the mentor | Check `ai_error` on the question at http://localhost:8000/api/questions and use the next rows. After fixing the cause, press **Retry AI draft** on the newcomer's card, or let the mentor write the answer |
| `ai_error: no_context` | No relevant passage in `CP2_AI_DOCS_DIR` (the default folder is empty) | Set `CP2_AI_DOCS_DIR` (3.2) |
| `ai_error: llm_not_configured` | No key: `ANTHROPIC_API_KEY` not set in that terminal, or Gemini key file missing or empty | Set the key and restart the backend |
| `ai_error: llm_error:<type>` | The model API returned an error (for example 503, quota or a network problem) | Press **Retry AI draft** later. For Gemini, you can also add another key to the file |
| `ai_error: timeout` | The draft took longer than `CP2_AI_TIMEOUT` | Press **Retry AI draft**, or raise `CP2_AI_TIMEOUT` and restart the backend |
| `ai_error: empty_question` / `empty_response` / `empty_answer` / `invalid_result` / `exception:<type>` | Empty input, or the model or adapter returned nothing usable | Ask again; if it repeats, report it to the AI owner (B) |
| **Retry AI draft** says it could not confirm regeneration | The backend did not reply, or it refused (HTTP 409): the question is already approved, its draft is no longer failed, or a retry is already running | Press **Refresh answers** and check the card before trying again |
| A question is missing from the newcomer history | It was submitted from another browser, or before this browser started remembering | Choose **All shared questions** |
| Approving shows an error about the AI failure notice | The backend refuses to approve the failure text unchanged (HTTP 422) | Write a real answer, then approve |
| Approving shows "already reviewed" (HTTP 409) | Someone else approved it first; only the first approval counts | Nothing to do; the queue refreshes |
| Want an empty queue | Old questions are in the database | Stop the backend and delete the SQLite file (with its `-wal` and `-shm` files), or set `CP2_DB_PATH` to a new file |

**Other devices on the same network** (for example a second laptop as the mentor):
1. Find your LAN IP, written as `<ip>` below.
2. Start the backend with `--host 0.0.0.0` and `CP2_CORS_ORIGINS=http://localhost:5173,http://<ip>:5173`.
3. Start the frontend with `VITE_API_URL=http://<ip>:8000`. `npm run dev` already listens on all interfaces.
4. Open `http://<ip>:5173` on the other device.
5. Allow Python and Node through the firewall if asked.

**Warning:** anyone on that network can then submit questions using your key, and approve answers, because there is no login.

## 7. Where things are and who owns them

| Path | What | Owner |
|---|---|---|
| `backend/app/main.py`, `routes.py`, `db.py`, `repository.py`, `ai_hook.py` | API, SQLite storage and migrations, the AI boundary (timeouts, failure handling) | A — Vincent |
| `backend/app/ai/` | Retrieval (BM25 + LLM query rewrite + RRF), prompts, Claude/Gemini calls, citation checks | B — Joey (Claude call: A) |
| `frontend/src/features/newcomer/` | Newcomer view | C — Wyatt |
| `frontend/src/features/mentor/` | Mentor review queue, approved-answer reuse | D — Aaron |
| `frontend/src/api.js` | The only place the frontend makes HTTP requests | shared |
| `frontend/src/App.jsx` | Header, notice banner, Newcomer/Mentor switch | shared — coordinate before editing |
| `backend/tests/`, `frontend/tests/` | pytest, Playwright, prompt test suite | each owner |
| `DECISION.md` | Every design decision, with reasons and who led it (mostly in Chinese) | team |
| `docs/` | API contract, architecture, handoffs, evaluation, user tests | team |

**Before you change something:**
- Read `docs/TEAM_WORKFLOW.md`.
- Branch from the latest `main` as `feature/<a|b|c|d>-...`.
- Keep one change per PR.
- Never merge your own PR; the code steward merges.
- Any change to a shared API must update `docs/API_CONTRACT.md` and be discussed in the PR first.

**Known limitations on `main`:**
- **No login.** The reviewer name is just text and must not be used for authorization. Anyone who can open the page can approve answers.
- **Data goes to an outside service.** Each draft sends the question, the retrieved passages and the approved answers to the model provider.
  - The Anthropic API does not use them for training by default.
  - **Free-tier Gemini may use them to improve Google's products**, so with free Gemini only put public project documentation in `CP2_AI_DOCS_DIR` (`DECISION.md` 2026-11-29).
- **Question history is not private.** **This browser** is only a display filter. Everyone can see every question under **All shared questions**.
- **Failed AI drafts are not retried automatically.** The newcomer presses **Retry AI draft**, or the mentor writes the answer: for a failed draft, the mentor's answer box starts empty.
- **Review hints are limited.** They only match a few known English sentences. They do not check whether a draft is correct or its sources are current.
- **Leftover draft labels.** Drafts sometimes still start with a model-written label such as "DRAFT ANSWER:" or a Chinese preamble. Mentors should delete it before approving.
