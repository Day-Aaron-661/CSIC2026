import React, { useState } from 'react';
import { flushSync } from 'react-dom';
import QuestionCard from './QuestionCard.jsx';
import useNewcomerQuestions from './useNewcomerQuestions.js';
import './newcomer.css';

export default function NewcomerView() {
  const [question, setQuestion] = useState('');
  const [filter, setFilter] = useState('all');

  const [historyScope, setHistoryScope] = useState('browser');
  const { items, loaded, refreshing, loadError, refresh, submitting, submitError, submittedId, submit, localHistory, retryingId, retryErrorId, retry } = useNewcomerQuestions();
  const localKeys = new Set(localHistory.map(entry => JSON.stringify(entry)));
  const browserItems = items.filter(item => localKeys.has(JSON.stringify([
    item.id, typeof item.created_at === 'string' ? item.created_at : null
  ])));
  const scopedItems = historyScope === 'browser' ? browserItems : items;
  const pending = scopedItems.filter(item => item.status === 'pending').length;
  const approved = scopedItems.filter(item => item.status === 'approved').length;
  const visible = scopedItems.filter(item => filter === 'all' || item.status === filter);
  const filters = [
    { value: 'all', label: 'All', count: scopedItems.length },
    { value: 'pending', label: 'Awaiting review', count: pending },
    { value: 'approved', label: 'Reviewed', count: approved }
  ];

  const onSubmit = async (event) => {
    event.preventDefault();
    if (await submit(question)) {
      setQuestion('');
      setFilter('all');
      setHistoryScope('browser');
    }
  };

  return <section className="newcomer" aria-labelledby="newcomer-title">
    <div className="newcomer-heading">
      <p className="newcomer-eyebrow">Newcomer workspace</p>
      <h2 id="newcomer-title">Ask about the project</h2>
      <p>Send a project question, then follow your mentor’s review here.</p>
    </div>

    <form className="newcomer-compose" onSubmit={onSubmit} aria-label="Ask a project question">
      <label htmlFor="newcomer-question">Project question</label>
      <p id="newcomer-question-help" className="newcomer-help">Include what you tried and where you got stuck.</p>
      <textarea
        id="newcomer-question"
        name="question"
        value={question}
        onChange={event => setQuestion(event.target.value)}
        maxLength={2000}
        rows={4}
        required
        disabled={submitting || retryingId !== null}
        aria-describedby="newcomer-question-help newcomer-question-count"
        placeholder="For example: How do I run the project locally?"
      />
      <div className="newcomer-compose-footer">
        <span id="newcomer-question-count" className="newcomer-help">{question.length.toLocaleString()} / 2,000 characters</span>
        <button type="submit" disabled={submitting || retryingId !== null || !question.trim() || question.trim().length > 2000}>
          {submitting ? 'Submitting…' : 'Submit question'}
        </button>
      </div>
      {submitError && <p className="newcomer-error" role="alert">We couldn’t confirm that your question was saved. Your draft is still here. Refresh the history before retrying, to avoid a duplicate.</p>}
      {submittedId !== null && <p className="newcomer-success" role="status">
        Question #{submittedId} submitted. <a href={`#question-${submittedId}`} onClick={() => flushSync(() => { setFilter('all'); setHistoryScope('browser'); })}>View question</a>
      </p>}
    </form>

    <section className="newcomer-history" aria-labelledby="newcomer-history-title">
      <div className="newcomer-history-heading">
        <div>
          <h2 id="newcomer-history-title">Shared question history</h2>
          <p className="newcomer-help">Checks for updates every 5 seconds while this page is visible.</p>
        </div>
        <button type="button" className="secondary" onClick={refresh} disabled={refreshing || submitting || retryingId !== null}>
          {refreshing ? 'Refreshing…' : 'Refresh answers'}
        </button>
      </div>

      <div className="newcomer-filters" role="group" aria-label="Choose question history">
        <button type="button" className={historyScope === 'browser' ? '' : 'secondary'} aria-pressed={historyScope === 'browser'} onClick={() => { setHistoryScope('browser'); setFilter('all'); }}>
          This browser ({browserItems.length})
        </button>
        <button type="button" className={historyScope === 'shared' ? '' : 'secondary'} aria-pressed={historyScope === 'shared'} onClick={() => { setHistoryScope('shared'); setFilter('all'); }}>
          All shared questions ({items.length})
        </button>
      </div>
      <p className="newcomer-help">
        {historyScope === 'browser'
          ? 'This browser remembers confirmed submissions only. Earlier questions may not appear here. This is not a private account or an access-control feature.'
          : 'Questions from every user are visible here. There is no login or private question history.'}
      </p>
      <div className="newcomer-filters" role="group" aria-label="Filter question history">
        {filters.map(option => <button
          type="button"
          key={option.value}
          aria-pressed={filter === option.value}
          className={filter === option.value ? '' : 'secondary'}
          onClick={() => setFilter(option.value)}
        >{option.label} ({option.count})</button>)}
      </div>

      <p className="newcomer-review-summary" role="status">
        {loaded ? `${pending} awaiting review · ${approved} mentor reviewed` : ''}
      </p>

      {loadError && <p className="newcomer-error" role="alert">
        {loaded
          ? 'Could not refresh questions. The last loaded answers are still shown. Try Refresh answers again.'
          : 'Could not load questions. Check your connection and try Refresh answers again.'}
      </p>}
      {!loaded && !loadError && <p className="newcomer-empty" role="status">Loading questions…</p>}
      {loaded && visible.length === 0 && <div className="newcomer-empty">
        <h3>{scopedItems.length === 0
          ? historyScope === 'browser' ? 'No questions from this browser yet' : 'No questions yet'
          : filter === 'pending' ? 'No questions waiting for review' : 'No reviewed answers yet'}</h3>
        <p>{scopedItems.length === 0
          ? historyScope === 'browser'
            ? 'Ask a question above to add it here. You can also choose All shared questions.'
            : 'Ask your first question above to start the conversation.'
          : 'Choose another filter to see more questions in this view.'}</p>
      </div>}
      <div className="newcomer-list">
        {visible.map(item => <QuestionCard key={item.id} item={item} onRetry={retry} retrying={retryingId === item.id} retryDisabled={submitting || retryingId !== null} retryError={retryErrorId === item.id} />)}
      </div>
    </section>
  </section>;
}
