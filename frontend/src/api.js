import axios from 'axios'

const BASE = 'http://localhost:8000'

const api = axios.create({ baseURL: BASE })

// ── Auth token injection ──────────────────────────────────────────────────
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('fs_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

// ── Analytics ─────────────────────────────────────────────────────────────
export const fetchMonthly      = ()           => api.get('/analytics/monthly').then(r=>r.data)
export const fetchCategories   = ()           => api.get('/analytics/categories').then(r=>r.data)
export const fetchBudget       = ()           => api.get('/analytics/budget').then(r=>r.data)
export const fetchRecent       = (n=10)       => api.get(`/analytics/recent?n=${n}`).then(r=>r.data)
export const fetchHeatmap      = (y,m)        => api.get(`/analytics/heatmap?year=${y}&month=${m}`).then(r=>r.data)
export const fetchInsights     = ()           => api.get('/analytics/insights').then(r=>r.data)
export const fetchPaymentModes = ()           => api.get('/analytics/payment-modes').then(r=>r.data)
export const fetchLocations    = ()           => api.get('/analytics/locations').then(r=>r.data)
export const fetchTrajectory   = ()           => api.get('/analytics/savings-trajectory').then(r=>r.data)
export const fetchForecasts    = ()           => api.get('/predict/forecasts').then(r=>r.data)

// ── Transactions ──────────────────────────────────────────────────────────
export const fetchTransactions = (limit,offset) => api.get(`/transactions?limit=${limit}&offset=${offset}`).then(r=>r.data)
export const addTransaction    = (data)          => api.post('/transactions', data).then(r=>r.data)
export const deleteTransaction = (id)            => api.delete(`/transactions/${id}`).then(r=>r.data)

// ── ML ────────────────────────────────────────────────────────────────────
export const predictExpense    = (payload)  => api.post('/predict', payload).then(r=>r.data)

// ── Auth ──────────────────────────────────────────────────────────────────
export const signup = (data) => api.post('/auth/signup', data).then(r=>r.data)
export const login  = (data) => api.post('/auth/login',  data).then(r=>r.data)
export const fetchMe = ()    => api.get('/auth/me').then(r=>r.data)

// ── New AI Features ───────────────────────────────────────────────────────
export const fetchHealthScore = ()        => api.get('/health-score').then(r=>r.data)
export const fetchAIAdvice    = ()        => api.get('/ai-advisor').then(r=>r.data)
export const fetchPersona     = ()        => api.get('/persona').then(r=>r.data)
export const sendChat         = (question)=> api.post('/chat', { question }).then(r=>r.data)
export const scanOCR          = (formData)=> api.post('/ocr/scan', formData, { headers:{'Content-Type':'multipart/form-data'} }).then(r=>r.data)
export const fetchReportMonths= ()        => api.get('/report/months').then(r=>r.data)
export const downloadReport   = (year,month) => `${BASE}/report/pdf?year=${year}&month=${month}`

export default api
