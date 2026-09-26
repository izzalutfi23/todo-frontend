import api from './api'
import type {
  TaskRequest,
  TaskStatusRequest,
  TaskResponse,
  SingleTaskResponse,
  ApiResponse,
} from '../types/task'

export const taskService = {
  // Get all tasks (with optional status filter)
  getTasks: async (status?: 'todo' | 'in_progress' | 'done') => {
    const url = status ? `/tasks?status=${status}` : '/tasks'
    const response = await api.get<TaskResponse>(url)
    return response.data
  },

  // Get archived tasks (with pagination)
  getArchivedTasks: async (page: number = 1) => {
    const response = await api.get<TaskResponse>(`/tasks/archived?page=${page}`)
    return response.data
  },

  // Get single task
  getTask: async (id: number) => {
    const response = await api.get<SingleTaskResponse>(`/tasks/${id}`)
    return response.data
  },

  // Create task
  createTask: async (data: TaskRequest) => {
    const response = await api.post<SingleTaskResponse>('/tasks', data)
    return response.data
  },

  // Update task
  updateTask: async (id: number, data: TaskRequest) => {
    const response = await api.put<SingleTaskResponse>(`/tasks/${id}`, data)
    return response.data
  },

  // Update task status
  updateStatus: async (id: number, data: TaskStatusRequest) => {
    const response = await api.patch<SingleTaskResponse>(`/tasks/${id}/status`, data)
    return response.data
  },

  // Archive task
  archiveTask: async (id: number) => {
    const response = await api.patch<SingleTaskResponse>(`/tasks/${id}/archive`)
    return response.data
  },

  // Unarchive task
  unarchiveTask: async (id: number) => {
    const response = await api.patch<SingleTaskResponse>(`/tasks/${id}/unarchive`)
    return response.data
  },

  // Delete task
  deleteTask: async (id: number) => {
    const response = await api.delete<ApiResponse>(`/tasks/${id}`)
    return response.data
  },
}
