// Target
export interface Target {
  id: number
  user_id: number
  title: string
  description: string | null
  start_date: string | null
  deadline: string | null
  status: 'pending' | 'in_progress' | 'completed'
  is_archived: boolean
  created_at: string
  updated_at: string
  deleted_at: string | null
}

// Pagination
export interface Pagination {
  current_page: number
  per_page: number
  total: number
  last_page: number
}

// Target Request (Create/Update)
export interface TargetRequest {
  title: string
  description?: string
  start_date?: string
  deadline?: string
  status?: 'pending' | 'in_progress' | 'completed'
}

// Target Status Update
export interface TargetStatusRequest {
  status: 'pending' | 'in_progress' | 'completed'
}

// Target Response
export interface TargetResponse {
  status: boolean
  message: string
  data: Target[]
  pagination?: Pagination
}

// Single Target Response
export interface SingleTargetResponse {
  status: boolean
  message: string
  data: Target
}

// Api Response
export interface ApiResponse<T = null> {
  status: boolean
  message: string
  data: T
}
