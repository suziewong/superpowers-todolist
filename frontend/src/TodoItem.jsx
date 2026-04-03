import { useState, useRef } from 'react';

const PRIORITY_LABEL = { high: '高', medium: '中', low: '低' };

export default function TodoItem({ todo, disabled, onToggle, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(todo.title);
  const cancellingRef = useRef(false);

  const handleTitleClick = () => {
    if (!disabled) {
      setEditing(true);
      setEditTitle(todo.title);
    }
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (cancellingRef.current) return;
    if (!editTitle.trim()) return;
    onEdit(todo.id, editTitle.trim());
    setEditing(false);
  };

  const handleEditKeyDown = (e) => {
    if (e.key === 'Escape') {
      cancellingRef.current = true;
      setEditing(false);
      setEditTitle(todo.title);
      setTimeout(() => { cancellingRef.current = false; }, 0);
    }
  };

  const handleBlur = (e) => {
    if (cancellingRef.current) return;
    handleEditSubmit(e);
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
            onBlur={handleBlur}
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
