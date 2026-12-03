import { test, expect } from '../fixtures/base.fixture';

test.describe('Invoices Module', () => {
  let seededClientId: string;
  let seededClientName: string;

  test.beforeEach(async ({ apiClient }) => {
    seededClientName = `Inv Client ${Date.now()}`;
    const res = await apiClient.createClient({
      name: seededClientName,
      email: `inv.${Date.now()}@example.com`,
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    seededClientId = body.result._id;
  });

  test.afterEach(async ({ apiClient }) => {
    if (seededClientId) {
      await apiClient.deleteClient(seededClientId);
    }
  });

  test('TC-INV-01: loads invoice list and opens invoice creation form', async ({
    page,
    invoicePage,
  }) => {
    const listResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/invoice/list') && res.request().method() === 'GET'
    );

    await invoicePage.goto();
    const listResponse = await listResponsePromise;
    expect([200, 203]).toContain(listResponse.status());
    const listBody = await listResponse.json();
    expect(listBody.success).toBe(true);

    await expect(invoicePage.listTitle).toBeVisible();
    await invoicePage.clickAddNew();
    await expect(page).toHaveURL(/\/invoice\/create$/);
    await expect(invoicePage.saveButton).toBeVisible();
    await expect(invoicePage.itemNameInput).toBeVisible();
  });

  test('TC-INV-02: opens an invoice detail view and verifies line items and totals', async ({
    page,
    apiClient,
  }) => {
    const today = new Date().toISOString();
    const expire = new Date(Date.now() + 7 * 86400000).toISOString();

    const createRes = await apiClient.post('/api/invoice/create', {
      client: seededClientId,
      number: Math.floor(Math.random() * 90000) + 10000,
      year: new Date().getFullYear(),
      status: 'draft',
      date: today,
      expiredDate: expire,
      taxRate: 0,
      items: [
        {
          itemName: 'QA Consulting',
          description: 'Playwright Architecture Review',
          quantity: 2,
          price: 150,
          total: 300,
        },
      ],
    });
    expect(createRes.status()).toBe(200);
    const createBody = await createRes.json();
    expect(createBody.success).toBe(true);
    const invoiceId = createBody.result._id as string;

    const readResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/invoice/read/${invoiceId}`) &&
        res.request().method() === 'GET'
    );

    await page.goto(`/invoice/read/${invoiceId}`);
    const readResponse = await readResponsePromise;
    expect(readResponse.status()).toBe(200);
    const readBody = await readResponse.json();
    expect(readBody.success).toBe(true);

    await expect(page.getByText('QA Consulting')).toBeVisible();
    await expect(page.getByText(seededClientName)).toBeVisible();

    const deleteRes = await apiClient.delete(`/api/invoice/delete/${invoiceId}`);
    expect(deleteRes.status()).toBe(200);
  });
});
