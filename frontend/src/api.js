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
