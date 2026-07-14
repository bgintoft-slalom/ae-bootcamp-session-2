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

    it('applies dueDateAsc sort option', async () => {
      await createItem('Sort B', '2026-10-20');
      await createItem('Sort A', '2026-09-01');

      const response = await request(app).get('/api/items?sort=dueDateAsc');
      expect(response.status).toBe(200);
      const itemNames = response.body.map(item => item.name);
      expect(itemNames.indexOf('Sort A')).toBeLessThan(itemNames.indexOf('Sort B'));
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
