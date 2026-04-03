# TodoList App 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个本地开发用的个人 TodoList 应用，包含 Node.js/Express RESTful 后端和 React 前端。

**Architecture:** 后端使用 Express + better-sqlite3 提供 REST API，前端使用 React + Vite 消费 API，Vite dev proxy 转发 `/api` 请求到后端，无需跨域配置。

**Tech Stack:** Node.js, Express, better-sqlite3, SQLite, React, Vite, plain CSS

---

## 文件结构

**新建文件：**
- `backend/package.json` — 后端依赖
- `backend/src/db.js` — SQLite 初始化 & schema
- `backend/src/routes/todos.js` — CRUD 路由
- `backend/src/index.js` — Express 入口
- `frontend/package.json` — 前端依赖
- `frontend/vite.config.js` — Vite proxy 配置
- `frontend/index.html` — HTML 入口
- `frontend/src/main.jsx` — React 挂载点
- `frontend/src/api.js` — fetch 封装
- `frontend/src/App.jsx` — 根组件，状态管理
- `frontend/src/TodoForm.jsx` — 输入区域
- `frontend/src/TodoFilter.jsx` — 过滤 tabs
- `frontend/src/TodoList.jsx` — 列表容器
- `frontend/src/TodoItem.jsx` — 单条 todo 行
- `frontend/src/App.css` — 全局样式

---

## Task 1: 后端项目初始化

**Files:**
- Create: `backend/package.json`
- Create: `backend/src/db.js`

- [ ] **Step 1: 创建 backend/package.json**

```json
{
  "name": "heshui-backend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node src/index.js",
    "dev": "node --watch src/index.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "better-sqlite3": "^9.4.3",
    "cors": "^2.8.5"
  }
}
```

- [ ] **Step 2: 安装后端依赖**

```bash
cd backend && npm install
```

Expected: `node_modules/` 目录创建，无报错

- [ ] **Step 3: 创建 backend/src/db.js**

```js
import Database from 'better-sqlite3';
import { mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = join(__dirname, '../../data');
mkdirSync(dataDir, { recursive: true });

const db = new Database(join(dataDir, 'todos.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    completed   INTEGER NOT NULL DEFAULT 0,
    priority    TEXT    NOT NULL DEFAULT 'medium',
    due_date    TEXT,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  )
`);

export default db;
```

- [ ] **Step 4: 验证 db.js 可加载（手动）**

```bash
cd backend && node -e "import('./src/db.js').then(() => console.log('DB OK'))"
```

Expected: `DB OK`，`backend/data/todos.db` 文件被创建

- [ ] **Step 5: Commit**

```bash
cd backend
git add package.json package-lock.json src/db.js
git commit -m "feat: 初始化后端项目，创建 SQLite schema"
```

---

## Task 2: 后端 CRUD 路由

**Files:**
- Create: `backend/src/routes/todos.js`

- [ ] **Step 1: 创建 backend/src/routes/todos.js**

```js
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
```

- [ ] **Step 2: Commit**

```bash
git add backend/src/routes/todos.js
git commit -m "feat: 添加 todos CRUD 路由"
```

---

## Task 3: Express 入口

**Files:**
- Create: `backend/src/index.js`

- [ ] **Step 1: 创建 backend/src/index.js**

```js
import express from 'express';
import cors from 'cors';
import todosRouter from './routes/todos.js';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());
app.use('/api/todos', todosRouter);

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
```

- [ ] **Step 2: 启动后端并手动测试**

```bash
cd backend && npm run dev
```

另开终端测试：

```bash
# 创建 todo
curl -s -X POST http://localhost:3001/api/todos \
  -H "Content-Type: application/json" \
  -d '{"title":"买牛奶","priority":"high","due_date":"2026-04-10"}' | jq

# 列出所有
curl -s http://localhost:3001/api/todos | jq
```

Expected：POST 返回 `201` 带完整 todo 对象，GET 返回数组

- [ ] **Step 3: Commit**

```bash
git add backend/src/index.js
git commit -m "feat: 添加 Express 入口，后端完整可运行"
```

---

## Task 4: 前端项目初始化

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/vite.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/main.jsx`

- [ ] **Step 1: 创建 frontend/package.json**

```json
{
  "name": "heshui-frontend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.1",
    "vite": "^5.1.4"
  }
}
```

- [ ] **Step 2: 安装前端依赖**

```bash
cd frontend && npm install
```

- [ ] **Step 3: 创建 frontend/vite.config.js**

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
```

- [ ] **Step 4: 创建 frontend/index.html**

```html
<!DOCTYPE html>
<html lang="zh">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>TodoList</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 5: 创建 frontend/src/main.jsx**

```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './App.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 6: Commit**

```bash
git add frontend/package.json frontend/package-lock.json frontend/vite.config.js frontend/index.html frontend/src/main.jsx
git commit -m "feat: 初始化前端 Vite + React 项目"
```

---

## Task 5: API 封装层

**Files:**
- Create: `frontend/src/api.js`

- [ ] **Step 1: 创建 frontend/src/api.js**

```js
const BASE = '/api/todos';

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  list: (completed) => {
    const url = completed !== undefined
      ? `${BASE}?completed=${completed}`
      : BASE;
    return request(url);
  },
  create: (todo) => request(BASE, { method: 'POST', body: JSON.stringify(todo) }),
  update: (id, changes) => request(`${BASE}/${id}`, { method: 'PUT', body: JSON.stringify(changes) }),
  remove: (id) => request(`${BASE}/${id}`, { method: 'DELETE' }),
};
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/api.js
git commit -m "feat: 添加 API 封装层"
```

---

## Task 6: App 根组件（状态管理 + 错误处理）

**Files:**
- Create: `frontend/src/App.jsx`

- [ ] **Step 1: 创建 frontend/src/App.jsx**

```jsx
import { useState, useEffect, useCallback } from 'react';
import { api } from './api.js';
import TodoForm from './TodoForm.jsx';
import TodoFilter from './TodoFilter.jsx';
import TodoList from './TodoList.jsx';

export default function App() {
  const [todos, setTodos] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'active' | 'completed'
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const showError = (msg) => {
    setError(msg);
    setTimeout(() => setError(null), 3000);
  };

  const fetchTodos = useCallback(async () => {
    try {
      const completed =
        filter === 'completed' ? true :
        filter === 'active' ? false :
        undefined;
      const data = await api.list(completed);
      setTodos(data);
    } catch (e) {
      showError(e.message);
    }
  }, [filter]);

  useEffect(() => { fetchTodos(); }, [fetchTodos]);

  const handleCreate = async (todo) => {
    setLoading(true);
    try {
      await api.create(todo);
      await fetchTodos();
    } catch (e) {
      showError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (id, completed) => {
    setLoading(true);
    try {
      await api.update(id, { completed });
      await fetchTodos();
    } catch (e) {
      showError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (id, title) => {
    setLoading(true);
    try {
      await api.update(id, { title });
      await fetchTodos();
    } catch (e) {
      showError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    setLoading(true);
    try {
      await api.remove(id);
      await fetchTodos();
    } catch (e) {
      showError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <h1>TodoList</h1>
      {error && <div className="error-banner">{error}</div>}
      <TodoForm onSubmit={handleCreate} disabled={loading} />
      <TodoFilter value={filter} onChange={setFilter} />
      <TodoList
        todos={todos}
        disabled={loading}
        onToggle={handleToggle}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/App.jsx
git commit -m "feat: 添加 App 根组件，状态管理与错误处理"
```

---

## Task 7: TodoForm 组件

**Files:**
- Create: `frontend/src/TodoForm.jsx`

- [ ] **Step 1: 创建 frontend/src/TodoForm.jsx**

```jsx
import { useState } from 'react';

export default function TodoForm({ onSubmit, disabled }) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({ title: title.trim(), priority, due_date: dueDate || null });
    setTitle('');
    setPriority('medium');
    setDueDate('');
  };

  return (
    <form className="todo-form" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="添加新任务..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        disabled={disabled}
      />
      <select value={priority} onChange={(e) => setPriority(e.target.value)} disabled={disabled}>
        <option value="high">高</option>
        <option value="medium">中</option>
        <option value="low">低</option>
      </select>
      <input
        type="date"
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
        disabled={disabled}
      />
      <button type="submit" disabled={disabled || !title.trim()}>添加</button>
    </form>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/TodoForm.jsx
git commit -m "feat: 添加 TodoForm 输入组件"
```

---

## Task 8: TodoFilter 组件

**Files:**
- Create: `frontend/src/TodoFilter.jsx`

- [ ] **Step 1: 创建 frontend/src/TodoFilter.jsx**

```jsx
const TABS = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '未完成' },
  { value: 'completed', label: '已完成' },
];

export default function TodoFilter({ value, onChange }) {
  return (
    <div className="todo-filter">
      {TABS.map((tab) => (
        <button
          key={tab.value}
          className={value === tab.value ? 'active' : ''}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/TodoFilter.jsx
git commit -m "feat: 添加 TodoFilter 过滤 tabs"
```

---

## Task 9: TodoItem 组件

**Files:**
- Create: `frontend/src/TodoItem.jsx`

- [ ] **Step 1: 创建 frontend/src/TodoItem.jsx**

```jsx
import { useState } from 'react';

const PRIORITY_LABEL = { high: '高', medium: '中', low: '低' };

export default function TodoItem({ todo, disabled, onToggle, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(todo.title);

  const handleTitleClick = () => {
    if (!disabled) {
      setEditing(true);
      setEditTitle(todo.title);
    }
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editTitle.trim()) return;
    onEdit(todo.id, editTitle.trim());
    setEditing(false);
  };

  const handleEditKeyDown = (e) => {
    if (e.key === 'Escape') {
      setEditing(false);
      setEditTitle(todo.title);
    }
  };

  return (
    <li className={`todo-item ${todo.completed ? 'completed' : ''}`}>
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={(e) => onToggle(todo.id, e.target.checked)}
        disabled={disabled}
      />
      {editing ? (
        <form onSubmit={handleEditSubmit} className="edit-form">
          <input
            autoFocus
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleEditSubmit}
            onKeyDown={handleEditKeyDown}
          />
        </form>
      ) : (
        <span className="todo-title" onClick={handleTitleClick}>
          {todo.title}
        </span>
      )}
      <span className={`priority-badge priority-${todo.priority}`}>
        {PRIORITY_LABEL[todo.priority]}
      </span>
      {todo.due_date && <span className="due-date">{todo.due_date}</span>}
      <button
        className="delete-btn"
        onClick={() => onDelete(todo.id)}
        disabled={disabled}
      >
        删除
      </button>
    </li>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/TodoItem.jsx
git commit -m "feat: 添加 TodoItem 组件，支持内联编辑"
```

---

## Task 10: TodoList 组件

**Files:**
- Create: `frontend/src/TodoList.jsx`

- [ ] **Step 1: 创建 frontend/src/TodoList.jsx**

```jsx
import TodoItem from './TodoItem.jsx';

export default function TodoList({ todos, disabled, onToggle, onEdit, onDelete }) {
  if (todos.length === 0) {
    return <p className="empty-tip">暂无任务</p>;
  }

  return (
    <ul className="todo-list">
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          disabled={disabled}
          onToggle={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/TodoList.jsx
git commit -m "feat: 添加 TodoList 列表容器组件"
```

---

## Task 11: 样式

**Files:**
- Create: `frontend/src/App.css`

- [ ] **Step 1: 创建 frontend/src/App.css**

```css
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background: #f5f5f5;
  color: #333;
}

.app {
  max-width: 640px;
  margin: 40px auto;
  padding: 0 16px;
}

h1 {
  text-align: center;
  margin-bottom: 24px;
  font-size: 2rem;
}

/* Error Banner */
.error-banner {
  background: #fee2e2;
  color: #b91c1c;
  border: 1px solid #fca5a5;
  border-radius: 6px;
  padding: 10px 16px;
  margin-bottom: 16px;
  font-size: 0.9rem;
}

/* TodoForm */
.todo-form {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.todo-form input[type="text"] {
  flex: 1;
  min-width: 160px;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 1rem;
}

.todo-form select,
.todo-form input[type="date"] {
  padding: 8px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.95rem;
  background: white;
}

.todo-form button {
  padding: 8px 20px;
  background: #3b82f6;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 1rem;
  cursor: pointer;
}

.todo-form button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* TodoFilter */
.todo-filter {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.todo-filter button {
  padding: 6px 16px;
  border: 1px solid #d1d5db;
  border-radius: 20px;
  background: white;
  cursor: pointer;
  font-size: 0.9rem;
  color: #555;
}

.todo-filter button.active {
  background: #3b82f6;
  color: white;
  border-color: #3b82f6;
}

/* TodoList */
.todo-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.empty-tip {
  text-align: center;
  color: #9ca3af;
  padding: 40px 0;
}

/* TodoItem */
.todo-item {
  display: flex;
  align-items: center;
  gap: 10px;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px 14px;
}

.todo-item.completed .todo-title {
  text-decoration: line-through;
  color: #9ca3af;
}

.todo-title {
  flex: 1;
  cursor: pointer;
  font-size: 1rem;
}

.todo-title:hover {
  color: #3b82f6;
}

.edit-form {
  flex: 1;
}

.edit-form input {
  width: 100%;
  padding: 4px 8px;
  border: 1px solid #3b82f6;
  border-radius: 4px;
  font-size: 1rem;
}

/* Priority Badge */
.priority-badge {
  font-size: 0.75rem;
  padding: 2px 8px;
  border-radius: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.priority-high { background: #fee2e2; color: #b91c1c; }
.priority-medium { background: #fef3c7; color: #92400e; }
.priority-low { background: #d1fae5; color: #065f46; }

/* Due date */
.due-date {
  font-size: 0.8rem;
  color: #6b7280;
  white-space: nowrap;
}

/* Delete button */
.delete-btn {
  padding: 4px 12px;
  background: transparent;
  border: 1px solid #fca5a5;
  color: #ef4444;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.85rem;
}

.delete-btn:hover {
  background: #fee2e2;
}

.delete-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/App.css
git commit -m "feat: 添加全局样式"
```

---

## Task 12: 端到端验收测试

- [ ] **Step 1: 启动后端**

```bash
cd backend && npm run dev
```

Expected: `Backend running on http://localhost:3001`

- [ ] **Step 2: 启动前端（新终端）**

```bash
cd frontend && npm run dev
```

Expected: `Local: http://localhost:5173/`

- [ ] **Step 3: 浏览器访问 http://localhost:5173 验收**

逐项验收：

1. **创建任务** — 输入标题"买牛奶"，选优先级"高"，选截止日期，点"添加"
   Expected：列表出现新任务，带红色"高"标签和日期

2. **过滤** — 点"未完成" tab
   Expected：只显示未完成任务

3. **完成任务** — 勾选 checkbox
   Expected：标题划线，切换到"已完成" tab 可见

4. **内联编辑** — 点击任务标题，修改文字，按 Enter 或点击其他地方
   Expected：标题更新

5. **按 Escape 取消编辑** — 点击标题进入编辑，按 Esc
   Expected：恢复原标题，不保存

6. **删除任务** — 点"删除"按钮
   Expected：任务从列表消失

7. **错误横幅** — 停止后端，尝试添加任务
   Expected：顶部出现红色错误提示，3 秒后自动消失

- [ ] **Step 4: 最终 Commit**

```bash
git add .
git commit -m "feat: TodoList 应用完整实现"
```
