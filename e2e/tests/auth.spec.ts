import { test, expect } from '../fixtures/base.fixture';

test.describe('Authentication & Route Guards', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('TC-AUTH-02: unauthenticated deep link to /customer redirects to /login', async ({
    page,
    loginPage,
  }) => {
    await page.goto('/customer');

    await expect(page).toHaveURL(/\/login$/, { timeout: 15000 });
    await expect(loginPage.heading).toBeVisible({ timeout: 15000 });
  });
});
