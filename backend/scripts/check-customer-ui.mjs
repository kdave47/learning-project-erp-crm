/**
 * Puppeteer script: Authenticate and check the /customer page UI.
 * Run from: backend/   (so .env.local is picked up for reference, though we only use Puppeteer here)
 */
import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenshotDir = path.resolve(__dirname, '../../.screenshots');
fs.mkdirSync(screenshotDir, { recursive: true });

const BASE = 'http://localhost:3000';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // ── Step 1: Load login page ───────────────────────────────────────────────
  console.log('→ Navigating to login page...');
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle2', timeout: 15000 });
  await page.screenshot({ path: `${screenshotDir}/01-login.png` });

  // ── Step 2: Fill credentials and submit ───────────────────────────────────
  console.log('→ Filling login form...');

  // Wait for the email input
  await page.waitForSelector('input[type="text"], input[id="email"], input[placeholder*="email" i], input[name="email"]', { timeout: 8000 });

  // Try to find the email and password fields
  const inputs = await page.$$('input');
  if (inputs.length < 2) throw new Error('Could not find login form inputs');

  await inputs[0].click({ clickCount: 3 });
  await inputs[0].type('admin@admin.com');
  await inputs[1].click({ clickCount: 3 });
  await inputs[1].type('admin123');

  await page.screenshot({ path: `${screenshotDir}/02-credentials-filled.png` });

  // Click the submit button
  const submitBtn = await page.$('button[type="submit"]') || await page.$('button');
  if (!submitBtn) throw new Error('No submit button found');
  await submitBtn.click();

  // Wait for navigation after login
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 15000 }).catch(() => {});
  console.log('→ After login, URL:', page.url());
  await page.screenshot({ path: `${screenshotDir}/03-after-login.png` });

  // ── Step 3: Navigate to /customer ─────────────────────────────────────────
  console.log('→ Navigating to /customer...');
  await page.goto(`${BASE}/customer`, { waitUntil: 'networkidle2', timeout: 15000 });
  await new Promise(r => setTimeout(r, 1500)); // Let React settle
  console.log('→ /customer URL:', page.url());
  await page.screenshot({ path: `${screenshotDir}/04-customer-page.png` });

  const customerPageText = await page.evaluate(() => document.body.innerText.substring(0, 500));
  console.log('→ /customer page text (first 500 chars):\n', customerPageText);

  // ── Step 4: Check for customer table rows ─────────────────────────────────
  const tableRows = await page.$$('table tbody tr');
  console.log(`→ Table rows found: ${tableRows.length}`);

  // ── Step 5: Try clicking first customer name link ─────────────────────────
  if (tableRows.length > 0) {
    const customerLink = await page.$('table tbody tr td a');
    if (customerLink) {
      const href = await customerLink.evaluate(el => el.href);
      console.log('→ First customer link href:', href);
      await customerLink.click();
      await new Promise(r => setTimeout(r, 2000));
      console.log('→ After click URL:', page.url());
      await page.screenshot({ path: `${screenshotDir}/05-customer-360.png` });

      const profileText = await page.evaluate(() => document.body.innerText.substring(0, 500));
      console.log('→ 360 profile page text:\n', profileText);
    } else {
      console.log('→ No <a> link found in customer table rows');
    }
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n── Console errors during session ──');
  if (errors.length === 0) {
    console.log('  None');
  } else {
    errors.forEach(e => console.log(' ERR:', e));
  }

  console.log('\nScreenshots saved to:', screenshotDir);
  await browser.close();
})();
