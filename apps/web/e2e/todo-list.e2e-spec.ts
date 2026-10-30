import type { Page } from '@playwright/test';

import { resources } from '@repo/i18n';

import { routes } from '../src/lib/routes';

import { expect, signUp, test } from './fixtures';

const text = resources.en.translation.todos;
const TODOS_PATH = '/api/v1/todos';

/** Adds a todo through the composer, as a user would, and optionally ticks it done. */
async function addTodo(page: Page, title: string, isDone = false) {
  await page.getByPlaceholder(text.placeholder).fill(title);
  await page.getByRole('button', { name: text.add, exact: true }).click();
  await expect(page.getByText(title)).toBeVisible();
  if (!isDone) return;
  const saved = page.waitForResponse(
    (response) => response.request().method() === 'PATCH' && response.ok(),
  );
  await page.getByRole('checkbox', { name: text.markDone.replace('{{title}}', title) }).click();
  await saved;
}

const listRequest = (page: Page, check: (query: URLSearchParams) => boolean) =>
  page.waitForRequest((request) => {
    const url = new URL(request.url());
    return url.pathname === TODOS_PATH && request.method() === 'GET' && check(url.searchParams);
  });

// The filter shown, the URL and the query sent to the API are one value, whichever side sets it.
test.describe('todo list filters', () => {
  test.beforeEach(async ({ page }) => {
    await signUp(page);
    await addTodo(page, 'Open todo');
    await addTodo(page, 'Finished todo', true);
  });

  test('a filter picked on screen reaches the URL and the API', async ({ page }) => {
    await page.goto(routes.todos());
    const sent = listRequest(page, (query) => query.get('completed') === 'true');
    await page.getByRole('button', { name: text.filters.done, exact: true }).click();
    await sent;
    await expect(page).toHaveURL(/[?&]status=done/);
    await expect(page.getByText('Finished todo')).toBeVisible();
    await expect(page.getByText('Open todo')).toBeHidden();
  });

  test('a filter in the URL is shown on screen and sent to the API', async ({ page }) => {
    const sent = listRequest(
      page,
      (query) => query.get('completed') === 'true' && query.get('q') === 'Finished',
    );
    await page.goto(`${routes.todos()}?status=done&q=Finished`);
    await sent;
    await expect(
      page.getByRole('button', { name: text.filters.done, exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('searchbox', { name: text.search })).toHaveValue('Finished');
    await expect(page.getByText('Finished todo')).toBeVisible();
  });

  test('a reload keeps the filter', async ({ page }) => {
    await page.goto(routes.todos());
    await page.getByRole('searchbox', { name: text.search }).fill('Open');
    await expect(page).toHaveURL(/[?&]q=Open/);
    await page.reload();
    await expect(page.getByRole('searchbox', { name: text.search })).toHaveValue('Open');
    await expect(page.getByText('Open todo')).toBeVisible();
    await expect(page.getByText('Finished todo')).toBeHidden();
  });
});
