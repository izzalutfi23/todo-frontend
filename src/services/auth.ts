import api from './api'
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  ForgotPasswordRequest,
  ApiResponse,
  User,
} from '../types/auth'

export const authService = {
  // Login
  login: async (data: LoginRequest) => {
    const response = await api.post<LoginResponse>('/login', data)
    return response.data
  },

  // Register
  register: async (data: RegisterRequest) => {
    const response = await api.post<LoginResponse>('/register', data)
    return response.data
  },

  // Logout
  logout: async () => {
    const response = await api.post<ApiResponse>('/logout')
    return response.data
  },

  // Forgot Password
  forgotPassword: async (data: ForgotPasswordRequest) => {
    const response = await api.post<ApiResponse>('/forgot-password', data)
    return response.data
  },

  // Get Profile
  getProfile: async () => {
    const response = await api.get<ApiResponse<User>>('/profile')
    return response.data
  },

  // Update Profile
  updateProfile: async (data: { name?: string; jobdesc?: string; phone?: string }) => {
    const response = await api.put<ApiResponse<User>>('/profile/update', data)
    return response.data
  },

  // Update Photo
  updatePhoto: async (file: File) => {
    const formData = new FormData()
    formData.append('photo', file)

    const response = await api.post<ApiResponse<{ photo_url: string }>>('/profile/photo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },

  // Update Password
  updatePassword: async (data: {
    old_password: string
    new_password: string
    new_password_confirmation: string
  }) => {
    const response = await api.put<ApiResponse>('/profile/password', data)
    return response.data
  },

  // Google OAuth
  googleRedirect: async () => {
    const response = await api.get('/auth/google/redirect')
    return response.data
  },
}
