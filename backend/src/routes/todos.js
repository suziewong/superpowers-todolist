import { Router } from 'express';
import db from '../db.js';

const router = Router();

// GET /api/todos?completed=true|false
router.get('/', (req, res) => {
  try {
    let query = 'SELECT * FROM todos ORDER BY created_at DESC';
    const params = [];

    if (req.query.completed !== undefined) {
      query = 'SELECT * FROM todos WHERE completed = ? ORDER BY created_at DESC';
      params.push(req.query.completed === 'true' ? 1 : 0);
    }

    const todos = db.prepare(query).all(...params);
    res.json(todos.map(t => ({ ...t, completed: Boolean(t.completed) })));
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/todos/:id
router.get('/:id', (req, res) => {
  try {
    const todo = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
    if (!todo) return res.status(404).json({ error: 'Not found' });
    res.json({ ...todo, completed: Boolean(todo.completed) });
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/todos
router.post('/', (req, res) => {
  try {
    const { title, completed = false, priority = 'medium', due_date = null } = req.body;
    if (!title) return res.status(400).json({ error: 'title is required' });

    const result = db.prepare(
      'INSERT INTO todos (title, completed, priority, due_date) VALUES (?, ?, ?, ?)'
    ).run(title, completed ? 1 : 0, priority, due_date);

    const todo = db.prepare('SELECT * FROM todos WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ ...todo, completed: Boolean(todo.completed) });
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/todos/:id
router.put('/:id', (req, res) => {
  try {
    const todo = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
    if (!todo) return res.status(404).json({ error: 'Not found' });

    const { title, completed, priority, due_date } = req.body;
    const updated = {
      title: title ?? todo.title,
      completed: completed !== undefined ? (completed ? 1 : 0) : todo.completed,
      priority: priority ?? todo.priority,
      due_date: due_date !== undefined ? due_date : todo.due_date,
    };

    db.prepare(
      'UPDATE todos SET title=?, completed=?, priority=?, due_date=? WHERE id=?'
    ).run(updated.title, updated.completed, updated.priority, updated.due_date, req.params.id);

    const result = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
    res.json({ ...result, completed: Boolean(result.completed) });
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/todos/:id
router.delete('/:id', (req, res) => {
  try {
    const todo = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
    if (!todo) return res.status(404).json({ error: 'Not found' });

    db.prepare('DELETE FROM todos WHERE id = ?').run(req.params.id);
    res.status(204).end();
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
