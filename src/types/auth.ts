// User types
export interface User {
  id: number
  name: string
  email: string
  email_verified_at: string | null
  google_id: string | null
  photo: string | null
  jobdesc: string | null
  phone: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

// Login
export interface LoginRequest {
  email: string
  password: string
}

export interface LoginPayload {
  user: User
  access_token: string
  token_type: string
}

export interface LoginResponse {
  status: boolean
  message: string
  data: LoginPayload
}

// Register
export interface RegisterRequest {
  name: string
  email: string
  password: string
  jobdesc?: string
  phone?: string
}

// Forgot Password
export interface ForgotPasswordRequest {
  email: string
}

// API Response
export interface ApiResponse<T = null> {
  status: boolean
  message: string
  data: T
}
