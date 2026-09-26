// Task
export interface Task {
  id: number
  user_id: number
  target_id: number | null
  title: string
  status: 'todo' | 'in_progress' | 'done'
  due_date: string
  created_at: string
  updated_at: string
  deleted_at: string | null
  target?: {
    id: number
    title: string
  } | null
}

// Target
export interface Target {
  id: number
  title: string
  deadline: string
  progress: number
  total_tasks: number
  completed_tasks: number
}

// Note
export interface Note {
  id: number
  title: string
  updated_at: string
}

// Dashboard Stats
export interface DashboardStats {
  total_targets: number
  active_targets: number
  total_tasks: number
  completed_tasks: number
  overdue_tasks: number
  total_notes: number
  completed_this_week: number
}

// Dashboard Response
export interface DashboardData {
  stats: DashboardStats
  today_tasks: Task[]
  overdue_tasks: Task[]
  upcoming_targets: Target[]
  pinned_notes: Note[]
  recent_tasks: Task[]
}

export interface DashboardResponse {
  status: boolean
  message: string
  data: DashboardData
}
