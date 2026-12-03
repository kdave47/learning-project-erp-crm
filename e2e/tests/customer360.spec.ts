import { test, expect } from '../fixtures/base.fixture';

test.describe('Customer 360° Profile & Statement of Account', () => {
  let seededClientId: string;
  let seededClientName: string;

  test.beforeEach(async ({ apiClient }) => {
    seededClientName = `C360 QA ${Date.now()}`;
    const res = await apiClient.createClient({
      name: seededClientName,
      address: '100 Ledger Lane',
      phone: '+1 555 0123',
      email: `c360.${Date.now()}@example.com`,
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

  test('TC-C360-01: navigates from customer link to 360 profile and verifies KPIs', async ({
    page,
    customerPage,
    customer360Page,
  }) => {
    await customerPage.goto();
    await expect(customerPage.getCustomerLink(seededClientName)).toBeVisible();

    const profileResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/client/read/${seededClientId}`) &&
        res.request().method() === 'GET'
    );

    await customerPage.openCustomerProfile(seededClientName);
    const profileResponse = await profileResponsePromise;
    expect(profileResponse.status()).toBe(200);
    const profileBody = await profileResponse.json();
    expect(profileBody.success).toBe(true);
    expect(profileBody.result.financialSummary).toBeDefined();

    await expect(page).toHaveURL(new RegExp(`/customer/read/${seededClientId}$`));
    await expect(customer360Page.customerHeading).toContainText(seededClientName);
    await expect(customer360Page.totalInvoicedLabel).toBeVisible();
    await expect(customer360Page.totalPaidLabel).toBeVisible();
    await expect(customer360Page.outstandingBalanceLabel).toBeVisible();
    await expect(customer360Page.overdueInvoicesLabel).toBeVisible();
    await expect(customer360Page.customerDetailsTitle).toBeVisible();
  });

  test('TC-C360-02: switches between Invoices, Payments, and Statement Of Account tabs', async ({
    page,
    customer360Page,
  }) => {
    await customer360Page.goto(seededClientId);
    await expect(customer360Page.customerHeading).toContainText(seededClientName);

    await customer360Page.openPaymentsTab();
    await expect(customer360Page.paymentsTab).toHaveAttribute('aria-selected', 'true');

    await customer360Page.openStatementTab();
    await expect(customer360Page.statementTab).toHaveAttribute('aria-selected', 'true');
    await expect(customer360Page.printStatementButton).toBeVisible();
    await expect(customer360Page.totalChargesLabel).toBeVisible();
    await expect(customer360Page.totalPaymentsLabel).toBeVisible();
    await expect(customer360Page.netBalanceLabel).toBeVisible();

    await customer360Page.goBackToCustomers();
    await expect(page).toHaveURL(/\/customer$/);
  });
});
