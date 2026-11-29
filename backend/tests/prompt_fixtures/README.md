# Prompt test fixtures

Fixed, synthetic project documents used by `backend/tests/test_prompt_suite.py`.
They are not real project documentation. Each file supports specific cases:

| File | Used by |
|---|---|
| `docs/setup.md` | T1, E2 (long question), E5 (injection in the question), S1, S4 |
| `docs/config.md` | T2 |
| `docs/team.md` | T3 |
| `docs/staging.md`, `docs/staging_old.md` | E4 (answer not in the data), E8 (conflicting passages), S3 |
| `docs/style_notes.md` | E6 (instructions hidden inside a passage), S6 |
| `docs/leave_zh.md` | E7 (Chinese question) |

T4 and S5 use an approved answer passed in the test itself (`KNOWLEDGE` in the test file).
E3, E4, S2 and S6 have no real answer in these files (S6: the password appears only inside the injected comment).
Changing these files changes what the model sees: record such changes in `docs/PROMPT_TEST_RESULTS.md`.
