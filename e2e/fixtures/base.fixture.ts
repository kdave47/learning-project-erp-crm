import { test as base, expect } from '@playwright/test';
import { ApiClient } from '../api/api.client';
import { LoginPage } from '../pages/login.page';
import { NavigationPage } from '../pages/navigation.page';
import { CustomerPage } from '../pages/customer.page';
import { Customer360Page } from '../pages/customer360.page';
import { InvoicePage } from '../pages/invoice.page';
import { PaymentPage } from '../pages/payment.page';

type AppFixtures = {
  apiClient: ApiClient;
  loginPage: LoginPage;
  navigationPage: NavigationPage;
  customerPage: CustomerPage;
  customer360Page: Customer360Page;
  invoicePage: InvoicePage;
  paymentPage: PaymentPage;
};

export const test = base.extend<AppFixtures>({
  apiClient: async ({ request }, use) => {
    await use(new ApiClient(request));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  navigationPage: async ({ page }, use) => {
    await use(new NavigationPage(page));
  },
  customerPage: async ({ page }, use) => {
    await use(new CustomerPage(page));
  },
  customer360Page: async ({ page }, use) => {
    await use(new Customer360Page(page));
  },
  invoicePage: async ({ page }, use) => {
    await use(new InvoicePage(page));
  },
  paymentPage: async ({ page }, use) => {
    await use(new PaymentPage(page));
  },
});

export { expect };
