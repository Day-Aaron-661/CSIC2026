import { test as base, expect } from '@playwright/test';

// Matches both the list (/api/questions?status=pending) and review (/api/questions/{id}/review) URLs.
const API = /\/api\/questions/;
const CORS = {
  'access-control-allow-origin': 'http://localhost:5173',
  'access-control-allow-headers': 'Content-Type',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
};
const PLACEHOLDER = '[DEMO PLACEHOLDER — NOT AI GENERATED] This question has been submitted for mentor review.';

// Helpers follow frontend/tests/newcomer.spec.js; they are copied rather than shared
// so this PR does not modify C's test file.
const test = base.extend({
  runtimeErrors: [async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await use(errors);
    expect(errors, 'browser JavaScript errors').toEqual([]);
  }, { auto: true }],
});

function question(id, overrides = {}) {
  return {
    id,
    question: `Project question ${id}`,
    ai_answer: PLACEHOLDER,
    status: 'pending',
    reviewed_answer: null,
    reviewer: null,
    created_at: '2026-11-20T01:00:00+00:00',
    reviewed_at: null,
    ...overrides,
  };
}

function approved(item, body, overrides = {}) {
  return { ...item, status: 'approved', reviewed_answer: body.answer, reviewer: body.reviewer, reviewed_at: '2026-11-20T01:05:00+00:00', ...overrides };
}

function gate() {
  let release;
  const promise = new Promise(resolve => { release = resolve; });
  return { promise, release };
}

async function reply(route, data, status = 200) {
  await route.fulfill({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(data) });
}

function isMentorRead(request) {
  return request.method() === 'GET' && new URL(request.url()).searchParams.get('status') === 'pending';
}

function knowledgeItem(id, questionText, answer, overrides = {}) {
  return approved(question(id, { question: questionText }), { answer, reviewer: 'Senior mentor' }, overrides);
}

function singleQuestionId(request) {
  const match = new URL(request.url()).pathname.match(/\/api\/questions\/(\d+)$/);
  return match ? Number(match[1]) : null;
}

// By default a question that left the queue turns out to be approved by someone else.
function approvedElsewhere(route, id) {
  return reply(route, approved(question(id), { answer: 'Approved elsewhere', reviewer: 'Another mentor' }));
}

// handler receives only Mentor traffic; Newcomer's initial history read gets an empty list.
// knowledge answers GET /api/knowledge (approved answers); by default there are none.
// lookup answers GET /api/questions/{id}, which the queue sends before saying a question it
// had work on was reviewed elsewhere.
async function mockApi(page, handler, knowledge = route => reply(route, []), lookup = approvedElsewhere) {
  await page.route(/\/api\/knowledge/, async route => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS });
      return;
    }
    await knowledge(route);
  });
  await page.route(API, async route => {
    const request = route.request();
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS });
      return;
    }
    if (request.method() === 'GET' && singleQuestionId(request) !== null) {
      await lookup(route, singleQuestionId(request));
      return;
    }
    if (request.method() === 'GET' && !isMentorRead(request)) {
      await reply(route, []);
      return;
    }
    await handler(route);
  });
}

async function openMentor(page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Mentor', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Mentor — Review queue/ })).toBeVisible();
}

function card(page, text) {
  return page.getByRole('article').filter({ has: page.getByRole('heading', { name: text, exact: true }) });
}

test('pre-fills the AI draft, lets the mentor edit it, and approves exactly what was submitted', async ({ page }) => {
  let pending = [question(1)];
  const bodies = [];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      bodies.push(body);
      const item = pending.find(existing => existing.id === 1);
      pending = [];
      await reply(route, approved(item, body));
    } else await reply(route, pending);
  });
  await openMentor(page);
  const review = card(page, 'Project question 1');
  const answer = review.getByLabel('Mentor verified answer');
  await expect(answer).toHaveValue(PLACEHOLDER);
  await expect(review.getByText(/unchanged from AI draft/)).toBeVisible();
  await expect(review.getByRole('button', { name: 'Reset to AI draft' })).toBeDisabled();

  await page.getByLabel('Reviewer (demo display name)').fill('Test mentor');
  await answer.fill('  Start with README.md, then run both servers.  ');
  await expect(review.getByText(/· edited/)).toBeVisible();
  await review.getByRole('button', { name: 'Approve answer' }).click();

  await expect(review).toHaveCount(0);
  await expect(page.getByText('Question #1 approved. Newcomers now see your reviewed answer.')).toBeVisible();
  expect(bodies).toEqual([{ answer: 'Start with README.md, then run both servers.', reviewer: 'Test mentor' }]);
});

test('disables approval for a blank answer or reviewer, and can reset to the AI draft', async ({ page }) => {
  await mockApi(page, route => reply(route, [question(2, { ai_answer: 'Original AI draft' })]));
  await openMentor(page);
  const review = card(page, 'Project question 2');
  const answer = review.getByLabel('Mentor verified answer');
  const approve = review.getByRole('button', { name: 'Approve answer' });
  await expect(approve).toBeEnabled();

  await answer.fill('   ');
  await expect(approve).toBeDisabled();
  await review.getByRole('button', { name: 'Reset to AI draft' }).click();
  await expect(answer).toHaveValue('Original AI draft');
  await expect(approve).toBeEnabled();

  await page.getByLabel('Reviewer (demo display name)').fill('  ');
  await expect(approve).toBeDisabled();
  await expect(page.getByRole('alert')).toContainText('Enter a reviewer name');
  await expect(answer).toHaveAttribute('maxlength', '10000');
});

test('sends one approval for a double click and locks the card while it is pending', async ({ page }) => {
  const response = gate();
  let posts = 0;
  let pending = [question(3)];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      posts += 1;
      await response.promise;
      const item = pending[0];
      pending = [];
      await reply(route, approved(item, route.request().postDataJSON()));
    } else await reply(route, pending);
  });
  await openMentor(page);
  const review = card(page, 'Project question 3');
  await review.getByLabel('Mentor verified answer').fill('Verified answer');
  await review.getByRole('button', { name: 'Approve answer' }).evaluate(button => { button.click(); button.click(); });
  await expect.poll(() => posts).toBe(1);
  await expect(review.getByRole('button', { name: /Approving/ })).toBeDisabled();
  await expect(review.getByLabel('Mentor verified answer')).toBeDisabled();
  response.release();
  await expect(review).toHaveCount(0);
  expect(posts).toBe(1);
});

test('keeps the typed answer after a failed approval and allows an explicit retry', async ({ page }) => {
  let fail = true;
  let posts = 0;
  let pending = [question(4)];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      posts += 1;
      if (fail) {
        await reply(route, { detail: 'Temporarily unavailable' }, 503);
        return;
      }
      const item = pending[0];
      pending = [];
      await reply(route, approved(item, route.request().postDataJSON()));
    } else await reply(route, pending);
  });
  await openMentor(page);
  const review = card(page, 'Project question 4');
  const answer = review.getByLabel('Mentor verified answer');
  await answer.fill('Answer worth keeping');
  await review.getByRole('button', { name: 'Approve answer' }).click();
  await expect(review.getByRole('alert')).toContainText('Approval was not confirmed (Temporarily unavailable)');
  await expect(answer).toHaveValue('Answer worth keeping');
  expect(posts).toBe(1);

  fail = false;
  await review.getByRole('button', { name: 'Approve answer' }).click();
  await expect(review).toHaveCount(0);
  expect(posts).toBe(2);
});

test('explains a 409 when another mentor approved the question first', async ({ page }) => {
  let pending = [question(5)];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      pending = [];
      await reply(route, { detail: 'Already reviewed' }, 409);
    } else await reply(route, pending);
  });
  await openMentor(page);
  const review = card(page, 'Project question 5');
  await review.getByLabel('Mentor verified answer').fill('My late answer');
  await review.getByRole('button', { name: 'Approve answer' }).click();
  await expect(review).toHaveCount(0);
  // The mentor's own attempt failed, so the notice does not claim who approved it.
  await expect(page.getByText(/Question #5 is no longer pending\. It may have been approved by you/)).toBeVisible();
});

test('notifies only about edited questions that were reviewed elsewhere', async ({ page }) => {
  let pending = [question(6), question(7)];
  await mockApi(page, route => reply(route, pending));
  await openMentor(page);
  await card(page, 'Project question 6').getByLabel('Mentor verified answer').fill('Work in progress');
  await expect(card(page, 'Project question 7')).toBeVisible();

  pending = [];
  await page.getByRole('button', { name: 'Refresh queue' }).click();
  await expect(page.getByText('No pending questions')).toBeVisible();
  await expect(page.getByText(/Question #6 was already reviewed elsewhere/)).toBeVisible();
  await expect(page.getByText(/Question #7 was already reviewed elsewhere/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.getByText(/Question #6 was already reviewed elsewhere/)).toHaveCount(0);
});

test('polling adds new questions without overwriting a draft in progress', async ({ page }) => {
  await page.clock.install();
  let pending = [question(8)];
  await mockApi(page, route => reply(route, pending));
  await openMentor(page);
  const first = card(page, 'Project question 8').getByLabel('Mentor verified answer');
  await first.fill('Half-written answer');

  pending = [question(9, { ai_answer: 'Draft for question 9' }), question(8)];
  await page.clock.fastForward(5_100);
  await expect(card(page, 'Project question 9')).toBeVisible();
  await expect(card(page, 'Project question 9').getByLabel('Mentor verified answer')).toHaveValue('Draft for question 9');
  await expect(first).toHaveValue('Half-written answer');
});

test('pauses polling while hidden, resumes when visible, and stops after leaving the mentor view', async ({ page }) => {
  await page.clock.install();
  let mentorReads = 0;
  await mockApi(page, async route => {
    mentorReads += 1;
    await reply(route, [question(10)]);
  });
  await openMentor(page);
  await expect(card(page, 'Project question 10')).toBeVisible();

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const hiddenReads = mentorReads;
  await page.clock.fastForward(16_000);
  expect(mentorReads).toBe(hiddenReads);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(() => mentorReads).toBeGreaterThan(hiddenReads);

  await page.getByRole('button', { name: 'Newcomer', exact: true }).click();
  // Wait on the Newcomer form, not a history heading that C may rename (#49).
  await expect(page.getByLabel('Project question', { exact: true })).toBeVisible();
  const unmountedReads = mentorReads;
  await page.clock.fastForward(16_000);
  expect(mentorReads).toBe(unmountedReads);
});

test('the demo placeholder can still be approved unchanged (placeholder check is disabled)', async ({ page }) => {
  const bodies = [];
  let pending = [question(11)];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      bodies.push(route.request().postDataJSON());
      const item = pending[0];
      pending = [];
      await reply(route, approved(item, bodies[0]));
    } else await reply(route, pending);
  });
  await openMentor(page);
  const review = card(page, 'Project question 11');
  await expect(review.getByRole('button', { name: 'Approve answer' })).toBeEnabled();
  await review.getByRole('button', { name: 'Approve answer' }).click();
  await expect(review).toHaveCount(0);
  expect(bodies).toEqual([{ answer: PLACEHOLDER, reviewer: 'Mentor' }]);
});

test('long questions and literal markup fit a mobile viewport without executing HTML', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const literal = '<img src=x onerror="window.unexpectedHtml = true">';
  const longText = `How should I review ${'a'.repeat(180)}?`;
  await mockApi(page, route => reply(route, [question(12, { question: longText, ai_answer: literal })]));
  await openMentor(page);
  const review = card(page, longText);
  await expect(review.getByRole('paragraph').filter({ hasText: literal })).toHaveText(literal);
  await expect(review.getByLabel('Mentor verified answer')).toHaveValue(literal);
  expect(await page.evaluate(() => window.unexpectedHtml)).toBeUndefined();
  const width = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: window.innerWidth }));
  expect(width.content).toBeLessThanOrEqual(width.viewport);
  await page.screenshot({ path: testInfo.outputPath('mentor-mobile.png'), fullPage: true });
});

// --- Review follow-up for #11: stalled approvals, concurrent approvals, notice wording ---

// clock.install() keeps time running, so a poll would fire within an expect timeout and hide a bug.
// Pausing a little ahead of now (no timer is due yet) stops polling for the rest of the test.
async function stopPolling(page) {
  await page.clock.pauseAt(Date.now() + 1_000);
}

function reviewId(request) {
  return Number(new URL(request.url()).pathname.match(/questions\/(\d+)\/review/)[1]);
}

test('a stalled approval does not freeze the queue', async ({ page }) => {
  await page.clock.install();
  const hang = gate();
  let pending = [question(50)];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      await hang.promise; // the server takes the request but does not answer yet
      const item = pending.find(existing => existing.id === 50);
      pending = pending.filter(existing => existing.id !== 50);
      await reply(route, approved(item, body));
    } else await reply(route, pending);
  });
  await openMentor(page);
  const stalled = card(page, 'Project question 50');
  await stalled.getByLabel('Mentor verified answer').fill('Answer still in flight');
  await stalled.getByRole('button', { name: 'Approve answer' }).click();
  await expect(stalled.getByRole('button', { name: /Approving/ })).toBeDisabled();

  pending = [question(51), ...pending];
  await page.clock.fastForward(5_100);
  await expect(card(page, 'Project question 51')).toBeVisible();

  pending = [question(52), ...pending];
  await page.getByRole('button', { name: 'Refresh queue' }).click();
  await expect(card(page, 'Project question 52')).toBeVisible();
  // The stalled card keeps its state while the rest of the queue updates.
  await expect(stalled.getByRole('button', { name: /Approving/ })).toBeDisabled();
  await expect(stalled.getByLabel('Mentor verified answer')).toHaveValue('Answer still in flight');

  hang.release();
  await expect(stalled).toHaveCount(0);
  await expect(page.getByText('Question #50 approved. Newcomers now see your reviewed answer.')).toBeVisible();
});

test('an older list that arrives after an approval does not bring the question back', async ({ page }) => {
  await page.clock.install();
  let pending = [question(53)];
  let holdNextRead = false;
  const held = gate();
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      const item = pending[0];
      pending = [];
      await reply(route, approved(item, route.request().postDataJSON()));
      return;
    }
    if (holdNextRead) {
      holdNextRead = false;
      // Snapshot taken before the approval, plus a new question so we can see it was applied.
      const stale = [question(54), ...pending];
      await held.promise;
      await reply(route, stale);
      return;
    }
    await reply(route, pending);
  });
  await openMentor(page);
  const review = card(page, 'Project question 53');
  await expect(review).toBeVisible();
  await stopPolling(page);

  holdNextRead = true;
  await page.getByRole('button', { name: 'Refresh queue' }).click();
  await review.getByRole('button', { name: 'Approve answer' }).click();
  await expect(review).toHaveCount(0);

  held.release();
  await expect(card(page, 'Project question 54')).toBeVisible();
  await expect(review).toHaveCount(0);
});

test('a 409 on one card is explained at once while another approval is still pending', async ({ page }) => {
  await page.clock.install();
  const slow = gate();
  let pending = [question(55), question(56)];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      if (reviewId(route.request()) === 55) {
        const body = route.request().postDataJSON();
        await slow.promise;
        const item = pending.find(existing => existing.id === 55);
        pending = pending.filter(existing => existing.id !== 55);
        await reply(route, approved(item, body));
      } else {
        pending = pending.filter(existing => existing.id !== 56);
        await reply(route, { detail: 'Already reviewed' }, 409);
      }
    } else await reply(route, pending);
  });
  await openMentor(page);
  const first = card(page, 'Project question 55');
  const second = card(page, 'Project question 56');
  await expect(second).toBeVisible();
  await stopPolling(page); // no poll can rescue the notice in this test
  await first.getByRole('button', { name: 'Approve answer' }).click();
  await expect(first.getByRole('button', { name: /Approving/ })).toBeDisabled();
  await second.getByRole('button', { name: 'Approve answer' }).click();

  await expect(second).toHaveCount(0);
  await expect(page.getByText(/Question #56 is no longer pending/)).toBeVisible();
  await expect(first.getByRole('button', { name: /Approving/ })).toBeDisabled();
  slow.release();
  await expect(first).toHaveCount(0);
});

test('a re-read asked for while another read is running is not dropped', async ({ page }) => {
  await page.clock.install();
  let pending = [question(57)];
  let holdNextRead = false;
  const held = gate();
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      pending = [];
      await reply(route, { detail: 'Already reviewed' }, 409);
      return;
    }
    if (holdNextRead) {
      holdNextRead = false;
      const stale = [...pending]; // taken before the 409, still lists question 57
      await held.promise;
      await reply(route, stale);
      return;
    }
    await reply(route, pending);
  });
  await openMentor(page);
  const review = card(page, 'Project question 57');
  await expect(review).toBeVisible();
  await stopPolling(page);

  holdNextRead = true;
  await page.getByRole('button', { name: 'Refresh queue' }).click();
  await review.getByRole('button', { name: 'Approve answer' }).click();
  await expect(review.getByRole('alert')).toContainText('Approval was not confirmed (Already reviewed)');

  held.release(); // the stale list still has 57; the queued re-read must follow it
  await expect(review).toHaveCount(0);
  await expect(page.getByText(/Question #57 is no longer pending/)).toBeVisible();
});

test('a lost reply that was actually saved gets a neutral notice', async ({ page }) => {
  let pending = [question(58)];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      pending = []; // saved on the server, but the reply fails
      await reply(route, { detail: 'Gateway timeout' }, 504);
    } else await reply(route, pending);
  });
  await openMentor(page);
  const review = card(page, 'Project question 58');
  await review.getByRole('button', { name: 'Approve answer' }).click();
  await expect(review).toHaveCount(0);
  await expect(page.getByText(
    'Question #58 is no longer pending. It may have been approved by you (if a reply was lost) or by another mentor. Check "All shared questions" in the Newcomer tab.'
  )).toBeVisible();
  await expect(page.getByText(/reviewed elsewhere/)).toHaveCount(0);
});

test('a failed approval suggests trying again without promising that a retry is safe', async ({ page }) => {
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') await reply(route, { detail: 'Question not found' }, 404);
    else await reply(route, [question(59)]);
  });
  await openMentor(page);
  const review = card(page, 'Project question 59');
  await review.getByRole('button', { name: 'Approve answer' }).click();
  const alert = review.getByRole('alert');
  await expect(alert).toContainText('Approval was not confirmed (Question not found). Your answer is still here. Try again; if it keeps failing, refresh the queue.');
  await expect(alert).not.toContainText('Retrying is safe');
});

// --- PR2: lookup and reuse of mentor-approved answers ---

function matchesIn(review) {
  return review.getByRole('region', { name: /Previously approved answers/ });
}

test('shows approved answers to similar questions and reuses one as the starting point', async ({ page }) => {
  const knowledge = [
    knowledgeItem(20, 'How do I start the backend server?', 'Run uvicorn from the backend folder on port 8000.'),
    knowledgeItem(21, 'Where are the design slides?', 'In the shared drive.'),
  ];
  const bodies = [];
  let pending = [question(30, { question: 'How can I start the backend locally?' })];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      bodies.push(route.request().postDataJSON());
      const item = pending[0];
      pending = [];
      await reply(route, approved(item, bodies[0]));
    } else await reply(route, pending);
  }, route => reply(route, knowledge));
  await openMentor(page);
  const review = card(page, 'How can I start the backend locally?');
  const matches = matchesIn(review);
  await expect(matches).toContainText('keyword match, not AI');
  await expect(matches).toContainText('How do I start the backend server?');
  await expect(matches).toContainText('Approved by Senior mentor');
  await expect(matches).not.toContainText('Where are the design slides?');

  await matches.getByText('Show approved answer').click();
  await expect(matches.getByText('Run uvicorn from the backend folder on port 8000.')).toBeVisible();
  await matches.getByRole('button', { name: 'Use as starting point' }).click();
  const answer = review.getByLabel('Mentor verified answer');
  await expect(answer).toHaveValue('Run uvicorn from the backend folder on port 8000.');
  await expect(answer).toBeFocused();
  await expect(review).toHaveCount(1); // reusing never approves by itself
  expect(bodies).toEqual([]);

  await answer.fill('Run uvicorn from the backend folder on port 8000, then npm run dev.');
  await review.getByRole('button', { name: 'Approve answer' }).click();
  await expect(review).toHaveCount(0);
  expect(bodies).toEqual([{ answer: 'Run uvicorn from the backend folder on port 8000, then npm run dev.', reviewer: 'Mentor' }]);
});

test('asks before replacing an edited answer with an approved one', async ({ page }) => {
  const knowledge = [knowledgeItem(22, 'How do I run the tests?', 'Use npm test.')];
  await mockApi(page, route => reply(route, [question(31, { question: 'How should I run the tests?' })]),
    route => reply(route, knowledge));
  await openMentor(page);
  const review = card(page, 'How should I run the tests?');
  const answer = review.getByLabel('Mentor verified answer');
  const use = matchesIn(review).getByRole('button', { name: 'Use as starting point' });
  await answer.fill('My own words');

  const dialogs = [];
  page.once('dialog', dialog => { dialogs.push(dialog.message()); dialog.dismiss(); });
  await use.click();
  await expect.poll(() => dialogs.length).toBe(1);
  expect(dialogs[0]).toContain('Replace your edited answer');
  await expect(answer).toHaveValue('My own words');

  page.once('dialog', dialog => dialog.accept());
  await use.click();
  await expect(answer).toHaveValue('Use npm test.');
});

test('matches Chinese questions and ignores unrelated ones', async ({ page }) => {
  const knowledge = [
    knowledgeItem(23, '後端伺服器要怎麼啟動？', '在 backend 資料夾執行 uvicorn。'),
    knowledgeItem(24, '設計投影片放在哪裡？', '在共用雲端硬碟。'),
  ];
  await mockApi(page, route => reply(route, [question(32, { question: '請問怎麼啟動後端？' })]),
    route => reply(route, knowledge));
  await openMentor(page);
  const matches = matchesIn(card(page, '請問怎麼啟動後端？'));
  await expect(matches).toContainText('後端伺服器要怎麼啟動？');
  await expect(matches).not.toContainText('設計投影片放在哪裡？');
});

test('re-reads approved answers after an approval so the next similar question can reuse it', async ({ page }) => {
  let knowledge = [];
  let knowledgeReads = 0;
  let pending = [
    question(40, { question: 'How do I set up the database?' }),
    question(41, { question: 'How should I set up the database locally?' }),
  ];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      const item = pending.find(existing => existing.id === 40);
      pending = pending.filter(existing => existing.id !== 40);
      knowledge = [approved(item, body)];
      await reply(route, approved(item, body));
    } else await reply(route, pending);
  }, async route => {
    knowledgeReads += 1;
    await reply(route, knowledge);
  });
  await openMentor(page);
  const later = card(page, 'How should I set up the database locally?');
  await expect(later).toBeVisible();
  // Dev StrictMode mounts twice, so the initial read can happen twice. Both initial reads
  // have been handled once the loaded count is shown; only then record the count.
  await expect(page.getByText(/0 mentor-approved answers available/)).toBeVisible();
  await expect(matchesIn(later)).toHaveCount(0);
  const readsBeforeApproval = knowledgeReads;

  const first = card(page, 'How do I set up the database?');
  await first.getByLabel('Mentor verified answer').fill('Run the migration script once.');
  await first.getByRole('button', { name: 'Approve answer' }).click();
  await expect(first).toHaveCount(0);
  await expect(matchesIn(later)).toContainText('How do I set up the database?');
  expect(knowledgeReads).toBeGreaterThan(readsBeforeApproval);
});

test('a failed knowledge read shows an error but reviewing still works', async ({ page }) => {
  let fail = true;
  let pending = [question(42)];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      const item = pending[0];
      pending = [];
      await reply(route, approved(item, route.request().postDataJSON()));
    } else await reply(route, pending);
  }, async route => {
    if (fail) await reply(route, { detail: 'Temporarily unavailable' }, 503);
    else await reply(route, [knowledgeItem(25, 'Project question 25', 'Answer 25')]);
  });
  await openMentor(page);
  await expect(page.getByRole('alert')).toContainText('Could not load approved answers');

  fail = false;
  await page.getByRole('button', { name: 'Refresh approved answers' }).click();
  await expect(page.getByText('Could not load approved answers')).toHaveCount(0);
  await expect(page.getByText(/1 mentor-approved answer available/)).toBeVisible();

  const review = card(page, 'Project question 42');
  await review.getByRole('button', { name: 'Approve answer' }).click();
  await expect(review).toHaveCount(0);
});

test('searches approved questions and answers by keyword', async ({ page }) => {
  const knowledge = [
    knowledgeItem(26, 'How do I set up the database?', 'Run the migration script once.'),
    knowledgeItem(27, 'Where is the style guide?', 'See docs/STYLE.md in the repository.'),
  ];
  await mockApi(page, route => reply(route, []), route => reply(route, knowledge));
  await openMentor(page);
  const section = page.getByRole('region', { name: 'Approved answers', exact: true });
  const search = page.getByLabel('Search approved answers');
  await expect(section.getByText(/2 mentor-approved answers available/)).toBeVisible();
  await expect(section.getByRole('listitem')).toHaveCount(0);

  await search.fill('database');
  await expect(section.getByText('1 matching answer')).toBeVisible();
  await expect(section.getByRole('listitem')).toContainText('How do I set up the database?');

  await search.fill('migration script'); // words only in the answer
  await expect(section.getByRole('listitem')).toContainText('Run the migration script once.');

  await search.fill('kubernetes');
  await expect(section.getByText('No approved answers match “kubernetes”.')).toBeVisible();
  await expect(section.getByRole('listitem')).toHaveCount(0);

  await search.fill('');
  await expect(section.getByRole('status')).toHaveCount(0);
});

test('approved answers with literal markup fit a mobile viewport without executing HTML', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const literal = '<img src=x onerror="window.unexpectedHtml = true">';
  const knowledge = [knowledgeItem(28, `How do I deploy ${'b'.repeat(120)}?`, `${literal} ${'c'.repeat(200)}`)];
  await mockApi(page, route => reply(route, [question(43, { question: `How do I deploy ${'b'.repeat(120)} today?` })]),
    route => reply(route, knowledge));
  await openMentor(page);
  const matches = matchesIn(card(page, `How do I deploy ${'b'.repeat(120)} today?`));
  await matches.getByText('Show approved answer').click();
  await expect(matches.getByText(literal, { exact: false })).toBeVisible();
  await page.getByLabel('Search approved answers').fill('deploy');
  await expect(page.getByRole('region', { name: 'Approved answers', exact: true }).getByRole('listitem')).toHaveCount(1);
  expect(await page.evaluate(() => window.unexpectedHtml)).toBeUndefined();
  const width = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: window.innerWidth }));
  expect(width.content).toBeLessThanOrEqual(width.viewport);
});

test('an approval with no reply times out, keeps the answer, never resends, and re-reads the queue', async ({ page }) => {
  await page.clock.install();
  const hang = gate();
  let posts = 0;
  let pending = [question(44)];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      posts += 1;
      await hang.promise; // the server never answers this request
      await route.abort().catch(() => {});
    } else await reply(route, pending);
  });
  await openMentor(page);
  const review = card(page, 'Project question 44');
  const answer = review.getByLabel('Mentor verified answer');
  await answer.fill('Answer sent into the void');
  await review.getByRole('button', { name: 'Approve answer' }).click();
  await expect(review.getByRole('button', { name: /Approving/ })).toBeDisabled();

  await page.clock.fastForward(15_100);
  await expect(review.getByRole('alert')).toContainText('no reply after 15 seconds; it may still have been saved');
  await expect(answer).toHaveValue('Answer sent into the void');
  await expect(review.getByRole('button', { name: 'Approve answer' })).toBeEnabled();
  expect(posts).toBe(1);

  // The POST had in fact been saved: the re-read queue no longer has it, so the mentor is told.
  pending = [];
  await page.getByRole('button', { name: 'Refresh queue' }).click();
  await expect(review).toHaveCount(0);
  await expect(page.getByText(/Question #44 is no longer pending\. It may have been approved by you/)).toBeVisible();
  expect(posts).toBe(1);
  hang.release();
});

// --- Review follow-up for #14 ---

test('search falls back to a text match when the query has no keywords', async ({ page }) => {
  const knowledge = [
    knowledgeItem(70, '知識庫在哪裡？', '在共用雲端硬碟的 docs 資料夾。'),
    knowledgeItem(71, 'How do I start the backend?', 'Run uvicorn from the backend folder.'),
  ];
  await mockApi(page, route => reply(route, []), route => reply(route, knowledge));
  await openMentor(page);
  const section = page.getByRole('region', { name: 'Approved answers', exact: true });
  const search = page.getByLabel('Search approved answers');

  await search.fill('庫'); // one Chinese character: no two-character keyword
  await expect(section.getByText('1 matching answer (exact text match)')).toBeVisible();
  await expect(section.getByRole('listitem')).toContainText('知識庫在哪裡？');

  await search.fill('how'); // only a common word
  await expect(section.getByText('1 matching answer (exact text match)')).toBeVisible();
  await expect(section.getByRole('listitem')).toContainText('How do I start the backend?');

  await search.fill('backend'); // normal keyword search is unchanged
  await expect(section.getByText('1 matching answer', { exact: true })).toBeVisible();

  await search.fill('庫存'); // keywords that match nothing still say so
  await expect(section.getByText('No approved answers match “庫存”.')).toBeVisible();
});

test('matches accented letters, Japanese kana and Korean words', async ({ page }) => {
  // Checked on review-card suggestions, which have no text-match fallback.
  const knowledge = [
    knowledgeItem(72, 'Where is the café?', 'On the first floor.'),
    knowledgeItem(73, 'カフェの場所はどこですか？', '一階です。'),
    knowledgeItem(74, '데이터베이스 설정 방법', '마이그레이션을 실행하세요.'),
  ];
  await mockApi(page, route => reply(route, [
    question(75, { question: 'Is there a cafe nearby?' }),
    question(81, { question: 'カフェはどこ？' }),
    question(82, { question: '데이터베이스 설정 질문' }),
  ]), route => reply(route, knowledge));
  await openMentor(page);
  // Each pair shares only the accented word / the kana text, so these also check accent folding and kana pairs.
  await expect(matchesIn(card(page, 'Is there a cafe nearby?'))).toContainText('Where is the café?');
  await expect(matchesIn(card(page, 'カフェはどこ？'))).toContainText('カフェの場所はどこですか？');
  await expect(matchesIn(card(page, '데이터베이스 설정 질문'))).toContainText('데이터베이스 설정 방법');
});

test('reusing does not ask when the box is empty or holds another unchanged suggestion', async ({ page }) => {
  const knowledge = [
    knowledgeItem(76, 'How do I run the tests?', 'Use npm test.'),
    knowledgeItem(77, 'How do I run the unit tests?', 'Use npm run test:unit.'),
  ];
  await mockApi(page, route => reply(route, [question(78, { question: 'How should I run the tests locally?' })]),
    route => reply(route, knowledge));
  await openMentor(page);
  const review = card(page, 'How should I run the tests locally?');
  const answer = review.getByLabel('Mentor verified answer');
  const uses = matchesIn(review).getByRole('button', { name: 'Use as starting point' });
  await expect(uses).toHaveCount(2);
  const dialogs = [];
  page.on('dialog', dialog => { dialogs.push(dialog.message()); dialog.dismiss(); });

  // Suggestions are ordered by similarity: "How do I run the tests?" first.
  await answer.fill('');
  await uses.nth(0).click(); // empty box: no question asked
  await expect(answer).toHaveValue('Use npm test.');
  await uses.nth(1).click(); // box holds the other suggestion, unchanged: no question asked
  await expect(answer).toHaveValue('Use npm run test:unit.');
  expect(dialogs).toEqual([]);

  await answer.fill('Use npm run test:unit, then npm test.');
  await uses.nth(0).click(); // the mentor's own text: ask, and keep it when dismissed
  await expect.poll(() => dialogs.length).toBe(1);
  await expect(answer).toHaveValue('Use npm run test:unit, then npm test.');
});

test('re-reads approved answers when an approval with a lost reply turns out to be saved', async ({ page }) => {
  let knowledge = [];
  let pending = [
    question(79, { question: 'How do I set up the cache?' }),
    question(80, { question: 'How should I set up the cache locally?' }),
  ];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      const item = pending.find(existing => existing.id === 79);
      pending = pending.filter(existing => existing.id !== 79);
      knowledge = [approved(item, route.request().postDataJSON())];
      await reply(route, { detail: 'Gateway timeout' }, 504); // saved, but the reply is lost
    } else await reply(route, pending);
  }, route => reply(route, knowledge));
  await openMentor(page);
  const later = card(page, 'How should I set up the cache locally?');
  await expect(page.getByText(/0 mentor-approved answers available/)).toBeVisible();
  await expect(matchesIn(later)).toHaveCount(0);

  const first = card(page, 'How do I set up the cache?');
  await first.getByLabel('Mentor verified answer').fill('Start Redis first.');
  await first.getByRole('button', { name: 'Approve answer' }).click();
  await expect(page.getByText(/Question #79 is no longer pending/)).toBeVisible();
  // Without pressing Refresh approved answers, the saved answer is offered for the similar question.
  await expect(matchesIn(later)).toContainText('How do I set up the cache?');
});

// --- PR3: ai_status handling, regenerated drafts (#44), status check before "reviewed elsewhere" ---

const FAILED_NOTICE = '[AI DRAFT UNAVAILABLE] An AI draft could not be generated for this question. It is still waiting for mentor review.';

function failedQuestion(id, overrides = {}) {
  return question(id, { ai_status: 'failed', ai_error: 'llm_not_configured', ai_answer: FAILED_NOTICE, citations: [], ...overrides });
}

test('a failed AI draft is labelled as unavailable and the answer box starts empty', async ({ page }) => {
  const bodies = [];
  let pending = [failedQuestion(101), question(102, { ai_status: 'ok', ai_answer: 'Working AI draft [1]' })];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      bodies.push(body);
      const item = pending.find(existing => existing.id === reviewId(route.request()));
      pending = pending.filter(existing => existing !== item);
      await reply(route, approved(item, body));
    } else await reply(route, pending);
  });
  await openMentor(page);

  const failed = card(page, 'Project question 101');
  await expect(failed.getByRole('heading', { name: 'AI draft unavailable' })).toBeVisible();
  await expect(failed.getByRole('heading', { name: 'AI draft · not reviewed' })).toHaveCount(0);
  await expect(failed).not.toContainText('[AI DRAFT UNAVAILABLE]');
  await expect(failed.getByText(/Starts empty because there is no AI draft/)).toBeVisible();
  const answer = failed.getByLabel('Mentor verified answer');
  const approve = failed.getByRole('button', { name: 'Approve answer' });
  const clear = failed.getByRole('button', { name: 'Clear answer' });
  await expect(answer).toHaveValue('');
  await expect(approve).toBeDisabled();
  await expect(clear).toBeDisabled();
  await expect(failed.getByText(/unchanged from AI draft/)).toHaveCount(0);

  await answer.fill('Half an idea');
  await expect(failed.getByText(/· edited/)).toBeVisible();
  await clear.click();
  await expect(answer).toHaveValue('');
  await expect(approve).toBeDisabled();

  await answer.fill('Run PYTHONPATH=backend python -m pytest -q backend/tests from the repo root.');
  await approve.click();
  await expect(failed).toHaveCount(0);
  expect(bodies).toEqual([{ answer: 'Run PYTHONPATH=backend python -m pytest -q backend/tests from the repo root.', reviewer: 'Mentor' }]);

  // A working draft is unchanged: shown, pre-filled and resettable as before.
  const ok = card(page, 'Project question 102');
  await expect(ok.getByRole('heading', { name: 'AI draft · not reviewed' })).toBeVisible();
  await expect(ok.getByLabel('Mentor verified answer')).toHaveValue('Working AI draft [1]');
  await expect(ok.getByRole('button', { name: 'Reset to AI draft' })).toBeDisabled();
});

test('a regenerated draft replaces an untouched box but never an answer being written', async ({ page }) => {
  await page.clock.install();
  let pending = [failedQuestion(103), failedQuestion(104)];
  await mockApi(page, route => reply(route, pending));
  await openMentor(page);
  const untouched = card(page, 'Project question 103');
  const edited = card(page, 'Project question 104');
  await expect(untouched.getByLabel('Mentor verified answer')).toHaveValue('');
  await edited.getByLabel('Mentor verified answer').fill('My own answer');

  // A newcomer pressed retry and both drafts were regenerated (POST /api/questions/{id}/regenerate, #44).
  pending = [
    question(103, { ai_status: 'ok', ai_answer: 'Regenerated draft for 103' }),
    question(104, { ai_status: 'ok', ai_answer: 'Regenerated draft for 104' }),
  ];
  await page.clock.fastForward(5_100);
  await expect(untouched.getByRole('heading', { name: 'AI draft · not reviewed' })).toBeVisible();
  await expect(untouched.getByLabel('Mentor verified answer')).toHaveValue('Regenerated draft for 103');
  await expect(untouched.getByText(/unchanged from AI draft/)).toBeVisible();
  await expect(edited.getByText('Regenerated draft for 104')).toBeVisible();
  await expect(edited.getByLabel('Mentor verified answer')).toHaveValue('My own answer');
  await edited.getByRole('button', { name: 'Reset to AI draft' }).click();
  await expect(edited.getByLabel('Mentor verified answer')).toHaveValue('Regenerated draft for 104');
});

test('an untouched failed question that leaves the queue does not interrupt the mentor', async ({ page }) => {
  let pending = [failedQuestion(105)];
  const lookups = [];
  await mockApi(page, route => reply(route, pending), undefined, (route, id) => {
    lookups.push(id);
    return approvedElsewhere(route, id);
  });
  await openMentor(page);
  await expect(card(page, 'Project question 105')).toBeVisible();
  pending = [];
  await page.getByRole('button', { name: 'Refresh queue' }).click();
  await expect(page.getByText('No pending questions')).toBeVisible();
  await expect(page.getByText(/Question #105/)).toHaveCount(0);
  expect(lookups).toEqual([]);
});

test('an edited question missing from the list stays until the server confirms it was approved', async ({ page }) => {
  await page.clock.install();
  let pending = [question(106), question(107)];
  let status = 'pending';
  const lookups = [];
  await mockApi(page, route => reply(route, pending), undefined, (route, id) => {
    lookups.push(id);
    return status === 'approved' ? approvedElsewhere(route, id) : reply(route, question(id));
  });
  await openMentor(page);
  const review = card(page, 'Project question 106');
  const answer = review.getByLabel('Mentor verified answer');
  await answer.fill('Answer I am still writing');
  await stopPolling(page);

  // The list omits 106, but the server still has it as pending: keep the card and the answer.
  pending = [question(107)];
  await page.getByRole('button', { name: 'Refresh queue' }).click();
  await expect.poll(() => lookups).toEqual([106]);
  await expect(answer).toHaveValue('Answer I am still writing');
  await expect(page.getByText(/Question #106 was already reviewed elsewhere/)).toHaveCount(0);

  // Checked again on the next refresh; now it really was approved by someone else.
  status = 'approved';
  await page.getByRole('button', { name: 'Refresh queue' }).click();
  await expect(review).toHaveCount(0);
  await expect(page.getByText(/Question #106 was already reviewed elsewhere/)).toBeVisible();
  expect(lookups).toEqual([106, 106]);
  await expect(card(page, 'Project question 107')).toBeVisible();
});

test('a held question can still be approved, and a failed status check keeps the card', async ({ page }) => {
  await page.clock.install();
  let pending = [question(108)];
  const bodies = [];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      bodies.push(body);
      await reply(route, approved(question(108), body));
    } else await reply(route, pending);
  }, undefined, route => reply(route, { detail: 'Temporarily unavailable' }, 503));
  await openMentor(page);
  const review = card(page, 'Project question 108');
  await review.getByLabel('Mentor verified answer').fill('Answer that must not be lost');
  await stopPolling(page);

  pending = [];
  await page.getByRole('button', { name: 'Refresh queue' }).click();
  await expect(page.getByRole('button', { name: 'Refresh queue' })).toBeEnabled();
  await expect(review.getByLabel('Mentor verified answer')).toHaveValue('Answer that must not be lost');
  await expect(page.getByText(/Question #108 was already reviewed elsewhere/)).toHaveCount(0);

  await review.getByRole('button', { name: 'Approve answer' }).click();
  await expect(review).toHaveCount(0);
  await expect(page.getByText('Question #108 approved. Newcomers now see your reviewed answer.')).toBeVisible();
  expect(bodies).toEqual([{ answer: 'Answer that must not be lost', reviewer: 'Mentor' }]);
});

// --- #50: sentences to handle before approving, and the sources a draft cites ---

const UNVERIFIED = '(Unverified: this draft cites no project documents.)';
const ASK_SENTENCE = 'Please confirm with a mentor before running it on the shared server.';

test('flags draft sentences to handle in the answer box until the mentor removes them', async ({ page }) => {
  await mockApi(page, route => reply(route, [question(110, {
    ai_status: 'ok', citations: [], ai_answer: `Use make dev to start the servers. ${ASK_SENTENCE}\n\n${UNVERIFIED}`,
  })]));
  await openMentor(page);
  const review = card(page, 'Project question 110');
  const answer = review.getByLabel('Mentor verified answer');
  const hints = review.getByRole('note');
  await expect(hints).toContainText('Before approving, handle these sentences from the AI draft:');
  await expect(hints.getByRole('listitem')).toHaveCount(2);
  await expect(hints.getByRole('listitem').nth(0)).toContainText(ASK_SENTENCE);
  await expect(hints.getByRole('listitem').nth(0)).toContainText('You are the mentor reviewing this answer.');
  await expect(hints.getByRole('listitem').nth(1)).toContainText(UNVERIFIED);
  await expect(hints.getByRole('listitem').nth(1)).toContainText('The AI draft cites no project documents.');
  await expect(answer).toHaveAttribute('aria-describedby', /mentor-answer-hints-110/);

  // Checked against the box, not the original draft: handling a sentence removes its hint.
  await answer.fill(`Use make dev to start the servers.\n\n${UNVERIFIED}`);
  await expect(hints.getByRole('listitem')).toHaveCount(1);
  await expect(hints).toContainText('handle this sentence');
  await answer.fill('Use make dev to start the servers; it is listed in SETUP.md.');
  await expect(hints).toHaveCount(0);
  await expect(answer).not.toHaveAttribute('aria-describedby', /hints/);

  // Other ways of sending the reader to a mentor, and a mention of the Mentor tab that is fine.
  await answer.fill('Open the Mentor tab and check the queue. Ask your mentor for repository access. Check this with the mentor on duty.');
  await expect(hints.getByRole('listitem')).toHaveCount(2);
  await expect(hints).toContainText('Ask your mentor for repository access.');
  await expect(hints).toContainText('Check this with the mentor on duty.');
  await expect(hints).not.toContainText('Open the Mentor tab');
});

test('a sentence to handle is a hint only and never blocks approving', async ({ page }) => {
  const bodies = [];
  let pending = [question(111, { ai_status: 'ok', citations: [], ai_answer: `Run make dev. ${ASK_SENTENCE}` })];
  await mockApi(page, async route => {
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      bodies.push(body);
      const item = pending[0];
      pending = [];
      await reply(route, approved(item, body));
    } else await reply(route, pending);
  });
  await openMentor(page);
  const review = card(page, 'Project question 111');
  await expect(review.getByRole('note')).toBeVisible();
  await review.getByRole('button', { name: 'Approve answer' }).click();
  await expect(review).toHaveCount(0);
  expect(bodies).toEqual([{ answer: `Run make dev. ${ASK_SENTENCE}`, reviewer: 'Mentor' }]);
});

test('shows the sources a working AI draft cites, keeping their [n] numbers', async ({ page }) => {
  await mockApi(page, route => reply(route, [question(112, {
    ai_status: 'ok',
    ai_answer: 'Run make dev [1]. The current steward is listed in the decision log [4].',
    citations: [
      { source: 'SETUP.md', locator: 'L3', snippet: 'make dev starts both servers' },
      { source: '   ', snippet: 'no source' },
      null,
      { source: 'DECISION.md', locator: 7, snippet: '<b>not markup</b>' },
      { source: 42 },
    ],
  })]));
  await openMentor(page);
  const review = card(page, 'Project question 112');
  await expect(review.getByRole('heading', { name: 'Sources the AI draft cites' })).toBeVisible();
  await expect(review.getByText(/Check these are still current/)).toBeVisible();
  const sources = review.getByRole('listitem');
  await expect(sources).toHaveCount(2);
  await expect(sources.nth(0)).toHaveAttribute('value', '1');
  await expect(sources.nth(0)).toContainText('SETUP.md · L3');
  await expect(sources.nth(1)).toHaveAttribute('value', '4');
  await expect(sources.nth(1)).toHaveText(/^DECISION\.md/);
  await expect(sources.nth(1)).not.toContainText('· 7');
  await expect(review.getByText('make dev starts both servers')).toBeHidden();
  await sources.nth(0).getByText('Show cited text').click();
  await expect(review.getByText('make dev starts both servers')).toBeVisible();
  await sources.nth(1).getByText('Show cited text').click();
  await expect(review.getByText('<b>not markup</b>')).toBeVisible();
  await expect(review.locator('b')).toHaveCount(0);
});

test('shows no sources for failed, placeholder or uncited drafts', async ({ page }) => {
  await mockApi(page, route => reply(route, [
    failedQuestion(113, { citations: [{ source: 'SETUP.md' }] }),
    question(114, { ai_status: 'placeholder', citations: [{ source: 'README.md' }] }),
    question(115, { ai_status: 'ok', ai_answer: 'Draft without sources', citations: [] }),
    question(116, { ai_status: 'ok', ai_answer: 'Older item without a citations field' }),
  ]));
  await openMentor(page);
  await expect(card(page, 'Project question 116')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sources the AI draft cites' })).toHaveCount(0);
  await expect(page.getByText('SETUP.md')).toHaveCount(0);
  await expect(page.getByText('README.md')).toHaveCount(0);
});
