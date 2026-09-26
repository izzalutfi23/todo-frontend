import api from './api'
import type {
  NoteRequest,
  NoteResponse,
  SingleNoteResponse,
  ApiResponse,
} from '../types/note'

export const noteService = {
  // Get all notes (with optional pinned filter and pagination)
  getNotes: async (pinned?: boolean, page: number = 1) => {
    let url = `/notes?page=${page}`
    if (pinned !== undefined) {
      url += `&pinned=${pinned}`
    }
    const response = await api.get<NoteResponse>(url)
    return response.data
  },

  // Get archived notes (with pagination)
  getArchivedNotes: async (page: number = 1) => {
    const response = await api.get<NoteResponse>(`/notes/archived?page=${page}`)
    return response.data
  },

  // Get single note
  getNote: async (id: number) => {
    const response = await api.get<SingleNoteResponse>(`/notes/${id}`)
    return response.data
  },

  // Create note
  createNote: async (data: NoteRequest) => {
    const response = await api.post<SingleNoteResponse>('/notes', data)
    return response.data
  },

  // Update note
  updateNote: async (id: number, data: NoteRequest) => {
    const response = await api.put<SingleNoteResponse>(`/notes/${id}`, data)
    return response.data
  },

  // Toggle pin
  togglePin: async (id: number) => {
    const response = await api.patch<SingleNoteResponse>(`/notes/${id}/pin`)
    return response.data
  },

  // Archive note
  archiveNote: async (id: number) => {
    const response = await api.patch<SingleNoteResponse>(`/notes/${id}/archive`)
    return response.data
  },

  // Unarchive note
  unarchiveNote: async (id: number) => {
    const response = await api.patch<SingleNoteResponse>(`/notes/${id}/unarchive`)
    return response.data
  },

  // Delete note
  deleteNote: async (id: number) => {
    const response = await api.delete<ApiResponse>(`/notes/${id}`)
    return response.data
  },
}
