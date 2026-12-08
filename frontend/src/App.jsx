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
    // Health reports the generator selected by the running backend. It does
    // not guarantee an API key works or that any individual answer is correct.
    api.health().then(health => {
      if (active) setAiMode(health?.mode || 'unknown');
    }).catch(() => {
      if (active) setAiMode('unknown');
    });
    return () => { active = false; };
  }, []);

  const modeMessage = aiMode === 'placeholder'
    ? 'Demo mode: answers are placeholders, not AI-generated drafts.'
    : MODE_LABELS[aiMode]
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
