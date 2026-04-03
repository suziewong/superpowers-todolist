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
