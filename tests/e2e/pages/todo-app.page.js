class TodoAppPage {
  constructor(page) {
    this.page = page;
    this.itemInput = page.getByPlaceholder('Enter task name');
    this.addButton = page.getByRole('button', { name: 'Add Task' });
    this.sortByField = page.getByLabel('Sort By');
    this.errorAlert = page.getByRole('alert');
  }

  async goto() {
    await this.page.goto('/');
  }

  async addItem(name) {
    await this.itemInput.fill(name);
    await this.addButton.click();
  }

  async setDueDate(dateValue) {
    const [month, day, year] = dateValue.split('/');
    await this.page.getByRole('spinbutton', { name: 'Month' }).first().fill(month);
    await this.page.getByRole('spinbutton', { name: 'Day' }).first().fill(day);
    await this.page.getByRole('spinbutton', { name: 'Year' }).first().fill(year);
  }

  itemLabel(name) {
    return this.page.getByText(name, { exact: true });
  }

  dueDateLabel(dateText) {
    return this.page.getByText(`Due: ${dateText}`, { exact: true });
  }

  deleteButtonForItem(name) {
    return this.page.locator('li', { hasText: name }).getByLabel(`Delete ${name}`);
  }

  async deleteItem(name) {
    await this.deleteButtonForItem(name).click();
  }

  async openEdit(name) {
    await this.page.locator('li', { hasText: name }).getByLabel(`Edit ${name}`).click();
  }

  async saveEdit(newName) {
    const nameInput = this.page.getByRole('dialog').getByLabel('Task name');
    await nameInput.fill(newName);
    await this.page.getByRole('button', { name: 'Save Changes' }).click();
  }

  async sortBy(optionText) {
    await this.sortByField.click();
    await this.page.getByRole('option', { name: optionText }).click();
  }
}

module.exports = { TodoAppPage };
