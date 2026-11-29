# CSIC2026 — CP2 Team Scaffold

**Status:** CP2 prototype in progress, **not** a finished AI product. The newcomer workspace supports question submission, shared history, review filters and automatic status updates against the persistent API. The mentor review queue pre-fills each answer with the draft for editing, checks for new questions automatically and approves each question at most once. Mentors also see previously approved answers to similar questions (keyword match, not AI) that they can reuse as a starting point, can search all approved answers, and get a clear error when an approval receives no reply. With `CP2_AI=gemini` or `claude` (see below), each question gets an AI draft built from retrieved project documents and mentor-approved answers, with citations; the default `CP2_AI=placeholder` stores a labeled placeholder instead. Drafts are never shown as approved until a mentor approves them. Both Gemini and Claude have been tested with real model calls; the full end-to-end run on `main` (#26) used Gemini. Authentication remains future work. Known open issues: #29, #34 and #35.

## Run locally

Python 3.11+ and Node 20+ recommended. In separate terminals:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows PowerShell: .venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. In one browser tab select **Newcomer** and submit a question; in another select **Mentor**. The question appears in the queue within about five seconds (**Refresh queue** is also available); the answer box is pre-filled with the unreviewed draft, so check and edit it, then approve. Once some answers are approved, a card for a similar question lists them under **Previously approved answers**; **Use as starting point** copies one into the answer box, which you still check and approve. **Search approved answers** above the queue searches them by keyword. Return to Newcomer: it refreshes on returning to the visible tab and checks every five seconds while visible. **Refresh answers** is also available. Both views use the same SQLite-backed API. API docs: http://localhost:8000/docs.

Backend settings (environment variables): `CP2_DB_PATH` (SQLite file, default `backend/data/cp2.sqlite3`), `CP2_CORS_ORIGINS` (comma-separated, default `http://localhost:5173`), `CP2_AI_TIMEOUT` (seconds, default 30). Existing database files are migrated automatically on startup.

### Real AI drafts (optional)

By default the backend stores a placeholder draft (`CP2_AI=placeholder`), so no key is needed for development, tests or CI. To draft answers with Claude through B's retrieval pipeline (`backend/app/ai/`):

```bash
# Set the Anthropic API key in this terminal only. Never commit it or put it in a file in the repo.
export ANTHROPIC_API_KEY=...
cd backend
CP2_AI=claude CP2_AI_DOCS_DIR=/path/to/project-docs uvicorn app.main:app --reload
```

- `CP2_AI_DOCS_DIR` is the folder of project documents the AI may cite (default `backend/app/ai/documents/`, empty). Every subfolder is searched. Mentor-approved answers are searched too.
- **Do not point it at this repository's whole `docs/` folder.** `docs/prompt_tests/` and `docs/PROMPT_TEST_RESULTS.md` hold prompt-test logs with synthetic facts and injected instructions, and the AI would cite them as project documents. Use a copy without them, for example `rsync -a --exclude prompt_tests --exclude PROMPT_TEST_RESULTS.md docs/ /tmp/cp2-docs/`.
- Model settings: `CP2_CLAUDE_MODEL` (default `claude-opus-5-5`) and `CP2_CLAUDE_EFFORT` (default `low`; each draft makes two calls that must finish within `CP2_AI_TIMEOUT`). If the model declines a request, the API retries it on a fallback model in the same call (`fallbacks: "default"`).
- `CP2_AI=gemini` still runs B's original Gemini adapter (keys in `backend/app/ai/gemini_api_keys.txt`, gitignored; copy `gemini_api_keys.example.txt` and add one key per line). This is the mode tested end to end in #26.
- When nothing relevant is found, or the model is unavailable, the question is still saved with `ai_status="failed"` and a reason in `ai_error` (for example `no_context`, `llm_not_configured` or `llm_error:APIConnectionError`) for the mentor to answer. `GET /api/health` reports the active `mode`. An unknown `CP2_AI` value stops the server at startup.

## Verify

From the repository root, after installing backend requirements:

```bash
PYTHONPATH=backend python -m pytest -q backend/tests
cd frontend
npm ci
npx playwright install chromium
npm test
npm run build
```

Browser tests start their own frontend and backend with a disposable SQLite database. Stop development servers on ports 5173 and 8000 first. Linux CI uses `npx playwright install --with-deps chromium`. For an already installed Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its executable path.

See [Newcomer implementation and handoff](docs/NEWCOMER_HANDOFF.md) for the C scope, design rationale, error behavior and review steps, and [Mentor implementation and handoff](docs/MENTOR_HANDOFF.md) for the D equivalent.

## Four independent work areas

| Owner | Area | First implementation PR | Second implementation PR |
|---|---|---|---|
| Vincent (A) | `backend/app/` | Data/API robustness, schema | Review state transitions, persistence tests |
| Joey (B) | `backend/app/ai/` | Document retrieval + model adapter | Failure handling, citations, prompt regression tests |
| Wyatt (C) | `frontend/src/features/newcomer/` | Newcomer question and answer UI | Refresh/status flow, error and accessibility UX |
| Aaron (D) | `frontend/src/features/mentor/` | Mentor queue/review UI | Verified knowledge lookup/reuse |

**Integration:** C's view is now in `frontend/src/features/newcomer/` with scoped styles and a local data hook. D's view is now in `frontend/src/features/mentor/` with scoped styles and a local data hook; `App.jsx` keeps the shared header, notice and view switch. Coordinate edits to App.jsx. B's AI implementation should be called through a function behind `POST /api/questions` without changing the response contract. A is responsible for shared API/storage changes.

Before changing a shared contract, discuss it in a PR and update `docs/API_CONTRACT.md`. See `docs/TEAM_WORKFLOW.md` for work and PR rules. Existing CP1 files are intentionally untouched.

## Security and scope

Demo only. Reviewer name is just a string, not a verified login; do not use it as an authorization control. No secrets or real internal project data should be added. Do not report placeholder responses as AI results. Production needs authentication, authorization, private storage, input safeguards and a credible RAG evaluation.
