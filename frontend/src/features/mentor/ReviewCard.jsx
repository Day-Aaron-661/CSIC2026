import React, { useRef } from 'react';
import KnowledgeMatches from './KnowledgeMatches.jsx';
import Timestamp from './Timestamp.jsx';
import { aiDraftFailed, draftCitations, initialDraft } from './drafts.js';
import { findReviewHints, HINT_MESSAGES } from './reviewHints.js';

const MAX_ANSWER = 10000;

// Disabled for the demo (decision 2026-11-20): the backend still returns a fixed
// placeholder instead of an AI draft, and approving it is allowed for now.
// Uncomment this and the two marked lines below to block approving placeholder text.
// const DEMO_PLACEHOLDER_MARKER = '[DEMO PLACEHOLDER';
// function isDemoPlaceholder(text) {
//   return text.includes(DEMO_PLACEHOLDER_MARKER);
// }

export default function ReviewCard({ item, draft, matches, reviewerReady, approving, error, onDraftChange, onReset, onApprove }) {
  const answerRef = useRef(null);
  const failed = aiDraftFailed(item);
  const answerId = `mentor-answer-${item.id}`;
  const countId = `mentor-answer-count-${item.id}`;
  const hintsId = `mentor-answer-hints-${item.id}`;
  const citations = draftCitations(item);
  // Checked against what is in the box now, so a hint goes away once the mentor handles it.
  const hints = findReviewHints(draft);
  const trimmed = draft.trim();
  // Same as what the box started with: the AI draft, or empty when the AI draft failed.
  const unchanged = draft === initialDraft(item);
  const canApprove = reviewerReady && !approving && trimmed.length > 0 && trimmed.length <= MAX_ANSWER;
  // const canApprove = reviewerReady && !approving && trimmed.length > 0 && trimmed.length <= MAX_ANSWER && !isDemoPlaceholder(draft);

  // Reusing only fills the answer box; the mentor still has to approve it. Ask first only
  // when the box holds the mentor's own text: not when it is empty, still the AI draft,
  // or another suggestion that was just copied in unchanged.
  const reuseApprovedAnswer = (text) => {
    const ownText = trimmed.length > 0 && !unchanged && draft !== text
      && !matches.some(match => match.reviewed_answer === draft);
    if (ownText && !window.confirm('Replace your edited answer with this approved answer?')) return;
    onDraftChange(text.slice(0, MAX_ANSWER));
    answerRef.current?.focus();
  };

  return <article className="mentor-card" aria-labelledby={`mentor-question-${item.id}`} id={`mentor-card-${item.id}`}>
    <div className="mentor-card-meta">
      <span>Question #{item.id}</span>
      <span className="mentor-badge">Awaiting your review</span>
    </div>
    <h3 id={`mentor-question-${item.id}`}>{item.question}</h3>
    <p className="mentor-timestamp"><Timestamp value={item.created_at} prefix="Asked" /></p>

    {failed
      ? <div className="mentor-draft mentor-draft-failed">
        <h4>AI draft unavailable</h4>
        <p className="mentor-text">The AI could not generate a draft for this question. Write the answer yourself from project material.</p>
      </div>
      : <div className="mentor-draft">
        <h4>AI draft · not reviewed</h4>
        <p className="mentor-text">{item.ai_answer ?? ''}</p>
        {citations.length > 0 && <div className="mentor-citations">
          <h5>Sources the AI draft cites</h5>
          <p className="mentor-help">Check these are still current, for example names and process steps, before approving.</p>
          <ol>
            {citations.map(citation => <li key={citation.number} value={citation.number}>
              <span className="mentor-citation-source">{citation.source}</span>
              {citation.locator && <span className="mentor-citation-locator"> · {citation.locator}</span>}
              {citation.snippet && <details>
                <summary>Show cited text</summary>
                <p className="mentor-text">{citation.snippet}</p>
              </details>}
            </li>)}
          </ol>
        </div>}
      </div>}

    <KnowledgeMatches cardId={item.id} matches={matches} disabled={approving} onUse={reuseApprovedAnswer} />

    <label htmlFor={answerId}>Mentor verified answer</label>
    <p className="mentor-help" id={`${answerId}-help`}>
      {failed
        ? 'Starts empty because there is no AI draft. Write an answer you have checked against project material.'
        : 'Pre-filled with the AI draft. Check it against project material and edit before approving.'}
    </p>
    <textarea
      ref={answerRef}
      id={answerId}
      value={draft}
      onChange={event => onDraftChange(event.target.value)}
      maxLength={MAX_ANSWER}
      rows={6}
      disabled={approving}
      aria-describedby={`${answerId}-help ${countId}${hints.length ? ` ${hintsId}` : ''}`}
    />
    {/* A hint, not a block: Approve stays available (issue #50). */}
    {hints.length > 0 && <div className="mentor-warning mentor-hints" id={hintsId} role="note">
      <p>Before approving, handle {hints.length === 1 ? 'this sentence' : 'these sentences'} from the AI draft:</p>
      <ul>
        {hints.map(hint => <li key={`${hint.kind}:${hint.sentence}`}>
          <q>{hint.sentence}</q> {HINT_MESSAGES[hint.kind]}
        </li>)}
      </ul>
    </div>}
    <div className="mentor-card-footer">
      <span id={countId} className="mentor-help">
        {draft.length.toLocaleString()} / {MAX_ANSWER.toLocaleString()} characters{unchanged ? (failed ? '' : ' · unchanged from AI draft') : ' · edited'}
      </span>
      <div className="mentor-actions">
        <button type="button" className="secondary" onClick={onReset} disabled={approving || unchanged}>{failed ? 'Clear answer' : 'Reset to AI draft'}</button>
        <button type="button" onClick={onApprove} disabled={!canApprove}>{approving ? 'Approving…' : 'Approve answer'}</button>
      </div>
    </div>
    {/* {isDemoPlaceholder(draft) && <p className="mentor-help">Replace the demo placeholder with a verified answer before approving.</p>} */}
    {error && <p className="mentor-error" role="alert">
      Approval was not confirmed ({error}). Your answer is still here. Try again; if it keeps failing, refresh the queue.
    </p>}
  </article>;
}
