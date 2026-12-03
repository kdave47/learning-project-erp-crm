import { Locator, Page } from '@playwright/test';

export class NavigationPage {
  readonly dashboardLink: Locator;
  readonly customersLink: Locator;
  readonly invoicesLink: Locator;
  readonly paymentsLink: Locator;
  readonly settingsLink: Locator;
  readonly aboutLink: Locator;
  readonly settingsHeading: Locator;
  readonly aboutTitle: Locator;

  constructor(private readonly page: Page) {
    this.dashboardLink = page.getByRole('link', { name: 'Dashboard' });
    this.customersLink = page.getByRole('link', { name: 'Customers' });
    this.invoicesLink = page.getByRole('link', { name: 'Invoices' });
    this.paymentsLink = page.getByRole('link', { name: 'Payments' });
    this.settingsLink = page.getByRole('link', { name: 'Settings' });
    this.aboutLink = page.getByRole('link', { name: 'About' });
    this.settingsHeading = page.getByRole('heading', { name: 'Settings', exact: true });
    this.aboutTitle = page.getByText('Open Source ERP CRM For Invoices, Quotes And Payments');
  }

  async goToCustomers(): Promise<void> {
    await this.customersLink.click();
  }

  async goToInvoices(): Promise<void> {
    await this.invoicesLink.click();
  }

  async goToPayments(): Promise<void> {
    await this.paymentsLink.click();
  }

  async goToSettings(): Promise<void> {
    await this.settingsLink.click();
  }

  async goToAbout(): Promise<void> {
    await this.aboutLink.click();
  }
}
