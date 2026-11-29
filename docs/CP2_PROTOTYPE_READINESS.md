# CP2 prototype — PR evidence and final integration checklist

Updated: 2026-11-29. This checklist reflects observed repository state; unchecked items are **not** claimed as completed.

## 1. Merged pull requests

| Area | Owner | Pull requests | Status |
| --- | --- | --- | --- |
| Shared starter API / layout | Wyatt (C) | [#8](https://github.com/Day-Aaron-661/CSIC2026/pull/8), [#9](https://github.com/Day-Aaron-661/CSIC2026/pull/9), [#10](https://github.com/Day-Aaron-661/CSIC2026/pull/10) | Merged |
| A — API / database | Vincent | [#12](https://github.com/Day-Aaron-661/CSIC2026/pull/12), [#13](https://github.com/Day-Aaron-661/CSIC2026/pull/13) | Merged |
| A — AI switch (`CP2_AI`) and Claude | Vincent | [#24](https://github.com/Day-Aaron-661/CSIC2026/pull/24) | Merged |
| B — retrieval and LLM adapter | Joey | [#15](https://github.com/Day-Aaron-661/CSIC2026/pull/15), [#16](https://github.com/Day-Aaron-661/CSIC2026/pull/16) | Merged |
| C — newcomer citations, request IDs and resilient UI | Wyatt | [#18](https://github.com/Day-Aaron-661/CSIC2026/pull/18) | Merged |
| D — mentor review / knowledge reuse | Aaron | [#11](https://github.com/Day-Aaron-661/CSIC2026/pull/11), [#14](https://github.com/Day-Aaron-661/CSIC2026/pull/14) | Merged |
| D — prompt documentation card and prompt test suite | Aaron | [#33](https://github.com/Day-Aaron-661/CSIC2026/pull/33) | Merged |
| User tests and design rationale | Vincent | [#30](https://github.com/Day-Aaron-661/CSIC2026/pull/30) | Merged |
| Decision log (`DECISION.md`) | A / B / C / D | [#25](https://github.com/Day-Aaron-661/CSIC2026/pull/25), [#32](https://github.com/Day-Aaron-661/CSIC2026/pull/32), [#39](https://github.com/Day-Aaron-661/CSIC2026/pull/39), [#31](https://github.com/Day-Aaron-661/CSIC2026/pull/31) | Merged ([#23](https://github.com/Day-Aaron-661/CSIC2026/issues/23) closed) |
| Team docs: PR template, AI guidelines | — | [#20](https://github.com/Day-Aaron-661/CSIC2026/pull/20), [#21](https://github.com/Day-Aaron-661/CSIC2026/pull/21), [#37](https://github.com/Day-Aaron-661/CSIC2026/pull/37) | Merged |

Owners should choose their own substantive PRs as submission evidence. PRs and review records are different from actual external user tests.

CI on `e06c73d` (the commit tested in #26): [Actions run 46268428647](https://github.com/Day-Aaron-661/CSIC2026/actions/runs/46268428647) passed. CI on `9d5f8b2` (after the docs-only #39 and #37): [Actions run 46277863156](https://github.com/Day-Aaron-661/CSIC2026/actions/runs/46277863156) passed.

## 2. Integration status

The AI switch (#24) is merged: `backend/app/main.py` picks the generator from `CP2_AI=placeholder|gemini|claude`, with `placeholder` as the default.

- [x] A/B/C/D's principal feature PRs are merged.
- [x] A: #24 reviewed (D) and merged with CI.
- [x] A real Gemini credential configured locally on a test machine (not in Git).
- [x] Model access and document retrieval confirmed with the project's own documents: real Gemini drafts with correct citations ([#26 results](https://github.com/Day-Aaron-661/CSIC2026/issues/26#issuecomment-7256794225)).
- [x] End-to-end scenario run on `main` (`e06c73d`) and results recorded in [#26](https://github.com/Day-Aaron-661/CSIC2026/issues/26). An earlier CI-based run on `2fb1b78` used a stubbed model.
- [x] Two outside-team user tests recorded in `docs/user-testing/` (#30).
- [x] Claude (`CP2_AI=claude`) tested with real model calls. The full end-to-end run in #26 used Gemini.
- [x] `DECISION.md` entries from A, B, C and D (#23).
- [x] Owners for the issues found in #26: [#34](https://github.com/Day-Aaron-661/CSIC2026/issues/34) (outdated top-of-page notice, Wyatt) and [#35](https://github.com/Day-Aaron-661/CSIC2026/issues/35) (model adds a DRAFT label that is pre-filled for mentors, Joey). Both are planned for after CP2, as is [#29](https://github.com/Day-Aaron-661/CSIC2026/issues/29).

## 3. Safe key setup on the demo machine

Gemini's adapter reads a local file; `backend/app/ai/gemini_api_keys.txt` is gitignored. **Do not commit, paste in an issue, or post the actual key in chat or group messages.** Copy the tracked example into this ignored location and insert the secret locally:

```bash
cp backend/app/ai/gemini_api_keys.example.txt backend/app/ai/gemini_api_keys.txt
# Edit gemini_api_keys.txt locally: one actual key per line (do not commit)
rsync -a --exclude prompt_tests --exclude PROMPT_TEST_RESULTS.md docs/ /tmp/cp2-docs/
cd backend
CP2_AI=gemini CP2_AI_DOCS_DIR=/tmp/cp2-docs uvicorn app.main:app --port 8000
```

**Do not use `CP2_AI_DOCS_DIR=../docs` directly.** `docs/prompt_tests/` and `docs/PROMPT_TEST_RESULTS.md` contain prompt-test logs with synthetic facts and injected instructions; the AI would retrieve and cite them as project documents.

For Claude, set `ANTHROPIC_API_KEY` in the process environment and `CP2_AI=claude`; make sure the account has actual API access. A consumer Claude subscription or login by itself does not establish API billing permission.

For development **without** credentials, use the default placeholder mode and label it truthfully. Never change security settings or upload credentials to make the demo appear complete.

## 4. Smoke-test steps

1. Start backend and frontend using the README commands. Verify `GET http://localhost:8000/api/health` reports the expected mode. A placeholder health mode means real AI is not active.
2. In a Newcomer tab, ask a question covered by the supplied project documents. Verify an answer or explicit failure state; when `ai_status=ok`, check any `citations` for accuracy.
3. In another browser, review/edit/approve the pending answer as a Mentor. Before approving, delete any `Sources:` block (#29) or DRAFT label (#35) from the pre-filled answer. Verify the Newcomer view updates and keeps the original draft distinct from the approved answer.
4. Ask a related follow-up; inspect whether the mentor-approved knowledge is retrieved appropriately, and whether the citations and refusal/error states remain honest.
5. Test no-key/no-context, duplicate submission, and backend-restart cases. Record actual observations rather than assuming tests passed.
6. From the repository root, run `PYTHONPATH=backend python -m pytest -q backend/tests`; from `frontend/` run `npm ci && npx playwright install chromium && npm test && npm run build`. Save the CI URL associated with the final integrated commit.

## 5. What to report in the group

All feature PRs, the AI switch, the prompt test suite, user tests and A/B/C/D decision entries are merged, and the real-model end-to-end run on `main` passed (Gemini). Claude has also been tested with real model calls. #29, #34 and #35 have owners and are planned for after CP2. The top-of-page notice still says answers are placeholders (#34); mention this when demoing.
