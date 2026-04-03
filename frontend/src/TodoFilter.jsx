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
