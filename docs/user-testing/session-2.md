# User test session 2

- Date / time: 2026-11-29, morning
- Tested version: `main` @ `2fb1b78` (after #24)
- AI mode (`/api/health` → `mode`): gemini
- Knowledge folder (`CP2_AI_DOCS_DIR`): the participant's own project folder
- Participants (codes only, outside the team, consent given):
  - P2: working professional, outside the team — role: both newcomer and mentor (two browser tabs)
- Moderator / note taker: Vincent (A)

## Tasks

1. Newcomer: ask a question
2. Mentor: review the AI draft, edit if needed, approve
3. Newcomer: find the approved answer
4. Newcomer: ask a similar question; does the approved answer get reused?

## Observations

No timestamps were recorded for this session.

- The AI draft failed twice: once Gemini returned HTTP 503, once the request timed out. Both times the newcomer saw the same text, "AI draft unavailable". The total number of questions asked was not recorded.
- When an AI draft had failed, the failure notice was prefilled in the mentor's answer box. Approving it returned the error "The AI failure notice cannot be approved…" (backend 422); nothing was approved.

## Results

Per-task completion, times and help were not recorded for this session.

## Participant feedback

Feedback from P2, as summarised by the moderator after the session (not verbatim quotes):

1. **AI failure notice is prefilled for the mentor, and Approve still works.** Approving shows an error. The backend blocks it (422), so nothing is approved, but the prefilled text is unnecessary. Suggestion: leave the answer box empty and disable Approve when the AI failed.
2. **AI failures are common and the reason is unclear.** A 503 and a timeout both showed the same "AI draft unavailable". There is no retry button, and the newcomer cannot tell whether the problem is temporary or caused by the question.
3. **The yellow top banner contradicts the actual mode.** It says "AI responses are explicitly labeled placeholders. No ... retrieval or citations yet", but the backend was running Gemini with citations. The banner is hard-coded and does not follow the mode.

## Findings → follow-up

| Finding | Severity | Follow-up | Owner | Link |
|---|---|---|---|---|
| Failed AI draft is prefilled in the mentor answer box and Approve stays enabled (backend returns 422) | Medium | Leave the box empty, show the reason, disable Approve when `ai_status=failed` (D already planned this in the #24 review) | D | |
| AI failures are common (2 in this session) and the newcomer sees one generic message with no retry | High | Backend: endpoint to regenerate a failed draft. Newcomer UI: readable reason (temporary vs. not) and a retry button. AI: consider retrying / switching key on 503 | A / C / B | |
| Top banner says placeholder / no citations while the backend runs Gemini with citations (also raised in session 1) | Medium | Show the banner from `/api/health` `mode`; hide it when a real model is active | C | |
