const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const Database = require('better-sqlite3');

function isValidItemName(name) {
  return typeof name === 'string' && name.trim() !== '';
}

function parseItemId(idParam) {
  const parsedId = Number.parseInt(idParam, 10);
  return Number.isNaN(parsedId) ? null : parsedId;
}

function isValidDueDate(dueDate) {
  if (dueDate === null || dueDate === undefined || dueDate === '') {
    return true;
  }

  if (typeof dueDate !== 'string') {
    return false;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueDate);
  if (!match) {
    return false;
  }

  const [, yearStr, monthStr, dayStr] = match;
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const parsedDate = new Date(`${dueDate}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime())) {
    return false;
  }

  // Date rolls over invalid calendar dates (e.g. 2026-02-31 -> 2026-03-03)
  // instead of failing, so verify the components round-trip exactly.
  return (
    parsedDate.getUTCFullYear() === year &&
    parsedDate.getUTCMonth() + 1 === month &&
    parsedDate.getUTCDate() === day
  );
}

function normalizeSortOption(sortOption) {
  const validOptions = new Set(['default', 'dueDateAsc', 'createdAtDesc', 'nameAsc']);
  return validOptions.has(sortOption) ? sortOption : 'default';
}

function mapItem(item) {
  return {
    ...item,
    completed: Boolean(item.completed),
  };
}

// Initialize express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Initialize in-memory SQLite database
const db = new Database(':memory:');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    due_date TEXT,
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`);

// Insert some initial data
const initialItems = ['Item 1', 'Item 2', 'Item 3'];
const insertStmt = db.prepare('INSERT INTO items (name, due_date) VALUES (?, ?)');
const getItemByIdStmt = db.prepare('SELECT * FROM items WHERE id = ?');
const deleteItemStmt = db.prepare('DELETE FROM items WHERE id = ?');
const updateItemStmt = db.prepare(`
  UPDATE items
  SET
    name = COALESCE(?, name),
    due_date = CASE WHEN ? = 1 THEN NULL ELSE COALESCE(?, due_date) END,
    completed = COALESCE(?, completed),
    updated_at = CURRENT_TIMESTAMP
  WHERE id = ?
`);

initialItems.forEach(item => {
  insertStmt.run(item, null);
});

console.log('In-memory database initialized with sample data');

// Health check endpoint
app.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Backend server is running' });
});

// API Routes
app.get('/api/items', (req, res) => {
  try {
    const sortOption = normalizeSortOption(req.query.sort);

    const sortClauses = {
      default: `
        completed ASC,
        CASE WHEN due_date IS NULL THEN 1 ELSE 0 END ASC,
        due_date ASC,
        created_at DESC
      `,
      dueDateAsc: `
        CASE WHEN due_date IS NULL THEN 1 ELSE 0 END ASC,
        due_date ASC,
        created_at DESC
      `,
      createdAtDesc: 'created_at DESC',
      nameAsc: 'name COLLATE NOCASE ASC, created_at DESC',
    };

    const items = db.prepare(`SELECT * FROM items ORDER BY ${sortClauses[sortOption]}`).all();
    res.json(items.map(mapItem));
  } catch (error) {
    console.error('Error fetching items:', error);
    res.status(500).json({ error: 'Failed to fetch items' });
  }
});

app.post('/api/items', (req, res) => {
  try {
    const { name, dueDate } = req.body;

    if (!isValidItemName(name)) {
      return res.status(400).json({ error: 'Item name is required' });
    }

    if (!isValidDueDate(dueDate)) {
      return res.status(400).json({ error: 'Due date must be in YYYY-MM-DD format' });
    }

    const normalizedDueDate = dueDate || null;
    const result = insertStmt.run(name.trim(), normalizedDueDate);
    const id = result.lastInsertRowid;

    const newItem = getItemByIdStmt.get(id);
    res.status(201).json(mapItem(newItem));
  } catch (error) {
    console.error('Error creating item:', error);
    res.status(500).json({ error: 'Failed to create item' });
  }
});

app.patch('/api/items/:id', (req, res) => {
  try {
    const parsedId = parseItemId(req.params.id);

    if (parsedId === null) {
      return res.status(400).json({ error: 'Valid item ID is required' });
    }

    const { name, dueDate, completed } = req.body;
    const hasName = Object.prototype.hasOwnProperty.call(req.body, 'name');
    const hasDueDate = Object.prototype.hasOwnProperty.call(req.body, 'dueDate');
    const hasCompleted = Object.prototype.hasOwnProperty.call(req.body, 'completed');

    if (!hasName && !hasDueDate && !hasCompleted) {
      return res.status(400).json({ error: 'At least one field is required to update an item' });
    }

    if (hasName && !isValidItemName(name)) {
      return res.status(400).json({ error: 'Item name is required' });
    }

    if (hasDueDate && !isValidDueDate(dueDate)) {
      return res.status(400).json({ error: 'Due date must be in YYYY-MM-DD format' });
    }

    if (hasCompleted && typeof completed !== 'boolean') {
      return res.status(400).json({ error: 'Completed must be a boolean' });
    }

    const existingItem = getItemByIdStmt.get(parsedId);
    if (!existingItem) {
      return res.status(404).json({ error: 'Item not found' });
    }

    const normalizedName = hasName ? name.trim() : null;
    const clearDueDate = hasDueDate && !dueDate ? 1 : 0;
    const normalizedDueDate = hasDueDate && dueDate ? dueDate : null;
    const normalizedCompleted = hasCompleted ? (completed ? 1 : 0) : null;

    updateItemStmt.run(normalizedName, clearDueDate, normalizedDueDate, normalizedCompleted, parsedId);

    const updatedItem = getItemByIdStmt.get(parsedId);
    return res.json(mapItem(updatedItem));
  } catch (error) {
    console.error('Error updating item:', error);
    return res.status(500).json({ error: 'Failed to update item' });
  }
});

app.delete('/api/items/:id', (req, res) => {
  try {
    const parsedId = parseItemId(req.params.id);

    if (parsedId === null) {
      return res.status(400).json({ error: 'Valid item ID is required' });
    }

    const existingItem = getItemByIdStmt.get(parsedId);
    if (!existingItem) {
      return res.status(404).json({ error: 'Item not found' });
    }

    const result = deleteItemStmt.run(parsedId);

    if (result.changes > 0) {
      res.json({ message: 'Item deleted successfully', id: parsedId });
    } else {
      res.status(404).json({ error: 'Item not found' });
    }
  } catch (error) {
    console.error('Error deleting item:', error);
    res.status(500).json({ error: 'Failed to delete item' });
  }
});

module.exports = {
  app,
  db,
  insertStmt,
  isValidItemName,
  parseItemId,
  isValidDueDate,
  normalizeSortOption,
};