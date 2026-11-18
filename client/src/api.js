/**
 * All calls to the PaperPulse API live here.
 * Every failed call throws an ApiError with { message, hint }, so pages can
 * show the same friendly error box.
 */
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, hint = '', status = 0) {
    super(message);
    this.hint = hint;
    this.status = status;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, options);
  } catch {
    // fetch only throws when the server cannot be reached at all
    throw new ApiError('Cannot reach the PaperPulse server.', `Make sure the server is running at ${BASE}.`);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status}).`, data.hint || '', res.status);
  return data;
}

const subjectPath = (s) => `/analysis/${encodeURIComponent(s.university)}/${encodeURIComponent(s.subjectCode)}`;

export const api = {
  status: () => request('/status'),
  subjects: () => request('/subjects'),
  papers: (s) => request(`/papers?university=${encodeURIComponent(s.university)}&subjectCode=${encodeURIComponent(s.subjectCode)}`),
  deletePaper: (id) => request(`/papers/${id}`, { method: 'DELETE' }),
  upload: (formData) => request('/papers/upload', { method: 'POST', body: formData }),
  dashboard: (s) => request(`${subjectPath(s)}/dashboard`),
  backtest: (s, year, k) => {
    const q = new URLSearchParams();
    if (year) q.set('year', year);
    if (k) q.set('k', k);
    return request(`${subjectPath(s)}/backtest?${q}`);
  },
  guide: (s) => request(`${subjectPath(s)}/guide`),
  likelyQuestions: (s) => request(`${subjectPath(s)}/guide/likely-questions`, { method: 'POST' }),
};
