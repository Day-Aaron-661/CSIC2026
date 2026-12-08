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
      api.health().then(health => {
        if (!active || currentCheck !== latestCheck) return;
        const mode = health?.ok === true ? health.mode : null;
        setAiMode(mode === 'placeholder' || mode === 'gemini' || mode === 'claude' ? mode : 'unknown');
      }).catch(() => {
        if (active && currentCheck === latestCheck) setAiMode('unknown');
      });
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
    <header><h1>CP2 Onboarding Assistant</h1><p>Team scaffold · shared API · two-person workflow</p></header>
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
