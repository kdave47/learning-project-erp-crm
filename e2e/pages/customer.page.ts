import { Locator, Page } from '@playwright/test';

export interface CustomerFormData {
  name: string;
  address?: string;
  phone?: string;
  email?: string;
}

export class CustomerPage {
  readonly title: Locator;
  readonly searchInput: Locator;
  readonly refreshButton: Locator;
  readonly addNewButton: Locator;
  readonly nameColumnHeader: Locator;
  readonly drawer: Locator;
  readonly drawerCloseButton: Locator;
  readonly nameInput: Locator;
  readonly addressInput: Locator;
  readonly phoneInput: Locator;
  readonly emailInput: Locator;
  readonly submitButton: Locator;
  readonly deleteModal: Locator;
  readonly confirmOkButton: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByText('Client List');
    this.searchInput = page.getByRole('textbox', { name: 'Search' });
    this.refreshButton = page.getByRole('button', { name: 'redo Refresh' });
    this.addNewButton = page.getByRole('button', { name: 'Add New Client' });
    this.nameColumnHeader = page.getByRole('columnheader', { name: 'Name' });
    this.drawer = page.getByRole('dialog');
    this.drawerCloseButton = this.drawer.getByRole('button', { name: 'Close' });
    this.nameInput = this.drawer.getByRole('textbox').filter({ visible: true }).nth(0);
    this.addressInput = this.drawer.getByRole('textbox').filter({ visible: true }).nth(1);
    this.phoneInput = this.drawer.getByPlaceholder('+1 123 456 789').filter({ visible: true });
    this.emailInput = this.drawer.getByPlaceholder('email@example.com').filter({ visible: true });
    this.submitButton = this.drawer.getByRole('button', { name: 'Submit' }).filter({ visible: true });
    this.deleteModal = page.getByRole('dialog');
    this.confirmOkButton = page.getByRole('button', { name: 'OK' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/customer');
  }

  getCustomerLink(name: string): Locator {
    return this.page.getByRole('link', { name, exact: true });
  }

  getRowByCustomerName(name: string): Locator {
    return this.page.getByRole('row', { name: new RegExp(name, 'i') });
  }

  async openCreateDrawer(): Promise<void> {
    await this.addNewButton.click();
  }

  async fillCustomerForm(data: CustomerFormData): Promise<void> {
    await this.nameInput.fill(data.name);
    if (data.address !== undefined) {
      await this.addressInput.fill(data.address);
    }
    if (data.phone !== undefined) {
      await this.phoneInput.fill(data.phone);
    }
    if (data.email !== undefined) {
      await this.emailInput.fill(data.email);
    }
  }

  async submitForm(): Promise<void> {
    await this.submitButton.click();
  }

  async search(query: string): Promise<void> {
    await this.searchInput.fill(query);
  }

  async sortByName(): Promise<void> {
    await this.nameColumnHeader.click();
  }

  async openCustomerProfile(name: string): Promise<void> {
    await this.getCustomerLink(name).click();
  }

  async openRowActionMenu(name: string): Promise<void> {
    await this.getRowByCustomerName(name).getByRole('img', { name: 'ellipsis' }).click();
  }

  async clickRowAction(actionName: 'Show' | 'Customer 360 Profile' | 'Edit' | 'Delete'): Promise<void> {
    await this.page.getByRole('menuitem', { name: actionName }).click();
  }
}
