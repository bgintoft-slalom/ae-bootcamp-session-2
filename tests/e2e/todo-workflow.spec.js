const { test, expect } = require('@playwright/test');
const { TodoAppPage } = require('./pages/todo-app.page');

test.describe('TODO workflow', () => {
  test('user can add due date, edit, sort, and delete a task', async ({ page }) => {
    const todoApp = new TodoAppPage(page);
    const itemName = `E2E Item ${Date.now()}`;
    const editedName = `${itemName} Edited`;

    await todoApp.goto();
    await expect(page.getByRole('heading', { name: 'To Do App' })).toBeVisible();

    await todoApp.setDueDate('08/21/2026');
    await todoApp.addItem(itemName);
    await expect(todoApp.itemLabel(itemName)).toBeVisible();
    await expect(todoApp.dueDateLabel('Aug 21, 2026')).toBeVisible();

    await todoApp.openEdit(itemName);
    await todoApp.saveEdit(editedName);
    await expect(todoApp.itemLabel(editedName)).toBeVisible();

    await todoApp.sortBy('Name (A-Z)');
    await expect(page.getByText('Sorted by: Name (A-Z)')).toBeVisible();

    await todoApp.deleteItem(editedName);
    await expect(todoApp.itemLabel(editedName)).toHaveCount(0);
  });
});
