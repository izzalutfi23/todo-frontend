import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: {
    'Accept': 'application/json',
  },
})

// Request interceptor - add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      // Redirect to login, kecuali sedang di halaman auth yang menangani
      // error sendiri (login & callback Google).
      const path = window.location.pathname
      if (path !== '/login' && path !== '/auth/callback') {
        window.location.href = '/login'
      }
    }

    // Format error for consistent handling
    const errorResponse = {
      status: error.response?.data?.status ?? false,
      message: error.response?.data?.message ?? error.message ?? 'Terjadi kesalahan',
      data: error.response?.data?.data ?? null,
    }

    return Promise.reject(errorResponse)
  }
)

export default api
