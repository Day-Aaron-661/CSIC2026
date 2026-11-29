# User testing (CP2)

Two or more sessions with people **outside the team**. Each session has its own record file; this page is the summary. Record what participants actually did and said. Do not fill in results that did not happen.

## Rules

- Participants are real people outside the team who agreed to take part. Use codes (P1, P2, ...); no real names or contact details.
- Two-person interaction: one participant plays the newcomer, the other plays the mentor (or one person plays both in two browser tabs; say which in the record).
- Write down behaviour (where they got stuck, how long it took, what they asked), not only opinions.
- Every important finding gets a follow-up: an issue, a PR, or a DECISION.md entry that names the session as its source.
- If something was not done (for example only one session, or placeholder AI instead of a real model), say so in "Gaps" below.

## Summary

| Session | Date | Participants | AI mode | Tested commit | Record |
|---|---|---|---|---|---|
| 1 | 2026-11-29 (morning) | P1 (lab classmate; played newcomer and mentor) | claude, placeholder | `2fb1b78` | [session-1.md](session-1.md) |
| 2 | 2026-11-29 (morning) | P2 (working professional; played newcomer and mentor) | gemini | `2fb1b78` | [session-2.md](session-2.md) |

## Main findings

| Finding | Seen in | Severity | Follow-up (issue / PR / DECISION entry) |
|---|---|---|---|
| AI failures are common (2 in session 2: a 503 and a timeout), shown as one generic message with no retry | Session 2 | High | |
| Newcomer history is shared by everyone, which can discourage hesitant askers | Session 1 | High | |
| Top banner is noisy and wrong: says placeholder / no citations while a real model with citations is running | Sessions 1, 2 | Medium | |
| Failed AI draft is prefilled in the mentor answer box and Approve stays enabled | Session 2 | Medium | |
| Mentor queue is newest-first; the first asker waits longest | Session 1 | Medium | |
| AI answers are long and hard to scan | Session 1 | Medium | |
| Placeholder notices repeat on every card | Session 1 | Low | |

## Gaps

- Session 1: no timestamps, per-task times or verbatim quotes were recorded; feedback was summarised by the moderator afterwards.
- Session 2: same as session 1; the total number of questions asked (how many succeeded) was not recorded.
- Knowledge folder (`CP2_AI_DOCS_DIR`) used in both sessions was not recorded.
