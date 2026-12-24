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

// Note
export interface Note {
  id: number
  user_id: number
  target_id: number | null
  title: string | null
  body: string
  is_pinned: boolean
  is_archived: boolean
  created_at: string
  updated_at: string
  deleted_at: string | null
  target: Target | null
}

// Note Request (Create/Update)
export interface NoteRequest {
  title?: string | null
  body: string
  target_id?: number | null
  is_pinned?: boolean
  is_archived?: boolean
}

// Note Response
export interface NoteResponse {
  status: boolean
  message: string
  data: Note[]
  pagination?: {
    current_page: number
    per_page: number
    total: number
    last_page: number
  }
}

// Single Note Response
export interface SingleNoteResponse {
  status: boolean
  message: string
  data: Note
}

// Api Response
export interface ApiResponse<T = null> {
  status: boolean
  message: string
  data: T
}
