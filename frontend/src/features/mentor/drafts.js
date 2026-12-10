// What a question's answer box starts with (and returns to on reset).
// A failed AI draft is only a fixed "no draft" notice, not an answer, so the mentor
// starts from an empty box and writes the answer (decision 2026-12-02, option B).
export function initialDraft(item) {
  return item.ai_status === 'failed' ? '' : (item.ai_answer ?? '');
}

export function aiDraftFailed(item) {
  return item.ai_status === 'failed';
}
