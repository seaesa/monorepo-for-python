import { resources } from '@repo/i18n';

import { routes } from '../src/lib/routes';

import { expect, signUp, test } from './fixtures';

const { auth, errors, tasks, validation } = resources.en.translation;

test('a form complains on submit, not on entering a field', async ({ page }) => {
  await page.goto(routes.login());
  const password = page.locator('input[name=password]');
  await password.focus();
  // A password manager filling the field sends a `keydown` without `key`.
  await password.dispatchEvent('keydown');
  await password.blur();
  await expect(page.getByText(validation.missing)).toBeHidden();
  await page.getByRole('button', { name: auth.login.submit, exact: true }).click();
  await expect(page.getByText(validation.missing)).toBeVisible();
});

test('a failed action says so and is undone on screen', async ({ page }) => {
  await signUp(page);
  await page.goto(routes.tasks());
  await page.getByPlaceholder(tasks.placeholder).fill('Stays to do');
  await page.getByRole('button', { name: tasks.add, exact: true }).click();
  const status = page.getByRole('row', { name: 'Stays to do' }).getByRole('combobox');
  await expect(status).toBeVisible();

  await page.route('**/tasks/*', (route) => route.abort());
  await status.click();
  await page.getByRole('option', { name: tasks.statuses.DONE, exact: true }).click();
  await expect(page.getByText(errors.network_error)).toBeVisible();
  await expect(status).toContainText(tasks.statuses.TODO);
});
