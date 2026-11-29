# User test session 1

- Date / time: 2026-11-29, morning
- Tested version: `main` @ `2fb1b78` (after #24)
- AI mode (`/api/health` → `mode`): claude and placeholder (both were tried)
- Knowledge folder (`CP2_AI_DOCS_DIR`): the participant's own project folder
- Participants (codes only, outside the team, consent given):
  - P1: lab classmate, outside the team — role: both newcomer and mentor (two browser tabs)
- Moderator / note taker: Vincent (A)

## Tasks

1. Newcomer: ask a question
2. Mentor: review the AI draft, edit if needed, approve
3. Newcomer: find the approved answer
4. Newcomer: ask a similar question; does the approved answer get reused?

## Observations

No timestamps were recorded for this session.

- P1 spent most of the session reading the generated answers.

## Results

Per-task completion, times and help were not recorded for this session.

## Participant feedback

Feedback from P1, as summarised by the moderator after the session (not verbatim quotes):

1. **Mentor queue order.** The queue shows the newest question at the top (#4, #3, #2), so the person who asked first ends up last.
2. **Shared newcomer history.** Every newcomer sees everyone's questions. For someone who is hesitant to ask, seeing other people's questions can add pressure.
3. **Repeated placeholder notices.** In placeholder mode there is a yellow warning at the top of the page, and every card has two more "not AI generated" notes. Visually noisy.
4. **AI answers are long.** The answer is hard to scan; the key point is not visible at a glance.

## Findings → follow-up

| Finding | Severity | Follow-up | Owner | Link |
|---|---|---|---|---|
| Mentor queue is newest-first; the first asker waits longest (backend `ORDER BY id DESC`) | Medium | Show the pending queue oldest-first | A / D | |
| Newcomer history is shared by everyone; conflicts with the goal of making newcomers comfortable asking | High | Show the newcomer's own questions by default | C | |
| Placeholder notices repeat on the page and on every card. (Team, while checking the code: the top notice also still says there is no retrieval or citations, which is no longer true.) | Low | Reduce to one notice; fix the outdated text; hide it when a real model is active | C | |
| AI answers are long and hard to scan (P1 spent most of the time reading answers) | Medium | Prompt: give the conclusion in one or two sentences first, then the steps | B | |
