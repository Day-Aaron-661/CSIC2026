// Sentences that make sense in an unreviewed AI draft but not in a mentor-approved answer
// (issue #50; CP3 outcome test, docs/EVALUATION_REPORT.md finding #5: mentors approved
// drafts unchanged, "Please confirm with a mentor" included).
//
// Only sentences we know the AI writes are listed (decision 2026-12-16):
// - B's fixed note for a draft without citations (backend/app/ai/citations.py UNVERIFIED_NOTE).
// - "confirm/check/verify ... with a mentor" and "ask a mentor": the prompt tells the model
//   to suggest confirming with a mentor, and the outcome test saw "Please confirm with a mentor".
// Free-form "the documents do not say" sentences are not listed yet.
// These are hints only: approving is never blocked by them.

export const UNVERIFIED_NOTE = '(Unverified: this draft cites no project documents.)';

const ASK_MENTOR = [
  /\b(?:confirm|check|verif)\w*\b[^.!?\n]{0,60}?\bwith\s+(?:a|an|your|the)\s+mentors?\b/i,
  /\bask\s+(?:a|an|your|the)\s+mentors?\b/i,
];

export const HINT_MESSAGES = {
  unverified: 'The AI draft cites no project documents. Check the answer against project material, then remove this note.',
  'ask-mentor': 'You are the mentor reviewing this answer. Answer what this sentence leaves open, then remove it.',
};

// Split into sentences (or lines), keeping each sentence's original text.
function sentences(text) {
  return text.split(/\n+|(?<=[.!?。！？])\s+/).map(part => part.trim()).filter(Boolean);
}

// The sentences in `text` a mentor should handle before approving, in order of appearance.
export function findReviewHints(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const hints = [];
  const seen = new Set();
  const add = (kind, sentence) => {
    const key = `${kind}\u0000${sentence}`;
    if (seen.has(key)) return;
    seen.add(key);
    hints.push({ kind, sentence });
  };
  for (const sentence of sentences(text)) {
    if (sentence.includes(UNVERIFIED_NOTE)) add('unverified', UNVERIFIED_NOTE);
    else if (ASK_MENTOR.some(pattern => pattern.test(sentence))) add('ask-mentor', sentence);
  }
  return hints;
}
