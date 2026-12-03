import { test, expect } from '../fixtures/base.fixture';

test.describe('Payments & Navigation Modules', () => {
  test('TC-PAY-01: loads payments list and verifies backend response', async ({
    page,
    paymentPage,
  }) => {
    const listResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/payment/list') && res.request().method() === 'GET'
    );

    await paymentPage.goto();
    const listResponse = await listResponsePromise;
    expect([200, 203]).toContain(listResponse.status());
    const listBody = await listResponse.json();
    expect(listBody.success).toBe(true);

    await expect(paymentPage.listTitle).toBeVisible();
    await expect(paymentPage.table).toBeVisible();
  });

  test('TC-NAV-01: navigates to Settings and About via sidebar without errors', async ({
    page,
    navigationPage,
  }) => {
    await page.goto('/');

    const settingsResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/setting/listAll') && res.request().method() === 'GET'
    );
    await navigationPage.goToSettings();
    const settingsResponse = await settingsResponsePromise;
    expect(settingsResponse.status()).toBe(200);
    await expect(page).toHaveURL(/\/settings$/);
    await expect(navigationPage.settingsHeading).toBeVisible();

    await navigationPage.goToAbout();
    await expect(page).toHaveURL(/\/about$/);
    await expect(navigationPage.aboutTitle).toBeVisible();
  });
});
