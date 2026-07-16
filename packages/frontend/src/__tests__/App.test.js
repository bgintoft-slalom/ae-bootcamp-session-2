import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import App from '../App';

const initialItems = [
  { id: 1, name: 'Bravo Task', due_date: '2026-09-10', completed: false, created_at: '2023-01-01T00:00:00.000Z', updated_at: '2023-01-01T00:00:00.000Z' },
  { id: 2, name: 'Alpha Task', due_date: null, completed: false, created_at: '2023-01-02T00:00:00.000Z', updated_at: '2023-01-02T00:00:00.000Z' },
];

// Mutable in-memory store that mirrors the real backend's stateful behavior,
// so PATCH/POST/DELETE responses stay consistent with prior requests instead
// of being fabricated purely from the current request body.
let mockItems;
let nextId;

function sortMockItems(items, sort) {
  const sorted = [...items];

  if (sort === 'nameAsc') {
    return sorted.sort((a, b) => a.name.localeCompare(b.name));
  }

  if (sort === 'dueDateAsc') {
    return sorted.sort((a, b) => {
      if (!a.due_date && !b.due_date) return 0;
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return a.due_date.localeCompare(b.due_date);
    });
  }

  if (sort === 'createdAtDesc') {
    return sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  return sorted;
}

const server = setupServer(
  rest.get('/api/items', (req, res, ctx) => {
    const sort = req.url.searchParams.get('sort');
    return res(ctx.status(200), ctx.json(sortMockItems(mockItems, sort)));
  }),

  rest.post('/api/items', (req, res, ctx) => {
    const { name, dueDate } = req.body;

    if (!name || name.trim() === '') {
      return res(
        ctx.status(400),
        ctx.json({ error: 'Item name is required' })
      );
    }

    const newItem = {
      id: nextId++,
      name: name.trim(),
      due_date: dueDate || null,
      completed: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockItems.push(newItem);

    return res(ctx.status(201), ctx.json(newItem));
  }),

  rest.patch('/api/items/:id', (req, res, ctx) => {
    const id = Number(req.params.id);
    const existingItem = mockItems.find(item => item.id === id);

    if (!existingItem) {
      return res(ctx.status(404), ctx.json({ error: 'Item not found' }));
    }

    const { name, dueDate, completed } = req.body;
    if (name !== undefined) existingItem.name = name;
    if (dueDate !== undefined) existingItem.due_date = dueDate || null;
    if (completed !== undefined) existingItem.completed = completed;
    existingItem.updated_at = new Date().toISOString();

    return res(ctx.status(200), ctx.json(existingItem));
  }),

  rest.delete('/api/items/:id', (req, res, ctx) => {
    const id = Number(req.params.id);
    const index = mockItems.findIndex(item => item.id === id);

    if (index === -1) {
      return res(ctx.status(404), ctx.json({ error: 'Item not found' }));
    }

    mockItems.splice(index, 1);
    return res(ctx.status(200), ctx.json({ message: 'Item deleted successfully', id }));
  })
);

beforeAll(() => server.listen());
beforeEach(() => {
  mockItems = initialItems.map(item => ({ ...item }));
  nextId = 3;
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('App Component', () => {
  test('renders the updated header', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'To Do App' })).toBeInTheDocument();
    expect(screen.getByText(/Keep track of your tasks/i)).toBeInTheDocument();
  });

  test('loads and displays items', async () => {
    render(<App />);

    expect(screen.getByText('Loading data...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Bravo Task')).toBeInTheDocument();
      expect(screen.getByText('Alpha Task')).toBeInTheDocument();
    });

    expect(screen.getByText('Due: Sep 10, 2026')).toBeInTheDocument();
  });

  test('adds a new task and persists it so it survives a refetch', async () => {
    const user = userEvent.setup();
    const { unmount: unmountFirst } = render(<App />);

    await screen.findByText('Bravo Task');

    await user.type(screen.getByPlaceholderText('Enter task name'), 'New Test Item');
    await user.click(screen.getByRole('button', { name: 'Add Task' }));

    // The new task must actually appear in the rendered list, not just clear the input.
    expect(await screen.findByText('New Test Item', {}, { timeout: 3000 })).toBeInTheDocument();
    unmountFirst();

    // Verify the backend (mock store) truly persisted it, not just local UI state,
    // by forcing a full remount/refetch.
    render(<App />);
    expect(await screen.findByText('New Test Item', {}, { timeout: 3000 })).toBeInTheDocument();
  });

  test('does not call the API and shows a validation error when task name is blank', async () => {
    const user = userEvent.setup();
    let postCalled = false;
    server.use(
      rest.post('/api/items', (req, res, ctx) => {
        postCalled = true;
        return res(ctx.status(201), ctx.json({}));
      })
    );

    render(<App />);
    await screen.findByText('Bravo Task');

    await user.click(screen.getByRole('button', { name: 'Add Task' }));

    expect(await screen.findByText('Task name is required')).toBeInTheDocument();
    expect(postCalled).toBe(false);
  });

  test('opens edit dialog, saves changes, and reflects the edited name in the list', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Bravo Task');
    await user.click(screen.getByLabelText('Edit Bravo Task'));

    const dialog = await screen.findByRole('dialog');
    const nameInput = within(dialog).getByLabelText('Task name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Edited Item Name');

    await user.click(within(dialog).getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    }, { timeout: 3000 });

    // The old name must be gone and the new name must be visible - this would
    // fail if the edit request were ignored or the UI merely closed the dialog.
    expect(screen.queryByText('Bravo Task')).not.toBeInTheDocument();
    expect(await screen.findByText('Edited Item Name', {}, { timeout: 3000 })).toBeInTheDocument();
  });

  test('toggling complete persists the status across a refetch', async () => {
    const user = userEvent.setup();
    const { unmount: unmountFirst } = render(<App />);

    await screen.findByText('Bravo Task');
    const taskRow = screen.getByText('Bravo Task').closest('li');
    await user.click(within(taskRow).getByRole('button', { name: 'Complete' }));

    // Re-query the row fresh each time instead of reusing the captured node:
    // the list unmounts/remounts while `loading` is true during the refetch
    // triggered by the toggle, so the original DOM reference goes stale.
    await waitFor(() => {
      const currentRow = screen.getByText('Bravo Task').closest('li');
      expect(within(currentRow).getByText('Completed')).toBeInTheDocument();
    }, { timeout: 3000 });
    unmountFirst();

    render(<App />);
    const refetchedRow = (await screen.findByText('Bravo Task', {}, { timeout: 3000 })).closest('li');
    expect(within(refetchedRow).getByText('Completed')).toBeInTheDocument();
  });

  test('changes sort option and reorders the visible task list', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Bravo Task');

    // Before sorting, insertion order puts Bravo Task ahead of Alpha Task.
    const unsortedNames = screen.getAllByRole('listitem').map(row => row.textContent);
    expect(unsortedNames[0]).toContain('Bravo Task');

    await user.click(screen.getByLabelText('Sort By'));
    await user.click(screen.getByRole('option', { name: 'Name (A-Z)' }));

    expect(await screen.findByText('Sorted by: Name (A-Z)', {}, { timeout: 3000 })).toBeInTheDocument();

    // The actual displayed order must change: Alpha Task should now come first.
    await waitFor(() => {
      const sortedNames = screen.getAllByRole('listitem').map(row => row.textContent);
      expect(sortedNames[0]).toContain('Alpha Task');
      expect(sortedNames[1]).toContain('Bravo Task');
    }, { timeout: 3000 });
  });

  test('handles API error and surfaces the backend error message on create', async () => {
    server.use(
      rest.post('/api/items', (req, res, ctx) => {
        return res(ctx.status(500), ctx.json({ error: 'Failed to create item' }));
      })
    );

    const user = userEvent.setup();
    render(<App />);
    await screen.findByText('Bravo Task');

    await user.type(screen.getByPlaceholderText('Enter task name'), 'Task that will fail');
    await user.click(screen.getByRole('button', { name: 'Add Task' }));

    expect(await screen.findByText(/Failed to create item/, {}, { timeout: 3000 })).toBeInTheDocument();
    // The failed task must not appear in the list.
    expect(screen.queryByText('Task that will fail')).not.toBeInTheDocument();
  });

  test('handles API error on initial load', async () => {
    server.use(
      rest.get('/api/items', (req, res, ctx) => {
        return res(ctx.status(500));
      })
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Failed to fetch data/)).toBeInTheDocument();
    });
  });

  test('shows empty state when no tasks', async () => {
    server.use(
      rest.get('/api/items', (req, res, ctx) => {
        return res(ctx.status(200), ctx.json([]));
      })
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('No tasks found. Add your first task.')).toBeInTheDocument();
    });
  });
});