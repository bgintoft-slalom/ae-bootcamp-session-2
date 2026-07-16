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

    // Verify the task was actually persisted server-side (not just held in
    // optimistic client state) by reloading and confirming it still appears.
    await page.reload();
    await expect(todoApp.itemLabel(itemName)).toBeVisible();
    await expect(todoApp.dueDateLabel('Aug 21, 2026')).toBeVisible();

    await todoApp.openEdit(itemName);
    await todoApp.saveEdit(editedName);
    await expect(todoApp.itemLabel(editedName)).toBeVisible();

    // Reload again to confirm the edit was persisted, not just reflected optimistically.
    await page.reload();
    await expect(todoApp.itemLabel(editedName)).toBeVisible();
    await expect(todoApp.itemLabel(itemName)).toHaveCount(0);

    await todoApp.sortBy('Name (A-Z)');
    await expect(page.getByText('Sorted by: Name (A-Z)')).toBeVisible();

    await todoApp.deleteItem(editedName);
    await expect(todoApp.itemLabel(editedName)).toHaveCount(0);

    // Reload to confirm the delete was persisted server-side, not just removed from the DOM.
    await page.reload();
    await expect(todoApp.itemLabel(editedName)).toHaveCount(0);
  });

  test('shows a validation error and does not add a task when the name is blank', async ({ page }) => {
    const todoApp = new TodoAppPage(page);

    await todoApp.goto();
    await expect(page.getByRole('heading', { name: 'To Do App' })).toBeVisible();

    const initialItemCount = await page.locator('ul li').count();

    // Use a whitespace-only name: it satisfies the browser's native HTML5
    // "required" constraint (so the submit event still fires) while still
    // failing the app's own trimmed validation, so this exercises the app's
    // custom validation logic rather than the browser's built-in check.
    await todoApp.itemInput.fill('   ');
    await todoApp.addButton.click();

    await expect(todoApp.errorAlert).toContainText('Task name is required');
    await expect(page.locator('ul li')).toHaveCount(initialItemCount);
  });
});
