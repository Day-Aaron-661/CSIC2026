import React, { useEffect, useState } from 'react';
import { api } from './api.js';
import NewcomerView from './features/newcomer/NewcomerView.jsx';
import MentorView from './features/mentor/MentorView.jsx';

const MODE_LABELS = { gemini: 'Gemini', claude: 'Claude' };

export default function App() {
  const [role, setRole] = useState('newcomer');
  const [aiMode, setAiMode] = useState('loading');

  useEffect(() => {
    let active = true;
    let latestCheck = 0;
    // A mode change requires a backend restart, but the page can remain open.
    // Recheck periodically while visible and immediately on returning to this tab.
    // An earlier slow response must never replace a more recent mode.
    const checkMode = () => {
      if (document.hidden) return;
      const currentCheck = ++latestCheck;
      // A reachable server can still hang. Bound the health check so the
      // banner never says "Checking…" forever, even without a fetch timeout.
      let timeoutId;
      const timedOut = new Promise((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('Health check timed out')), 5000);
      });
      Promise.race([api.health(), timedOut]).then(health => {
        if (!active || currentCheck !== latestCheck) return;
        const mode = health?.ok === true ? health.mode : null;
        setAiMode(mode === 'placeholder' || mode === 'gemini' || mode === 'claude' ? mode : 'unknown');
      }).catch(() => {
        if (active && currentCheck === latestCheck) setAiMode('unknown');
      }).finally(() => clearTimeout(timeoutId));
    };
    const onVisibility = () => {
      if (document.hidden) latestCheck += 1; // Ignore replies to hidden-tab checks.
      else checkMode();
    };
    checkMode();
    const interval = setInterval(checkMode, 15000);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      latestCheck += 1;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const modeMessage = aiMode === 'placeholder'
    ? 'Demo mode: answers are placeholders, not AI-generated drafts.'
    : (aiMode === 'gemini' || aiMode === 'claude')
      ? `AI mode: ${MODE_LABELS[aiMode]}. Drafts can include retrieved project-document citations, but may be wrong.`
      : aiMode === 'loading'
        ? 'Checking the backend AI mode…'
        : 'AI mode could not be confirmed. Check the backend before relying on a draft.';

  return <main>
    <header><h1>Project Onboarding Assistant</h1><p>Ask project questions · Mentor-reviewed answers</p></header>
    <nav aria-label="Choose demo view">
      <button className={role === 'newcomer' ? '' : 'secondary'} onClick={() => setRole('newcomer')}>Newcomer</button>
      <button className={role === 'mentor' ? '' : 'secondary'} onClick={() => setRole('mentor')}>Mentor</button>
    </nav>
    <div className="notice" role="note" aria-label="AI mode and privacy notice">
      {modeMessage} Only a mentor-reviewed answer should be treated as verified. There is no authentication. Do not enter confidential or personal information or documents.
    </div>
    {role === 'newcomer' ? <NewcomerView /> : <MentorView />}
  </main>;
}
