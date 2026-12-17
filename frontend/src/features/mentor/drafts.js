// What a question's answer box starts with (and returns to on reset).
// A failed AI draft is only a fixed "no draft" notice, not an answer, so the mentor
// starts from an empty box and writes the answer (decision 2026-12-02, option B).
export function initialDraft(item) {
  return item.ai_status === 'failed' ? '' : (item.ai_answer ?? '');
}

export function aiDraftFailed(item) {
  return item.ai_status === 'failed';
}

function text(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

// The sources a working AI draft cites, so the mentor can check they are current (#50).
// Only for ai_status "ok": a failed or placeholder draft has no real sources to show.
// `number` keeps the position in `citations`, which is what [n] in the draft refers to,
// even when a malformed entry is skipped.
export function draftCitations(item) {
  if (item.ai_status !== 'ok' || !Array.isArray(item.citations)) return [];
  return item.citations.flatMap((citation, index) => {
    const source = text(citation?.source);
    if (!source) return [];
    return [{ number: index + 1, source, locator: text(citation.locator), snippet: text(citation.snippet) }];
  });
}
