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
