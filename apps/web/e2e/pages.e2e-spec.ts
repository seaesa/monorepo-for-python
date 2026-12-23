import { routes } from '../src/lib/routes';

import { signUp, test } from './fixtures';

const SIGNED_OUT = [routes.login(), routes.register(), routes.forgotPassword()];
// Every page without a parameter. A page with one gets its own test that creates the record.
const SIGNED_IN = [routes.overview(), routes.tasks()];

test('every signed-out page loads without an error', async ({ page }) => {
  for (const path of SIGNED_OUT) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
});

test('every signed-in page loads without an error', async ({ page }) => {
  await signUp(page);
  for (const path of SIGNED_IN) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
  }
});
