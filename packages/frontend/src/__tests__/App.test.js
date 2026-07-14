import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import App from '../App';

const items = [
  { id: 1, name: 'Test Item 1', due_date: '2026-09-10', completed: false, created_at: '2023-01-01T00:00:00.000Z', updated_at: '2023-01-01T00:00:00.000Z' },
  { id: 2, name: 'Test Item 2', due_date: null, completed: false, created_at: '2023-01-02T00:00:00.000Z', updated_at: '2023-01-02T00:00:00.000Z' },
];

const server = setupServer(
  rest.get('/api/items', (req, res, ctx) => {
    const sort = req.url.searchParams.get('sort');

    if (sort === 'nameAsc') {
      return res(
        ctx.status(200),
        ctx.json([...items].sort((a, b) => a.name.localeCompare(b.name)))
      );
    }

    return res(
      ctx.status(200),
      ctx.json(items)
    );
  }),

  rest.post('/api/items', (req, res, ctx) => {
    const { name, dueDate } = req.body;

    if (!name || name.trim() === '') {
      return res(
        ctx.status(400),
        ctx.json({ error: 'Item name is required' })
      );
    }

    return res(
      ctx.status(201),
      ctx.json({
        id: 3,
        name,
        due_date: dueDate || null,
        completed: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
    );
  }),

  rest.patch('/api/items/:id', (req, res, ctx) => {
    const { id } = req.params;
    const { name, dueDate, completed } = req.body;

    return res(
      ctx.status(200),
      ctx.json({
        id: Number(id),
        name: name || 'Test Item 1',
        due_date: dueDate || null,
        completed: typeof completed === 'boolean' ? completed : false,
        created_at: '2023-01-01T00:00:00.000Z',
        updated_at: new Date().toISOString(),
      })
    );
  }),

  rest.delete('/api/items/:id', (req, res, ctx) => {
    return res(ctx.status(200), ctx.json({ message: 'Item deleted successfully', id: Number(req.params.id) }));
  })
);

beforeAll(() => server.listen());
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
      expect(screen.getByText('Test Item 1')).toBeInTheDocument();
      expect(screen.getByText('Test Item 2')).toBeInTheDocument();
    });

    expect(screen.getByText('Due: Sep 10, 2026')).toBeInTheDocument();
  });

  test('adds a new task', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Test Item 1');

    await user.type(screen.getByPlaceholderText('Enter task name'), 'New Test Item');
    await user.click(screen.getByRole('button', { name: 'Add Task' }));

    await waitFor(() => {
      expect(screen.getByDisplayValue('')).toBeInTheDocument();
    });
  });

  test('opens edit dialog and saves changes', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Test Item 1');
    await user.click(screen.getByLabelText('Edit Test Item 1'));

    const dialog = await screen.findByRole('dialog');
    const nameInput = within(dialog).getByLabelText('Task name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Edited Item Name');

    await user.click(within(dialog).getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  test('changes sort option', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Test Item 1');
    await user.click(screen.getByLabelText('Sort By'));
    await user.click(screen.getByRole('option', { name: 'Name (A-Z)' }));

    expect(await screen.findByText('Sorted by: Name (A-Z)')).toBeInTheDocument();
  });

  test('handles API error', async () => {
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