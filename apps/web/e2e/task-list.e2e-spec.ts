import type { Page } from '@playwright/test';

import { resources } from '@repo/i18n';

import { routes } from '../src/lib/routes';

import { expect, signUp, test } from './fixtures';

const text = resources.en.translation.tasks;
const TASKS_PATH = '/api/v1/tasks';

/** Adds a task through the composer, as a user would, and optionally sets it done. */
async function addTask(page: Page, title: string, isDone = false) {
  await page.getByPlaceholder(text.placeholder).fill(title);
  await page.getByRole('button', { name: text.add, exact: true }).click();
  await expect(page.getByText(title)).toBeVisible();
  if (!isDone) return;
  const saved = page.waitForResponse(
    (response) => response.request().method() === 'PATCH' && response.ok(),
  );
  await page.getByRole('row', { name: title }).getByRole('combobox').click();
  await page.getByRole('option', { name: text.statuses.DONE, exact: true }).click();
  await saved;
}

const listRequest = (page: Page, check: (query: URLSearchParams) => boolean) =>
  page.waitForRequest((request) => {
    const url = new URL(request.url());
    return url.pathname === TASKS_PATH && request.method() === 'GET' && check(url.searchParams);
  });

// The filter shown, the URL and the query sent to the API are one value, whichever side sets it.
test.describe('task list filters', () => {
  test.beforeEach(async ({ page }) => {
    await signUp(page);
    await page.goto(routes.tasks());
    await addTask(page, 'Open task');
    await addTask(page, 'Finished task', true);
  });

  test('a filter picked on screen reaches the URL and the API', async ({ page }) => {
    await page.goto(routes.tasks());
    const sent = listRequest(page, (query) => query.get('status') === 'DONE');
    await page.getByRole('button', { name: text.statuses.DONE, exact: true }).click();
    await sent;
    await expect(page).toHaveURL(/[?&]status=DONE/);
    await expect(page.getByText('Finished task')).toBeVisible();
    await expect(page.getByText('Open task')).toBeHidden();
  });

  test('a filter in the URL is shown on screen and sent to the API', async ({ page }) => {
    const sent = listRequest(
      page,
      (query) => query.get('status') === 'DONE' && query.get('q') === 'Finished',
    );
    await page.goto(`${routes.tasks()}?status=DONE&q=Finished`);
    await sent;
    await expect(
      page.getByRole('button', { name: text.statuses.DONE, exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('searchbox', { name: text.search })).toHaveValue('Finished');
    await expect(page.getByText('Finished task')).toBeVisible();
  });

  test('a reload keeps the filter', async ({ page }) => {
    await page.goto(routes.tasks());
    await page.getByRole('searchbox', { name: text.search }).fill('Open');
    await expect(page).toHaveURL(/[?&]q=Open/);
    await page.reload();
    await expect(page.getByRole('searchbox', { name: text.search })).toHaveValue('Open');
    await expect(page.getByText('Open task')).toBeVisible();
    await expect(page.getByText('Finished task')).toBeHidden();
  });
});
