import { Locator, Page } from '@playwright/test';

export class Customer360Page {
  readonly backToCustomersButton: Locator;
  readonly customerHeading: Locator;
  readonly newInvoiceButton: Locator;
  readonly totalInvoicedLabel: Locator;
  readonly totalPaidLabel: Locator;
  readonly outstandingBalanceLabel: Locator;
  readonly overdueInvoicesLabel: Locator;
  readonly customerDetailsTitle: Locator;
  readonly invoicesTab: Locator;
  readonly paymentsTab: Locator;
  readonly statementTab: Locator;
  readonly printStatementButton: Locator;
  readonly totalChargesLabel: Locator;
  readonly totalPaymentsLabel: Locator;
  readonly netBalanceLabel: Locator;

  constructor(private readonly page: Page) {
    this.backToCustomersButton = page.getByRole('button', { name: 'arrow-left Customers' });
    this.customerHeading = page.getByRole('heading', { level: 3 });
    this.newInvoiceButton = page.getByRole('button', { name: 'plus New Invoice' });
    this.totalInvoicedLabel = page.getByText('Total Invoiced');
    this.totalPaidLabel = page.getByText('Total Paid');
    this.outstandingBalanceLabel = page.getByText('Outstanding Balance');
    this.overdueInvoicesLabel = page.getByText('Overdue Invoices');
    this.customerDetailsTitle = page.getByText('Customer Details');
    this.invoicesTab = page.getByRole('tab', { name: /Invoices/i });
    this.paymentsTab = page.getByRole('tab', { name: /Payments/i });
    this.statementTab = page.getByRole('tab', { name: /Statement Of Account/i });
    this.printStatementButton = page.getByRole('button', { name: 'printer Print Statement' });
    this.totalChargesLabel = page.getByText('Total Charges:');
    this.totalPaymentsLabel = page.getByText('Total Payments:');
    this.netBalanceLabel = page.getByText('Net Balance:');
  }

  async goto(id: string): Promise<void> {
    await this.page.goto(`/customer/read/${id}`);
  }

  async openInvoicesTab(): Promise<void> {
    await this.invoicesTab.click();
  }

  async openPaymentsTab(): Promise<void> {
    await this.paymentsTab.click();
  }

  async openStatementTab(): Promise<void> {
    await this.statementTab.click();
  }

  async goBackToCustomers(): Promise<void> {
    await this.backToCustomersButton.click();
  }
}
