# TodoList App — Design Spec

Date: 2026-04-03

## Overview

A personal TodoList app with a RESTful backend and React frontend. No authentication. Local development only.

## Stack

- **Backend:** Node.js + Express, `better-sqlite3`
- **Frontend:** React + Vite
- **Database:** SQLite (`backend/data/todos.db`)

## Project Structure

```
heshui/
├── backend/
│   ├── src/
│   │   ├── db.js             # SQLite init & schema
│   │   ├── routes/
│   │   │   └── todos.js      # CRUD routes
│   │   └── index.js          # Express entry point
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api.js            # fetch wrapper
    │   ├── App.jsx           # root component, state & data fetching
    │   ├── TodoForm.jsx      # input area
    │   ├── TodoFilter.jsx    # filter tabs
    │   ├── TodoList.jsx      # list container
    │   └── TodoItem.jsx      # single todo row
    ├── main.jsx
    └── package.json
```

- Backend: `localhost:3001`
- Frontend: `localhost:5173`, Vite proxy forwards `/api` to backend

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/todos` | List all todos; optional `?completed=true/false` filter |
| POST | `/api/todos` | Create a todo |
| GET | `/api/todos/:id` | Get single todo |
| PUT | `/api/todos/:id` | Update todo |
| DELETE | `/api/todos/:id` | Delete todo |

Request/response body (POST/PUT):
```json
{
  "title": "买牛奶",
  "completed": false,
  "priority": "high",
  "due_date": "2026-04-10"
}
```

`priority` values: `"high"` / `"medium"` / `"low"`

## Database Schema

```sql
CREATE TABLE todos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT    NOT NULL,
  completed   INTEGER NOT NULL DEFAULT 0,
  priority    TEXT    NOT NULL DEFAULT 'medium',
  due_date    TEXT,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
```

SQLite file: `backend/data/todos.db` — created automatically on first start.

## Frontend UI

Single page, three sections:

1. **Input area:** title input + priority dropdown (高/中/低) + due_date date picker + submit button
2. **Filter area:** three tabs — 全部 / 未完成 / 已完成
3. **List area:** each todo shows title, priority badge, due_date, completed checkbox, delete button; clicking title enables inline edit

Styling: plain CSS, no UI library.

## Error Handling

**Backend:**
- Missing resource → `404 { error: "Not found" }`
- Missing required field → `400 { error: "title is required" }`
- Unexpected error → `500 { error: "Internal server error" }`

**Frontend:**
- API failure → error banner at top of page, auto-dismisses after 3 seconds
- Buttons disabled during in-flight requests to prevent duplicate submissions
