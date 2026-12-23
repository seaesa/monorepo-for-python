import { expect, test as base, type Page } from '@playwright/test';

import { routes } from '../src/lib/routes';

const FIRST_ERROR_STATUS = 400;
// Signed out, the session probe answering 401 is the expected answer.
const SIGNED_OUT_STATUS = 401;

/** A page that fails the test on a console error, an uncaught exception or a 4xx/5xx response. */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(`exception: ${error.message}`));
      page.on('console', (message) => {
        // A failed request is judged by its status below, not by the browser's own log line.
        if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
          problems.push(`console: ${message.text()}`);
        }
      });
      page.on('response', (response) => {
        if (response.status() >= FIRST_ERROR_STATUS && response.status() !== SIGNED_OUT_STATUS) {
          problems.push(`${response.status()} ${response.request().method()} ${response.url()}`);
        }
      });
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Registers a new user through the form and waits for the signed-in home. */
export async function signUp(page: Page): Promise<void> {
  const id = crypto.randomUUID();
  await page.goto(routes.register());
  await page.locator('input[name=fullName]').fill('Browser Test');
  await page.locator('input[name=email]').fill(`browser-${id}@example.com`);
  const password = `Pw-${id}-strong`;
  await page.locator('input[name=password]').fill(password);
  await page.locator('input[name=confirmPassword]').fill(password);
  await page.locator('form button[type=submit]').click();
  await page.waitForURL((url) => url.pathname === routes.overview());
}
