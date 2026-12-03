import { test as setup, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { STORAGE_STATE } from '../../playwright.config';

const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || 'admin@admin.com';
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || 'admin123';

setup('authenticate as admin and persist storageState', async ({ page }) => {
  fs.mkdirSync(path.dirname(STORAGE_STATE), { recursive: true });

  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Sign In' })).toBeVisible();

  await page.getByPlaceholder('admin@admin.com').fill(ADMIN_EMAIL);
  await page.getByPlaceholder('admin123').fill(ADMIN_PASSWORD);

  const loginResponsePromise = page.waitForResponse(
    (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
  );

  await page.getByRole('button', { name: 'Log In' }).click();

  const loginResponse = await loginResponsePromise;
  expect(loginResponse.status()).toBe(200);
  const loginBody = await loginResponse.json();
  expect(loginBody.success).toBe(true);

  await expect(page.getByRole('link', { name: 'Customers' })).toBeVisible();

  await page.context().storageState({ path: STORAGE_STATE });
});
