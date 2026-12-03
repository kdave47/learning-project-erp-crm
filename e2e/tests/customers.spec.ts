import { test, expect } from '../fixtures/base.fixture';

test.describe('Customers Module', () => {
  test('TC-CUST-01: loads customer list and filters by search query', async ({
    page,
    customerPage,
  }) => {
    const listResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/client/list') && res.request().method() === 'GET'
    );

    await customerPage.goto();
    const listResponse = await listResponsePromise;
    expect(listResponse.status()).toBe(200);
    const listBody = await listResponse.json();
    expect(listBody.success).toBe(true);

    await expect(customerPage.title).toBeVisible();

    const searchResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes('/api/client/list') &&
        res.url().includes('q=Test') &&
        res.request().method() === 'GET'
    );
    await customerPage.search('Test');
    const searchResponse = await searchResponsePromise;
    expect(searchResponse.status()).toBe(200);
  });

  test('TC-CUST-02: creates and soft-deletes a customer with backend verification', async ({
    page,
    customerPage,
    apiClient,
  }) => {
    const uniqueName = `QA Customer ${Date.now()}`;

    await customerPage.goto();
    await expect(customerPage.title).toBeVisible();

    await customerPage.openCreateDrawer();
    await expect(customerPage.drawer).toBeVisible();

    await customerPage.fillCustomerForm({
      name: uniqueName,
      address: '42 Automation Way',
      phone: '+1 555 0199',
      email: `qa.${Date.now()}@example.com`,
    });

    const createResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/client/create') && res.request().method() === 'POST'
    );
    await customerPage.submitForm();
    const createResponse = await createResponsePromise;
    expect(createResponse.status()).toBe(200);
    const createdBody = await createResponse.json();
    expect(createdBody.success).toBe(true);
    const createdId = createdBody.result._id as string;

    await customerPage.drawerCloseButton.click();
    await customerPage.refreshButton.click();
    await expect(customerPage.getCustomerLink(uniqueName)).toBeVisible();

    // Verify record via backend API
    const apiRead = await apiClient.readClient(createdId);
    expect(apiRead.status()).toBe(200);
    const apiReadBody = await apiRead.json();
    expect(apiReadBody.result.name).toBe(uniqueName);

    // Delete via UI row action menu
    await customerPage.openRowActionMenu(uniqueName);
    await customerPage.clickRowAction('Delete');
    await expect(customerPage.deleteModal).toBeVisible();

    const deleteResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes(`/api/client/delete/${createdId}`) &&
        res.request().method() === 'DELETE'
    );
    await customerPage.confirmOkButton.click();
    const deleteResponse = await deleteResponsePromise;
    expect(deleteResponse.status()).toBe(200);
    const deleteBody = await deleteResponse.json();
    expect(deleteBody.success).toBe(true);

    await expect(customerPage.getCustomerLink(uniqueName)).toBeHidden();
  });

  test('TC-CUST-03: sorts customers table by Name column and sends sortBy params', async ({
    page,
    customerPage,
  }) => {
    await customerPage.goto();
    await expect(customerPage.nameColumnHeader).toBeVisible();

    const sortResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes('/api/client/list') &&
        res.url().includes('sortBy=name') &&
        res.request().method() === 'GET'
    );
    await customerPage.sortByName();
    const sortResponse = await sortResponsePromise;
    expect(sortResponse.status()).toBe(200);
    const sortBody = await sortResponse.json();
    expect(sortBody.success).toBe(true);
  });
});
