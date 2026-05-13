import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// ── Projects ──────────────────────────────────────────────────────────────────
export const getProjects    = async () => { const { data } = await api.get('/projects');    return data }
export const getTables      = async () => { const { data } = await api.get('/tables');      return data }
export const getProcedures  = async () => { const { data } = await api.get('/procedures');  return data }

export const createProject = async (project_name) => {
  const { data } = await api.post('/projects/create', { project_name })
  return data
}

export const createMiniProject = async (projectId, name, description) => {
  const { data } = await api.post(`/projects/${projectId}/mini-projects/create`, { name, description })
  return data
}

export const createTable = async (table_name, description, columns = []) => {
  const { data } = await api.post('/tables/create', { table_name, description, columns })
  return data
}

export const createProcedure = async (proc_name, description, related_tables = [], content = null) => {
  const { data } = await api.post('/procedures/create', { proc_name, description, related_tables, content })
  return data
}

// ── File upload ───────────────────────────────────────────────────────────────
// context_type: "mini_project" | "table" | "procedure"
// context_id  : "Payment_System/checkout" | table_name | proc_name
export const uploadFile = async (contextType, contextId, file) => {
  const form = new FormData()
  form.append('context_type', contextType)
  form.append('context_id', contextId)
  form.append('file', file)
  const { data } = await api.post('/files/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

// ── Features ──────────────────────────────────────────────────────────────────
export const getSwaggerData = async (contextId) => {
  const { data } = await api.post('/features/swagger', { context_id: contextId })
  return data
}

export const generateTestCases = async (contextId) => {
  const { data } = await api.post('/features/test-cases', { context_id: contextId })
  return data
}

export const generatePresentation = async (contextId, style = 'technical') => {
  return api.post('/features/presentation', { context_id: contextId, style }, { responseType: 'blob' })
}

export const exportTables = async () => {
  return api.post('/features/export-tables', {}, { responseType: 'blob' })
}

export const exportProcedures = async () => {
  return api.post('/features/export-procedures', {}, { responseType: 'blob' })
}
