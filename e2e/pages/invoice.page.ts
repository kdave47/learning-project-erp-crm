import { Locator, Page } from '@playwright/test';

export class InvoicePage {
  readonly listTitle: Locator;
  readonly addNewInvoiceButton: Locator;
  readonly refreshButton: Locator;
  readonly saveButton: Locator;
  readonly cancelButton: Locator;
  readonly clientSearchCombobox: Locator;
  readonly itemNameInput: Locator;
  readonly itemDescriptionInput: Locator;
  readonly addFieldButton: Locator;
  readonly noteInput: Locator;

  constructor(private readonly page: Page) {
    this.listTitle = page.getByText('Invoice List');
    this.addNewInvoiceButton = page.getByRole('button', { name: 'plus Add New Invoice' });
    this.refreshButton = page.getByRole('button', { name: 'redo Refresh' });
    this.saveButton = page.getByRole('button', { name: 'plus Save' }).first();
    this.cancelButton = page.getByRole('button', { name: 'close-circle Cancel' });
    this.clientSearchCombobox = page.getByRole('combobox').first();
    this.itemNameInput = page.getByPlaceholder('Item Name').first();
    this.itemDescriptionInput = page.getByPlaceholder('description Name').first();
    this.addFieldButton = page.getByRole('button', { name: 'plus Add Field' });
    this.noteInput = page.getByRole('textbox', { name: 'Note' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/invoice');
  }

  async gotoCreate(): Promise<void> {
    await this.page.goto('/invoice/create');
  }

  async clickAddNew(): Promise<void> {
    await this.addNewInvoiceButton.click();
  }

  async selectClientByName(clientName: string): Promise<void> {
    await this.clientSearchCombobox.click();
    await this.clientSearchCombobox.fill(clientName);
    await this.page.getByText(clientName, { exact: true }).first().click();
  }

  async fillFirstLineItem(itemName: string, description: string, quantity: string, price: string): Promise<void> {
    await this.itemNameInput.fill(itemName);
    await this.itemDescriptionInput.fill(description);
    const spinbuttons = this.page.getByRole('spinbutton');
    // Index 0 = Number, 1 = Year, 2 = Item Qty, 3 = Item Price
    await spinbuttons.nth(2).fill(quantity);
    await spinbuttons.nth(3).fill(price);
  }

  async save(): Promise<void> {
    await this.saveButton.click();
  }
}
