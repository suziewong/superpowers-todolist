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
