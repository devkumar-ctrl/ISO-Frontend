import { createClient } from '@supabase/supabase-js'
import { getApiBaseUrl } from '../lib/apiBase'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://wjpwfjjlwxdyaoigblvl.supabase.co'
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_uZC8IGNiB5lxj-gr93Xgxg_0GHfCXno'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

const API_BASE_URL = getApiBaseUrl()

class ApiClient {
  constructor(baseUrl = API_BASE_URL) {
    this.baseUrl = baseUrl
  }

  getToken() {
    return localStorage.getItem('itc_token')
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    }

    const token = this.getToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    try {
      const response = await fetch(url, { ...options, headers })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Request failed')
      return data
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error)
      throw error
    }
  }

  get(endpoint) { return this.request(endpoint, { method: 'GET' }) }
  post(endpoint, body) { return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) }) }
  put(endpoint, body) { return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body) }) }
  patch(endpoint, body) { return this.request(endpoint, { method: 'PATCH', body: JSON.stringify(body) }) }
  delete(endpoint) { return this.request(endpoint, { method: 'DELETE' }) }
}

export const api = new ApiClient()

export const authApi = {
  signup: async (email, password, organization) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { organization } }
    })
    if (error) throw error
    if (data.session) {
      localStorage.setItem('itc_token', data.session.access_token)
    }
    return { user: data.user, session: data.session }
  },

  login: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    if (data.session) {
      localStorage.setItem('itc_token', data.session.access_token)
    }
    return { user: data.user, session: data.session }
  },

  logout: async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    localStorage.removeItem('itc_token')
  },

  getUser: async () => {
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error) throw error
    return { user }
  },

  refresh: async () => {
    const { data, error } = await supabase.auth.refreshSession()
    if (error) throw error
    if (data.session) {
      localStorage.setItem('itc_token', data.session.access_token)
    }
    return { user: data.user, session: data.session }
  },
}

export const assessmentApi = {
  init: (data) => api.post('/api/assessment/init', data),
  answer: (assessmentId, questionId, answer, clause, phase) => 
    api.post('/api/assessment/answer', { assessmentId, questionId, answer, clause, phase }),
  getSummary: (assessmentId) => api.get(`/api/assessment/summary/${assessmentId}`),
  resume: (assessmentId) => api.get(`/api/assessment/resume/${assessmentId}`),
  getReport: (assessmentId) => api.get(`/api/assessment/report/${assessmentId}`),
}

export const policiesApi = {
  getAll: (organizationId) => api.get(`/api/policies${organizationId ? `?organization_id=${encodeURIComponent(organizationId)}` : ''}`),
  getUploadTargets: (organizationId) => api.get(`/api/policies/upload-targets${organizationId ? `?organization_id=${encodeURIComponent(organizationId)}` : ''}`),
  create: (data) => api.post('/api/policies', data),
  upload: async (payload) => {
    const token = localStorage.getItem('itc_token')
    const formData = new FormData()
    formData.append('file', payload.file)
    formData.append('organization_id', payload.organization_id)
    formData.append('target_user_name', payload.target_user_name || '')
    formData.append('title', payload.title || '')
    formData.append('category', payload.category || '')
    formData.append('status', payload.status || '')
    formData.append('version', payload.version || '')
    formData.append('description', payload.description || '')
    const response = await fetch(`${API_BASE_URL}/api/policies/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'Policy upload failed')
    return data
  },
  update: (id, data) => api.put(`/api/policies/${id}`, data),
  delete: (id) => api.delete(`/api/policies/${id}`),
  deleteAll: (organizationId) => api.delete(`/api/policies${organizationId ? `?organization_id=${encodeURIComponent(organizationId)}` : ''}`),
}

export const risksApi = {
  getAll: (organizationId) => api.get(`/api/risks${organizationId ? `?organization_id=${encodeURIComponent(organizationId)}` : ''}`),
  create: (data) => api.post('/api/risks', data),
  update: (id, data) => api.put(`/api/risks/${id}`, data),
  delete: (id) => api.delete(`/api/risks/${id}`),
}

export const tasksApi = {
  getAll: (organizationId) => api.get(`/api/tasks${organizationId ? `?organization_id=${encodeURIComponent(organizationId)}` : ''}`),
  create: (data) => api.post('/api/tasks', data),
  update: (taskId, data) => api.patch(`/api/tasks/${taskId}`, data),
  delete: (taskId) => api.delete(`/api/tasks/${taskId}`),
}

export const evidenceApi = {
  getAll: (organizationId) => api.get(`/api/evidence${organizationId ? `?organization_id=${encodeURIComponent(organizationId)}` : ''}`),
  upload: async (file, organizationId, controlId, description) => {
    const token = localStorage.getItem('itc_token')
    const formData = new FormData()
    formData.append('file', file)
    formData.append('organization_id', organizationId)
    if (controlId) formData.append('controlId', controlId)
    if (description) formData.append('description', description)
    const response = await fetch(`${API_BASE_URL}/api/evidence`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'Upload failed')
    return data
  },
  delete: (id) => api.delete(`/api/evidence/${id}`),
}

export const organizationsApi = {
  getAll: () => api.get('/api/organizations')
}

export const documentsApi = {
  generatePdfReport: async (answers, initialData) => {
    const token = localStorage.getItem('itc_token')
    const response = await fetch(`${API_BASE_URL}/api/documents/pdf-report`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ answers, initialData })
    })
    if (!response.ok) throw new Error('Failed to generate PDF')
    return response.blob()
  },
  
  generateGapAssessment: async (answers, initialData) => {
    const token = localStorage.getItem('itc_token')
    const response = await fetch(`${API_BASE_URL}/api/documents/gap-assessment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ answers, initialData })
    })
    if (!response.ok) throw new Error('Failed to generate Gap Assessment')
    return response.blob()
  },
  
  generateSOA: async (answers, initialData) => {
    const token = localStorage.getItem('itc_token')
    const response = await fetch(`${API_BASE_URL}/api/documents/soa`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ answers, initialData })
    })
    if (!response.ok) throw new Error('Failed to generate SOA')
    return response.blob()
  },
  
  getISMSPolicyInfo: async () => {
    return api.get('/api/documents/isms-policy')
  }
}

export const soaApi = {
  getAll: () => api.get('/api/soa'),
  update: (id, data) => api.put(`/api/soa/${id}`, data),
}

export const gapsApi = {
  getAll: () => api.get('/api/gaps'),
  create: (data) => api.post('/api/gaps', data),
  update: (id, data) => api.put(`/api/gaps/${id}`, data),
}

export default api