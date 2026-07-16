const request = require('supertest');
const { app, db } = require('../../src/app');

afterAll(() => {
  if (db) {
    db.close();
  }
});

const createItem = async (name = 'Temp Item to Delete', dueDate = null) => {
  const response = await request(app)
    .post('/api/items')
    .send({ name, dueDate })
    .set('Accept', 'application/json');

  expect(response.status).toBe(201);
  expect(response.body).toHaveProperty('id');
  return response.body;
};

describe('Items API integration tests', () => {
  describe('GET /api/items', () => {
    it('returns all items', async () => {
      const response = await request(app).get('/api/items');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);

      const item = response.body[0];
      expect(item).toHaveProperty('id');
      expect(item).toHaveProperty('name');
      expect(item).toHaveProperty('due_date');
      expect(item).toHaveProperty('completed');
      expect(item).toHaveProperty('created_at');
      expect(item).toHaveProperty('updated_at');
    });

    it('applies dueDateAsc sort option with full ordering and null due dates last', async () => {
      await createItem('Sort No Date', null);
      await createItem('Sort B', '2026-10-20');
      await createItem('Sort A', '2026-09-01');

      const response = await request(app).get('/api/items?sort=dueDateAsc');
      expect(response.status).toBe(200);

      const sortedTestItems = response.body.filter(item =>
        ['Sort No Date', 'Sort B', 'Sort A'].includes(item.name)
      );

      expect(sortedTestItems.map(item => item.name)).toEqual([
        'Sort A',
        'Sort B',
        'Sort No Date',
      ]);
    });

    it('applies nameAsc sort option in case-insensitive alphabetical order', async () => {
      await createItem('zebra task');
      await createItem('Apple task');

      const response = await request(app).get('/api/items?sort=nameAsc');
      expect(response.status).toBe(200);

      const names = response.body.map(item => item.name);
      const appleIndex = names.indexOf('Apple task');
      const zebraIndex = names.indexOf('zebra task');
      expect(appleIndex).toBeGreaterThanOrEqual(0);
      expect(appleIndex).toBeLessThan(zebraIndex);
    });

    it('falls back to default sort for an unknown sort value', async () => {
      const response = await request(app).get('/api/items?sort=not-a-real-option');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('POST /api/items', () => {
    it('creates a new item', async () => {
      const newItem = { name: 'Test Item', dueDate: '2026-08-20' };
      const response = await request(app)
        .post('/api/items')
        .send(newItem)
        .set('Accept', 'application/json');

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe(newItem.name);
      expect(response.body.due_date).toBe(newItem.dueDate);
      expect(response.body.completed).toBe(false);
      expect(response.body).toHaveProperty('created_at');
    });

    it('returns 400 when name is missing', async () => {
      const response = await request(app)
        .post('/api/items')
        .send({})
        .set('Accept', 'application/json');

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Item name is required');
    });

    it('returns 400 when name is empty', async () => {
      const response = await request(app)
        .post('/api/items')
        .send({ name: '' })
        .set('Accept', 'application/json');

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Item name is required');
    });

    it('returns 400 when due date is invalid', async () => {
      const response = await request(app)
        .post('/api/items')
        .send({ name: 'Task with invalid date', dueDate: '08-20-2026' })
        .set('Accept', 'application/json');

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Due date must be in YYYY-MM-DD format');
    });
  });

  describe('PATCH /api/items/:id', () => {
    it('updates name and due date for an item', async () => {
      const item = await createItem('Editable Item');

      const response = await request(app)
        .patch(`/api/items/${item.id}`)
        .send({ name: 'Edited Item', dueDate: '2026-09-01' })
        .set('Accept', 'application/json');

      expect(response.status).toBe(200);
      expect(response.body.name).toBe('Edited Item');
      expect(response.body.due_date).toBe('2026-09-01');
    });

    it('updates completion state', async () => {
      const item = await createItem('Completable Item');

      const response = await request(app)
        .patch(`/api/items/${item.id}`)
        .send({ completed: true })
        .set('Accept', 'application/json');

      expect(response.status).toBe(200);
      expect(response.body.completed).toBe(true);
    });

    it('returns 400 when no fields are provided', async () => {
      const item = await createItem('No-op Item');

      const response = await request(app)
        .patch(`/api/items/${item.id}`)
        .send({})
        .set('Accept', 'application/json');

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'At least one field is required to update an item');
    });

    it('returns 400 when due date is invalid', async () => {
      const item = await createItem('Item With Bad Edit Date');

      const response = await request(app)
        .patch(`/api/items/${item.id}`)
        .send({ dueDate: '2026-02-31' })
        .set('Accept', 'application/json');

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Due date must be in YYYY-MM-DD format');
    });

    it('returns 400 when name is blank', async () => {
      const item = await createItem('Item With Blank Edit');

      const response = await request(app)
        .patch(`/api/items/${item.id}`)
        .send({ name: '   ' })
        .set('Accept', 'application/json');

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Item name is required');
    });

    it('returns 400 when completed is not a boolean', async () => {
      const item = await createItem('Item With Bad Completed Value');

      const response = await request(app)
        .patch(`/api/items/${item.id}`)
        .send({ completed: 'yes' })
        .set('Accept', 'application/json');

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Completed must be a boolean');
    });

    it('returns 400 for an invalid id', async () => {
      const response = await request(app)
        .patch('/api/items/not-a-number')
        .send({ name: 'Anything' })
        .set('Accept', 'application/json');

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Valid item ID is required');
    });

    it('returns 404 when the item does not exist', async () => {
      const response = await request(app)
        .patch('/api/items/999999')
        .send({ name: 'Anything' })
        .set('Accept', 'application/json');

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('error', 'Item not found');
    });

    it('clears the due date when an empty string is sent', async () => {
      const item = await createItem('Item With Due Date To Clear', '2026-08-01');

      const response = await request(app)
        .patch(`/api/items/${item.id}`)
        .send({ dueDate: '' })
        .set('Accept', 'application/json');

      expect(response.status).toBe(200);
      expect(response.body.due_date).toBeNull();
    });

    it('persists the update so a subsequent GET reflects the change (verifies backend state, not just the response)', async () => {
      const item = await createItem('Item To Verify Persistence');

      await request(app)
        .patch(`/api/items/${item.id}`)
        .send({ name: 'Persisted Name', completed: true })
        .set('Accept', 'application/json');

      const getResponse = await request(app).get('/api/items');
      const persistedItem = getResponse.body.find(current => current.id === item.id);

      expect(persistedItem).toBeDefined();
      expect(persistedItem.name).toBe('Persisted Name');
      expect(persistedItem.completed).toBe(true);
    });
  });

  describe('DELETE /api/items/:id', () => {
    it('deletes an existing item', async () => {
      const item = await createItem('Item To Be Deleted');

      const deleteResponse = await request(app).delete(`/api/items/${item.id}`);
      expect(deleteResponse.status).toBe(200);
      expect(deleteResponse.body).toEqual({ message: 'Item deleted successfully', id: item.id });

      const deleteAgain = await request(app).delete(`/api/items/${item.id}`);
      expect(deleteAgain.status).toBe(404);
      expect(deleteAgain.body).toHaveProperty('error', 'Item not found');
    });

    it('returns 404 when item does not exist', async () => {
      const response = await request(app).delete('/api/items/999999');
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('error', 'Item not found');
    });

    it('returns 400 for invalid id', async () => {
      const response = await request(app).delete('/api/items/abc');
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Valid item ID is required');
    });
  });
});
