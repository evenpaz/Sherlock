import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

export const getProjects = async () => {
  const { data } = await api.get('/projects')
  return data
}

export const createProject = async (name) => {
  const { data } = await api.post('/projects/create', { name })
  return data
}

export const getSwaggerData = async (projectId) => {
  const { data } = await api.post('/features/swagger', { project_id: projectId })
  return data
}

export const generateTestCases = async (projectId) => {
  const { data } = await api.post('/features/test-cases', { project_id: projectId })
  return data
}

export const generatePresentation = async (projectId, style = 'technical') => {
  return api.post('/features/presentation', { project_id: projectId, style }, { responseType: 'blob' })
}

export const uploadFile = async (projectId, file) => {
  const form = new FormData()
  form.append('project_id', projectId)
  form.append('file', file)
  const { data } = await api.post('/files/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}
