// Target (nested relation)
export interface Target {
  id: number
  title: string
}

// Opsi target untuk dropdown (GET /targets/options)
export interface TargetOption {
  id: number
  title: string
}

// Task
export interface Task {
  id: number
  user_id: number
  target_id: number | null
  title: string
  status: 'todo' | 'in_progress' | 'done'
  due_date: string
  is_archived: boolean
  created_at: string
  updated_at: string
  deleted_at: string | null
  target: Target | null
}

// Task Request (Create/Update)
export interface TaskRequest {
  title: string
  target_id?: number | null
  status?: 'todo' | 'in_progress' | 'done'
  due_date?: string
}

// Task Status Update
export interface TaskStatusRequest {
  status: 'todo' | 'in_progress' | 'done'
}

// Task Response
export interface TaskPagination {
  current_page: number
  per_page: number
  total: number
  last_page: number
}

export interface TaskResponse {
  status: boolean
  message: string
  data: Task[]
  pagination?: TaskPagination
}

// Single Task Response
export interface SingleTaskResponse {
  status: boolean
  message: string
  data: Task
}

// Api Response
export interface ApiResponse<T = null> {
  status: boolean
  message: string
  data: T
}
