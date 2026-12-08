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
