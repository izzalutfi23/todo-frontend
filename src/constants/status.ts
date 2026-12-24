export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type TargetStatus = 'pending' | 'in_progress' | 'completed'

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'Akan Datang',
  in_progress: 'Dikerjakan',
  done: 'Selesai',
}

export const TARGET_STATUS_LABELS: Record<TargetStatus, string> = {
  pending: 'Menunggu',
  in_progress: 'Berjalan',
  completed: 'Selesai',
}

export const TASK_STATUS_TONE: Record<TaskStatus, string> = {
  todo: 'sky',
  in_progress: 'amber',
  done: 'emerald',
}

export const TARGET_STATUS_TONE: Record<TargetStatus, string> = {
  pending: 'sky',
  in_progress: 'indigo',
  completed: 'emerald',
}

export function getTaskStatusLabel(status: TaskStatus | string | null | undefined): string {
  if (status === 'todo' || status === 'in_progress' || status === 'done') {
    return TASK_STATUS_LABELS[status]
  }
  return 'Akan Datang'
}

export function getTargetStatusLabel(status: TargetStatus | string | null | undefined): string {
  // `done` dipertahankan sebagai fallback untuk data lama; API target memakai `completed`.
  if (status === 'completed' || status === 'done') {
    return TARGET_STATUS_LABELS.completed
  }
  if (status === 'pending' || status === 'in_progress') {
    return TARGET_STATUS_LABELS[status]
  }
  return 'Menunggu'
}
