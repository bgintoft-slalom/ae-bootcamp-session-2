import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import dayjs from 'dayjs';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import './App.css';

const SORT_STORAGE_KEY = 'todo-sort-option';

const sortOptions = [
  { label: 'Default order', value: 'default' },
  { label: 'Due date (soonest first)', value: 'dueDateAsc' },
  { label: 'Newest created', value: 'createdAtDesc' },
  { label: 'Name (A-Z)', value: 'nameAsc' },
];

function formatDueDate(dueDate) {
  if (!dueDate) {
    return 'No due date';
  }

  return dayjs(dueDate).format('MMM D, YYYY');
}

async function getApiErrorMessage(response, fallbackMessage) {
  try {
    const payload = await response.json();
    return payload?.error || fallbackMessage;
  } catch {
    return fallbackMessage;
  }
}

function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskDueDate, setNewTaskDueDate] = useState(null);
  const [sortOption, setSortOption] = useState(localStorage.getItem(SORT_STORAGE_KEY) || 'default');
  const [editingTask, setEditingTask] = useState(null);
  const [editTaskName, setEditTaskName] = useState('');
  const [editTaskDueDate, setEditTaskDueDate] = useState(null);

  const sortLabel = useMemo(() => {
    const selected = sortOptions.find(option => option.value === sortOption);
    return selected ? selected.label : 'Default order';
  }, [sortOption]);

  useEffect(() => {
    localStorage.setItem(SORT_STORAGE_KEY, sortOption);
    fetchData(sortOption);
  }, [sortOption]);

  const fetchData = async (selectedSort = 'default') => {
    try {
      setLoading(true);
      const response = await fetch(`/api/items?sort=${selectedSort}`);
      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      const result = await response.json();
      setTasks(result);
      setError(null);
    } catch (err) {
      setError('Failed to fetch data: ' + err.message);
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newTaskName.trim()) {
      setError('Task name is required');
      return;
    }

    if (newTaskDueDate && !newTaskDueDate.isValid()) {
      setError('Please enter a valid due date');
      return;
    }

    try {
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newTaskName,
          dueDate: newTaskDueDate ? newTaskDueDate.format('YYYY-MM-DD') : null,
        }),
      });

      if (!response.ok) {
        const apiError = await getApiErrorMessage(response, 'Failed to add task');
        throw new Error(apiError);
      }

      await fetchData(sortOption);
      setNewTaskName('');
      setNewTaskDueDate(null);
      setError(null);
    } catch (err) {
      setError('Error adding task: ' + err.message);
      console.error('Error adding item:', err);
    }
  };

  const openEditDialog = (task) => {
    setEditingTask(task);
    setEditTaskName(task.name);
    setEditTaskDueDate(task.due_date ? dayjs(task.due_date) : null);
  };

  const closeEditDialog = () => {
    setEditingTask(null);
    setEditTaskName('');
    setEditTaskDueDate(null);
  };

  const handleEditSave = async () => {
    if (!editingTask) {
      return;
    }

    if (!editTaskName.trim()) {
      setError('Task name is required');
      return;
    }

    if (editTaskDueDate && !editTaskDueDate.isValid()) {
      setError('Please enter a valid due date');
      return;
    }

    try {
      const response = await fetch(`/api/items/${editingTask.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: editTaskName,
          dueDate: editTaskDueDate ? editTaskDueDate.format('YYYY-MM-DD') : null,
        }),
      });

      if (!response.ok) {
        const apiError = await getApiErrorMessage(response, 'Failed to update task');
        throw new Error(apiError);
      }

      await fetchData(sortOption);
      closeEditDialog();
      setError(null);
    } catch (err) {
      setError('Error updating task: ' + err.message);
      console.error('Error updating task:', err);
    }
  };

  const handleToggleComplete = async (task) => {
    try {
      const response = await fetch(`/api/items/${task.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ completed: !task.completed }),
      });

      if (!response.ok) {
        const apiError = await getApiErrorMessage(response, 'Failed to update task status');
        throw new Error(apiError);
      }

      await fetchData(sortOption);
      setError(null);
    } catch (err) {
      setError('Error updating task status: ' + err.message);
      console.error('Error updating task status:', err);
    }
  };

  const handleDelete = async (taskId) => {
    try {
      const response = await fetch(`/api/items/${taskId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const apiError = await getApiErrorMessage(response, 'Failed to delete task');
        throw new Error(apiError);
      }

      setTasks(tasks.filter(item => item.id !== taskId));
      setError(null);
    } catch (err) {
      setError('Error deleting task: ' + err.message);
      console.error('Error deleting item:', err);
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Container maxWidth="md" className="App" sx={{ py: 4 }}>
        <Paper elevation={3} sx={{ p: 3 }}>
          <Stack spacing={3}>
            <Box>
              <Typography variant="h4" component="h1" gutterBottom>
                To Do App
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Keep track of your tasks with due dates and clear prioritization.
              </Typography>
            </Box>

            {error && <Alert severity="error">{error}</Alert>}

            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography variant="h6" component="h2" gutterBottom>
                Add New Task
              </Typography>
              <Box component="form" onSubmit={handleSubmit} className="task-form">
                <TextField
                  label="Task name"
                  value={newTaskName}
                  onChange={(e) => setNewTaskName(e.target.value)}
                  placeholder="Enter task name"
                  required
                  fullWidth
                />
                <DatePicker
                  label="Due date"
                  value={newTaskDueDate}
                  onChange={setNewTaskDueDate}
                  slotProps={{ textField: { fullWidth: true } }}
                />
                <Button variant="contained" type="submit">
                  Add Task
                </Button>
              </Box>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2}>
                <Box>
                  <Typography variant="h6" component="h2" gutterBottom>
                    Tasks
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Sorted by: {sortLabel}
                  </Typography>
                </Box>
                <FormControl size="small" sx={{ minWidth: 230 }}>
                  <InputLabel id="sort-by-label">Sort By</InputLabel>
                  <Select
                    labelId="sort-by-label"
                    label="Sort By"
                    value={sortOption}
                    onChange={(event) => setSortOption(event.target.value)}
                  >
                    {sortOptions.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>

              {loading && <Typography sx={{ mt: 2 }}>Loading data...</Typography>}

              {!loading && tasks.length === 0 && (
                <Typography sx={{ mt: 2 }}>No tasks found. Add your first task.</Typography>
              )}

              {!loading && tasks.length > 0 && (
                <List sx={{ mt: 1 }}>
                  {tasks.map((task) => (
                    <ListItem key={task.id} className="task-list-item" divider>
                      <ListItemText
                        primary={task.name}
                        secondary={`Due: ${formatDueDate(task.due_date)}`}
                      />
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Chip
                          size="small"
                          label={task.completed ? 'Completed' : 'Open'}
                          color={task.completed ? 'success' : 'warning'}
                        />
                        <Button
                          size="small"
                          variant="text"
                          onClick={() => handleToggleComplete(task)}
                        >
                          {task.completed ? 'Reopen' : 'Complete'}
                        </Button>
                        <IconButton
                          aria-label={`Edit ${task.name}`}
                          onClick={() => openEditDialog(task)}
                        >
                          <EditOutlinedIcon />
                        </IconButton>
                        <IconButton
                          aria-label={`Delete ${task.name}`}
                          color="error"
                          onClick={() => handleDelete(task.id)}
                        >
                          <DeleteOutlineIcon />
                        </IconButton>
                      </Stack>
                    </ListItem>
                  ))}
                </List>
              )}
            </Paper>
          </Stack>
        </Paper>

        <Dialog open={Boolean(editingTask)} onClose={closeEditDialog} fullWidth maxWidth="sm">
          <DialogTitle>Edit Task</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Task name"
                value={editTaskName}
                onChange={(event) => setEditTaskName(event.target.value)}
                fullWidth
              />
              <DatePicker
                label="Due date"
                value={editTaskDueDate}
                onChange={setEditTaskDueDate}
                slotProps={{ textField: { fullWidth: true } }}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeEditDialog}>Cancel</Button>
            <Button variant="contained" onClick={handleEditSave}>
              Save Changes
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </LocalizationProvider>
  );
}

export default App;