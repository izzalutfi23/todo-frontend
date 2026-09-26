import api from './api'
import type {
  TargetRequest,
  TargetStatusRequest,
  TargetResponse,
  SingleTargetResponse,
  ApiResponse,
} from '../types/target'

// Target Options (for dropdowns)
interface TargetOption {
  id: number
  title: string
}

interface TargetOptionsResponse {
  status: boolean
  message: string
  data: TargetOption[]
}

export const targetService = {
  // Get all targets (with pagination support)
  getTargets: async (page: number = 1) => {
    const response = await api.get<TargetResponse>(`/targets?page=${page}`)
    return response.data
  },

  // Get target options (for dropdowns - id and title only)
  getTargetOptions: async () => {
    const response = await api.get<TargetOptionsResponse>('/targets/options')
    return response.data
  },

  // Get archived targets (with pagination support)
  getArchivedTargets: async (page: number = 1) => {
    const response = await api.get<TargetResponse>(`/targets/archived?page=${page}`)
    return response.data
  },

  // Get single target
  getTarget: async (id: number) => {
    const response = await api.get<SingleTargetResponse>(`/targets/${id}`)
    return response.data
  },

  // Create target
  createTarget: async (data: TargetRequest) => {
    const response = await api.post<SingleTargetResponse>('/targets', data)
    return response.data
  },

  // Update target
  updateTarget: async (id: number, data: TargetRequest) => {
    const response = await api.put<SingleTargetResponse>(`/targets/${id}`, data)
    return response.data
  },

  // Update target status
  updateStatus: async (id: number, data: TargetStatusRequest) => {
    const response = await api.patch<SingleTargetResponse>(`/targets/${id}/status`, data)
    return response.data
  },

  // Archive target
  archiveTarget: async (id: number) => {
    const response = await api.patch<SingleTargetResponse>(`/targets/${id}/archive`)
    return response.data
  },

  // Unarchive target
  unarchiveTarget: async (id: number) => {
    const response = await api.patch<SingleTargetResponse>(`/targets/${id}/unarchive`)
    return response.data
  },

  // Delete target
  deleteTarget: async (id: number) => {
    const response = await api.delete<ApiResponse>(`/targets/${id}`)
    return response.data
  },
}
