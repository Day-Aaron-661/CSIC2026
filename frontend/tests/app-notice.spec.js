import { test, expect } from '@playwright/test';

const CORS = { 'access-control-allow-origin': 'http://localhost:5173' };

async function health(page, mode, status = 200) {
  await page.route('**/api/health', route => route.fulfill({
    status,
    headers: CORS,
    contentType: 'application/json',
    body: JSON.stringify(status === 200 ? { ok: true, mode, schema_version: 2 } : { detail: 'Backend offline' }),
  }));
}

test('placeholder mode tells both roles that AI drafts are demos, not generated answers', async ({ page }) => {
  await health(page, 'placeholder');
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Project Onboarding Assistant' })).toBeVisible();
  await expect(page.getByText('Ask project questions · Mentor-reviewed answers')).toBeVisible();
  const notice = page.getByRole('note', { name: 'AI mode and privacy notice' });
  await expect(notice).toContainText('answers are placeholders, not AI-generated drafts');
  await expect(notice).toContainText('There is no authentication');
  await expect(notice).toContainText('Do not enter confidential or personal information or documents');
  await expect(notice).not.toContainText('No authentication, retrieval or citations yet');
  await page.getByRole('button', { name: 'Mentor', exact: true }).click();
  await expect(notice).toContainText('answers are placeholders');
});

for (const [mode, provider] of [['gemini', 'Gemini'], ['claude', 'Claude']]) {
  test(`live ${mode} mode does not claim the backend is a placeholder`, async ({ page }) => {
    await health(page, mode);
    await page.goto('/');
    const notice = page.getByRole('note', { name: 'AI mode and privacy notice' });
    await expect(notice).toContainText(`AI mode: ${provider}`);
    await expect(notice).toContainText('Drafts can include retrieved project-document citations');
    await expect(notice).toContainText('Only a mentor-reviewed answer should be treated as verified');
    await expect(notice).toContainText('Do not enter confidential or personal information');
    await expect(notice).not.toContainText('placeholders');
    await page.getByRole('button', { name: 'Mentor', exact: true }).click();
    await expect(notice).toContainText(`AI mode: ${provider}`);
  });
}

test('unknown or unreachable backend does not falsely advertise a working provider', async ({ page }) => {
  await health(page, undefined, 503);
  await page.goto('/');
  const notice = page.getByRole('note', { name: 'AI mode and privacy notice' });
  await expect(notice).toContainText('AI mode could not be confirmed');
  await expect(notice).not.toContainText('AI mode: Gemini');
  await expect(notice).not.toContainText('AI mode: Claude');
  await expect(notice).toContainText('There is no authentication');
});


test('notice follows backend mode switches without refreshing the whole page', async ({ page }) => {
  let mode = 'placeholder';
  let requests = 0;
  await page.route('**/api/health', async route => {
    requests++;
    await route.fulfill({
      status: 200, headers: CORS, contentType: 'application/json',
      body: JSON.stringify({ ok: true, mode }),
    });
  });
  await page.goto('/');
  const notice = page.getByRole('note', { name: 'AI mode and privacy notice' });
  await expect(notice).toContainText('answers are placeholders');

  // Returning to the page rechecks health instead of keeping a stale mode
  // from before the backend restarted.
  mode = 'gemini';
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(notice).toContainText('AI mode: Gemini');
  mode = 'claude';
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(notice).toContainText('AI mode: Claude');
  mode = 'placeholder';
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(notice).toContainText('answers are placeholders');
  expect(requests).toBeGreaterThanOrEqual(4);
});

test('an old health response cannot overwrite a newer result', async ({ page }) => {
  let holdNext = false;
  let held = false;
  let firstFinished = false;
  let newerFinished = false;
  let releaseHeld;
  await page.route('**/api/health', async route => {
    // Let initial requests resolve normally; React StrictMode can mount the
    // effect twice in development, so "first request only" is not reliable.
    if (holdNext && !held) {
      held = true;
      await new Promise(resolve => { releaseHeld = resolve; });
      await route.fulfill({
        status: 200, headers: CORS, contentType: 'application/json',
        body: JSON.stringify({ ok: true, mode: 'placeholder' }),
      });
      firstFinished = true;
      return;
    }
    await route.fulfill({
      status: 200, headers: CORS, contentType: 'application/json',
      body: JSON.stringify({ ok: true, mode: 'claude' }),
    });
    if (held) newerFinished = true;
  });
  try {
    await page.goto('/');
    const notice = page.getByRole('note', { name: 'AI mode and privacy notice' });
    await expect(notice).toContainText('AI mode: Claude');
    holdNext = true;
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect.poll(() => held).toBe(true);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect.poll(() => newerFinished).toBe(true);
    await expect(notice).toContainText('AI mode: Claude');
    releaseHeld();
    await expect.poll(() => firstFinished).toBe(true);
    // Allow the old browser response's microtasks to run; the selected mode
    // must remain the newer Claude value, not the stale placeholder.
    await page.waitForTimeout(150);
    await expect(notice).toContainText('AI mode: Claude');
  } finally {
    releaseHeld?.();
  }
});

test('health 200 with an invalid or unrecognized mode is not trusted', async ({ page }) => {
  await page.route('**/api/health', route => route.fulfill({
    status: 200, headers: CORS, contentType: 'application/json',
    body: JSON.stringify({ ok: false, mode: 'gemini' }),
  }));
  await page.goto('/');
  const notice = page.getByRole('note', { name: 'AI mode and privacy notice' });
  await expect(notice).toContainText('AI mode could not be confirmed');

  // "constructor" is an inherited JS property, not a valid model.
  await page.unroute('**/api/health');
  await page.route('**/api/health', route => route.fulfill({
    status: 200, headers: CORS, contentType: 'application/json',
    body: JSON.stringify({ ok: true, mode: 'constructor' }),
  }));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(notice).toContainText('AI mode could not be confirmed');
  await expect(notice).not.toContainText('AI mode:');
});


test('a stalled health request times out without lying about provider access', async ({ page }) => {
  const releaseRequests = [];
  await page.route('**/api/health', async route => {
    await new Promise(resolve => { releaseRequests.push(resolve); });
    await route.fulfill({
      status: 200, headers: CORS, contentType: 'application/json',
      body: JSON.stringify({ ok: true, mode: 'gemini' }),
    });
  });
  const releaseAll = () => releaseRequests.splice(0).forEach(release => release());
  try {
    await page.goto('/');
    const notice = page.getByRole('note', { name: 'AI mode and privacy notice' });
    await expect(notice).toContainText('Checking the backend AI mode');
    await expect(notice).toContainText('AI mode could not be confirmed', { timeout: 8000 });
    // A very late successful response should not undo the timeout state.
    releaseAll();
    await page.waitForTimeout(150);
    await expect(notice).toContainText('AI mode could not be confirmed');
  } finally {
    releaseAll();
  }
});
