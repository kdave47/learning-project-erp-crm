import { Locator, Page } from '@playwright/test';

export class PaymentPage {
  readonly listTitle: Locator;
  readonly refreshButton: Locator;
  readonly table: Locator;

  constructor(private readonly page: Page) {
    this.listTitle = page.getByText('Payment List');
    this.refreshButton = page.getByRole('button', { name: 'redo Refresh' });
    this.table = page.getByRole('table');
  }

  async goto(): Promise<void> {
    await this.page.goto('/payment');
  }

  async refresh(): Promise<void> {
    await this.refreshButton.click();
  }
}
