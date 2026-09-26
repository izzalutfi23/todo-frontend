import { useEffect, useState } from 'react'
import Select from 'react-select'
import MainLayout from '../../components/layout/MainLayout'
import { noteService } from '../../services/note'
import { targetService } from '../../services/target'
import type { Note, NoteRequest } from '../../types/note'
import { showToast } from '../../utils/toast'

interface TargetOption {
  id: number
  title: string
}

const formatDate = (dateString: string): string => {
  const date = new Date(dateString)
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const cleanupBackdrop = () => {
  const backdrops = document.querySelectorAll('.modal-backdrop')
  backdrops.forEach((backdrop) => backdrop.remove())
  document.body.classList.remove('modal-open')
  document.body.style.removeProperty('overflow')
  document.body.style.removeProperty('padding-right')
}

const closeModal = (modalId: string) => {
  const modalElement = document.getElementById(modalId)
  if (modalElement) {
    const modalInstance = window.bootstrap?.Modal.getInstance(modalElement)
    if (modalInstance) {
      modalInstance.hide()
    } else {
      const closeBtn = modalElement.querySelector('[data-bs-dismiss="modal"]')
      if (closeBtn instanceof HTMLElement) {
        closeBtn.click()
      }
    }
    setTimeout(() => {
      cleanupBackdrop()
    }, 150)
  }
}

// ============================================================================
// Note Card Component
// ============================================================================

interface NoteCardProps {
  note: Note
  onView: (note: Note) => void
  onEdit: (note: Note) => void
  onDelete: (note: Note) => void
  onTogglePin: (note: Note) => void
  onArchive: (note: Note) => void
}

const NoteCard: React.FC<NoteCardProps> = ({ note, onView, onEdit, onDelete, onTogglePin, onArchive }) => {
  const isPinned = note.is_pinned

  return (
    <div className="card note-card border-0 shadow-sm h-100">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div className="d-flex flex-column gap-1">
            {isPinned && (
              <span className="badge bg-warning bg-opacity-25 text-warning border border-warning border-opacity-50 rounded-pill small d-inline-block" style={{ width: 'fit-content' }}>
                <i className="bi bi-pin-angle-fill me-1"></i>Tersemat
              </span>
            )}
            {!note.title && (
              <span className="badge bg-light text-dark border rounded-pill small d-inline-block" style={{ width: 'fit-content' }}>
                Tanpa Judul
              </span>
            )}
          </div>

          {/* Dropdown Menu */}
          <div className="dropdown">
            <button
              className="btn btn-sm text-muted p-0"
              type="button"
              data-bs-toggle="dropdown"
            >
              <i className="bi bi-three-dots"></i>
            </button>
            <ul className="dropdown-menu dropdown-menu-end shadow-sm border-0 small">
              <li>
                <button
                  className="dropdown-item"
                  data-bs-toggle="modal"
                  data-bs-target="#modalLihatCatatan"
                  onClick={() => onView(note)}
                >
                  <i className="bi bi-eye me-2"></i>Lihat
                </button>
              </li>
              <li>
                <button
                  className="dropdown-item"
                  data-bs-toggle="modal"
                  data-bs-target="#modalEditCatatan"
                  onClick={() => onEdit(note)}
                >
                  <i className="bi bi-pencil me-2"></i>Edit
                </button>
              </li>
              <li>
                <button className="dropdown-item" onClick={() => onTogglePin(note)}>
                  <i className={`bi ${isPinned ? 'bi-pin-angle' : 'bi-pin'} me-2`}></i>
                  {isPinned ? 'Lepas Sematan' : 'Sematkan'}
                </button>
              </li>
              <li>
                <button className="dropdown-item" onClick={() => onArchive(note)}>
                  <i className="bi bi-archive me-2"></i>Arsipkan
                </button>
              </li>
              <li><hr className="dropdown-divider" /></li>
              <li>
                <button
                  className="dropdown-item text-danger"
                  data-bs-toggle="modal"
                  data-bs-target="#modalHapusCatatan"
                  onClick={() => onDelete(note)}
                >
                  <i className="bi bi-trash me-2"></i>Hapus
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Target Badge */}
        {note.target && (
          <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill small mb-2 d-inline-block">
            <i className="bi bi-bullseye me-1"></i>
            {note.target.title}
          </span>
        )}

        {/* Title */}
        <h6 className="fw-bold mb-2 text-dark">
          {note.title || 'Tanpa Judul'}
        </h6>

        {/* Body Preview */}
        <p className="note-body-preview text-muted mb-2">
          {note.body.length > 100 ? note.body.substring(0, 100) + '...' : note.body}
        </p>

        {/* Timestamp */}
        <small className="text-muted">
          <i className="bi bi-clock me-1"></i>
          Diperbarui {formatDate(note.updated_at)}
        </small>
      </div>
    </div>
  )
}

// ============================================================================
// Modal Components
// ============================================================================

interface NoteFormModalProps {
  formData: NoteRequest
  setFormData: React.Dispatch<React.SetStateAction<NoteRequest>>
  targetOptions: TargetOption[]
  targetOptionsLoading: boolean
  onSubmit: (e: React.FormEvent) => void
  isSaving: boolean
  modalId: string
  title: string
}

const NoteFormModal: React.FC<NoteFormModalProps> = ({
  formData,
  setFormData,
  targetOptions,
  targetOptionsLoading,
  onSubmit,
  isSaving,
  modalId,
  title,
}) => {
  // Transform target options for react-select
  const selectOptions = targetOptions.map((target) => ({
    value: target.id,
    label: target.title,
  }))

  // Current selected value
  const selectedTarget = formData.target_id
    ? selectOptions.find((opt) => opt.value === formData.target_id) || null
    : null

  return (
    <div className="modal fade" id={modalId} tabIndex={-1} aria-hidden="true">
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow rounded-4">
          <div className="modal-header border-0 pb-0">
            <h5 className="modal-title fw-bold">{title}</h5>
            <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <form onSubmit={onSubmit}>
            <div className="modal-body p-4">
              <div className="mb-3">
                <label className="form-label fw-medium small">Judul (Opsional)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Judul catatan..."
                  value={formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value || null })}
                />
              </div>
              <div className="mb-3">
                <label className="form-label fw-medium small">Isi Catatan</label>
                <textarea
                  className="form-control"
                  rows={5}
                  placeholder="Tulis catatan Anda di sini..."
                  value={formData.body}
                  onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label fw-medium small">Terikat Target (Opsional)</label>
                <Select
                  className="basic-select"
                  classNamePrefix="select"
                  options={selectOptions}
                  value={selectedTarget}
                  onChange={(selected) =>
                    setFormData({ ...formData, target_id: selected ? selected.value : null })
                  }
                  isLoading={targetOptionsLoading}
                  placeholder="Pilih target..."
                  isClearable
                  noOptionsMessage={() => 'Tidak ada target'}
                  styles={{
                    control: (base) => ({
                      ...base,
                      borderRadius: '0.375rem',
                      borderColor: '#dee2e6',
                      '&:hover': {
                        borderColor: '#86b7fe',
                      },
                      '&:focus-within': {
                        borderColor: '#86b7fe',
                        boxShadow: '0 0 0 0.25rem rgba(11, 88, 208, 0.25)',
                      },
                    }),
                  }}
                />
              </div>
              <div className="mb-4">
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="sematkanCheckbox"
                    checked={formData.is_pinned || false}
                    onChange={(e) => setFormData({ ...formData, is_pinned: e.target.checked })}
                  />
                  <label className="form-check-label small text-muted" htmlFor="sematkanCheckbox">
                    <i className="bi bi-pin me-1"></i>Sematkan di atas
                  </label>
                </div>
              </div>
            </div>
            <div className="modal-footer border-0 pt-0">
              <button type="button" className="btn btn-light" data-bs-dismiss="modal">
                Batal
              </button>
              <button type="submit" className="btn btn-primary" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    Menyimpan...
                  </>
                ) : (
                  modalId === 'modalTambahCatatan' ? 'Simpan Catatan' : 'Simpan Perubahan'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

interface ViewNoteModalProps {
  note: Note | null
  onEdit: (note: Note) => void
}

const ViewNoteModal: React.FC<ViewNoteModalProps> = ({ note, onEdit }) => {
  const handleEdit = () => {
    if (!note) return
    onEdit(note)
    // Close current modal
    const modal = document.getElementById('modalLihatCatatan')
    if (modal) {
      const bsModal = window.bootstrap?.Modal.getInstance(modal)
      bsModal?.hide()
      setTimeout(() => cleanupBackdrop(), 150)
    }
  }

  return (
    <div className="modal fade" id="modalLihatCatatan" tabIndex={-1} aria-hidden="true">
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow rounded-4">
          <div className="modal-header border-0">
            <h5 className="modal-title fw-bold">{note?.title || 'Tanpa Judul'}</h5>
            <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          {note && (
            <>
              <div className="modal-body">
                <div className="mb-3">
                  {note.is_pinned && (
                    <span className="badge bg-warning bg-opacity-25 text-warning border border-warning border-opacity-50 rounded-pill small me-2">
                      <i className="bi bi-pin me-1"></i>Tersemat
                    </span>
                  )}
                  {note.target && (
                    <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill small">
                      <i className="bi bi-bullseye me-1"></i>
                      {note.target.title}
                    </span>
                  )}
                </div>
                <div className="text-muted lh-lg" style={{ whiteSpace: 'pre-wrap' }}>
                  {note.body}
                </div>
                <hr />
                <small className="text-muted">
                  <i className="bi bi-clock me-1"></i>
                  Terakhir diperbarui: {formatDate(note.updated_at)}
                </small>
              </div>
              <div className="modal-footer border-0 pt-0">
                <button type="button" className="btn btn-light fw-medium" data-bs-dismiss="modal">
                  Tutup
                </button>
                <button
                  type="button"
                  className="btn btn-primary fw-medium"
                  data-bs-toggle="modal"
                  data-bs-target="#modalEditCatatan"
                  onClick={handleEdit}
                >
                  <i className="bi bi-pencil me-1"></i>Edit
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

interface HapusNoteModalProps {
  note: Note | null
  onConfirm: () => void
  isSaving: boolean
  onCancel: () => void
}

const HapusNoteModal: React.FC<HapusNoteModalProps> = ({ note, onConfirm, isSaving, onCancel }) => (
  <div className="modal fade" id="modalHapusCatatan" tabIndex={-1} aria-hidden="true">
    <div className="modal-dialog modal-dialog-centered modal-sm">
      <div className="modal-content border-0 shadow rounded-4 text-center p-3">
        <div className="modal-body">
          <div className="text-danger mb-3">
            <i className="bi bi-trash3" style={{ fontSize: '3rem' }}></i>
          </div>
          <h5 className="fw-bold mb-2">Hapus Catatan?</h5>
          <p className="text-muted small mb-4">
            {note ? `"${note.title || 'Tanpa Judul'}" akan dihapus.` : ''} Tindakan ini tidak dapat dibatalkan.
          </p>
          <div className="d-flex gap-2 justify-content-center">
            <button
              type="button"
              className="btn btn-light fw-medium px-4"
              data-bs-dismiss="modal"
              onClick={() => {
                onCancel()
                cleanupBackdrop()
              }}
            >
              Batal
            </button>
            <button type="button" className="btn btn-danger fw-medium px-4" onClick={onConfirm} disabled={isSaving}>
              {isSaving ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Menghapus...
                </>
              ) : (
                'Hapus'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
)

interface ArchiveModalProps {
  archivedNotes: Note[]
  isLoading: boolean
  hasMore: boolean
  onUnarchive: (note: Note) => void
  onLoadMore: () => void
}

const ArchiveModal: React.FC<ArchiveModalProps> = ({
  archivedNotes,
  isLoading,
  hasMore,
  onUnarchive,
  onLoadMore
}) => (
  <div className="modal fade" id="modalArchive" tabIndex={-1} aria-hidden="true">
    <div className="modal-dialog modal-dialog-centered modal-lg">
      <div className="modal-content border-0 shadow rounded-4">
        <div className="modal-header border-0 pb-0">
          <h5 className="modal-title fw-bold">
            <i className="bi bi-archive me-2"></i>
            Catatan Diarsipkan
          </h5>
          <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div className="modal-body p-4">
          {isLoading && archivedNotes.length === 0 ? (
            <div className="text-center py-4">
              <div className="spinner-border text-primary mb-3" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="text-muted mb-0">Memuat...</p>
            </div>
          ) : archivedNotes.length === 0 ? (
            <div className="text-center py-5">
              <div className="text-muted mb-3">
                <i className="bi bi-inbox" style={{ fontSize: '4rem' }}></i>
              </div>
              <h6 className="text-muted">Tidak ada catatan diarsipkan</h6>
              <p className="text-muted small">Catatan yang diarsipkan akan muncul di sini</p>
            </div>
          ) : (
            <>
              <div className="list-group">
                {archivedNotes.map((note) => (
                  <div key={note.id} className="list-group-item d-flex justify-content-between align-items-center border-0 border-bottom px-0">
                    <div>
                      <h6 className="mb-1 text-decoration-line-through text-muted">{note.title || 'Tanpa Judul'}</h6>
                      <small className="text-muted">
                        Diarsipkan {formatDate(note.updated_at)}
                        {note.target && (
                          <span className="ms-2">
                            <span className="badge bg-secondary bg-opacity-25 text-secondary rounded-pill small">
                              {note.target.title}
                            </span>
                          </span>
                        )}
                      </small>
                    </div>
                    <button
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => onUnarchive(note)}
                    >
                      <i className="bi bi-arrow-counterclockwise me-1"></i>
                      Kembalikan
                    </button>
                  </div>
                ))}
              </div>

              {/* Load More Button */}
              {hasMore && (
                <div className="text-center mt-3">
                  <button
                    className="btn btn-outline-primary btn-sm"
                    onClick={onLoadMore}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Memuat...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-arrow-down me-1"></i>
                        Muat Lebih
                      </>
                    )}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  </div>
)

// ============================================================================
// Main Component
// ============================================================================

export default function NotesPage() {
  const [pinnedNotes, setPinnedNotes] = useState<Note[]>([])
  const [unpinnedNotes, setUnpinnedNotes] = useState<Note[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Pagination state
  const [unpinnedPage, setUnpinnedPage] = useState(1)
  const [unpinnedHasMore, setUnpinnedHasMore] = useState(true)
  const [unpinnedTotal, setUnpinnedTotal] = useState(0)

  // Target options for dropdown
  const [targetOptions, setTargetOptions] = useState<TargetOption[]>([])
  const [targetOptionsLoading, setTargetOptionsLoading] = useState(false)

  // Form states
  const [formData, setFormData] = useState<NoteRequest>({
    title: null,
    body: '',
    target_id: null,
    is_pinned: false,
  })
  const [viewingNote, setViewingNote] = useState<Note | null>(null)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [deletingNote, setDeletingNote] = useState<Note | null>(null)

  // Archive modal state
  const [archivedNotes, setArchivedNotes] = useState<Note[]>([])
  const [isLoadingArchive, setIsLoadingArchive] = useState(false)
  const [archivedPage, setArchivedPage] = useState(1)
  const [archivedHasMore, setArchivedHasMore] = useState(true)

  // Initial load
  useEffect(() => {
    document.title = 'NextTask | Catatan'
    setUnpinnedPage(1)
    fetchNotes(1)
    fetchTargetOptions()
  }, [])

  // Fetch notes (both pinned and unpinned with pagination)
  const fetchNotes = async (pageNum: number = 1) => {
    if (pageNum === 1) {
      setIsLoading(true)
    } else {
      setIsLoadingMore(true)
    }
    setError('')

    try {
      // Fetch both pinned and unpinned notes in parallel
      const [pinnedResponse, unpinnedResponse] = await Promise.all([
        noteService.getNotes(true, pageNum),
        noteService.getNotes(false, pageNum),
      ])

      if (pageNum === 1) {
        setPinnedNotes(pinnedResponse.data)
        setUnpinnedNotes(unpinnedResponse.data)
      } else {
        setPinnedNotes((prev) => [...prev, ...pinnedResponse.data])
        setUnpinnedNotes((prev) => [...prev, ...unpinnedResponse.data])
      }

      // Update pagination
      setUnpinnedPage(pageNum)
      setUnpinnedHasMore(unpinnedResponse.pagination ? pageNum < unpinnedResponse.pagination.last_page : false)
      setUnpinnedTotal(unpinnedResponse.pagination?.total || 0)
    } catch (err: unknown) {
      const errorMsg = (err as { message?: string })?.message || 'Gagal memuat catatan'
      setError(pageNum === 1 ? errorMsg : 'Gagal memuat lebih banyak')
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsLoading(false)
      setIsLoadingMore(false)
    }
  }

  // Silent fetch for background sync (no loading state)
  const fetchNotesSilent = async () => {
    try {
      const [pinnedResponse, unpinnedResponse] = await Promise.all([
        noteService.getNotes(true, 1),
        noteService.getNotes(false, 1),
      ])

      // Update state with fresh data
      setPinnedNotes(pinnedResponse.data)
      setUnpinnedNotes(unpinnedResponse.data)
      setUnpinnedHasMore(unpinnedResponse.pagination ? 1 < unpinnedResponse.pagination.last_page : false)
      setUnpinnedTotal(unpinnedResponse.pagination?.total || 0)
    } catch {
      // Silent fail - don't show error
    }
  }

  // Handle load more for unpinned notes
  const handleLoadMoreUnpinned = () => {
    const nextPage = unpinnedPage + 1
    setUnpinnedPage(nextPage)
    fetchNotes(nextPage)
  }

  // Fetch target options
  const fetchTargetOptions = async () => {
    setTargetOptionsLoading(true)
    try {
      const response = await targetService.getTargetOptions()
      setTargetOptions(response.data)
    } catch (err) {
      // Silent fail - dropdown will just show empty options
      console.error('Failed to fetch target options:', err)
    } finally {
      setTargetOptionsLoading(false)
    }
  }

  // Handle create note
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    try {
      const response = await noteService.createNote({
        title: formData.title || null,
        body: formData.body,
        target_id: formData.target_id || undefined,
        is_pinned: formData.is_pinned,
      })

      // Optimistic update
      if (response.data.is_pinned) {
        setPinnedNotes((prev) => [response.data, ...prev])
      } else {
        setUnpinnedNotes((prev) => [response.data, ...prev])
      }

      // Reset form dan close modal
      resetForm()
      closeModal('modalTambahCatatan')
      cleanupBackdrop()
      showToast.noteCreated()

      // Silent fetch di background untuk sinkronisasi
      fetchNotesSilent()
    } catch (err: unknown) {
      closeModal('modalTambahCatatan')
      cleanupBackdrop()
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsSaving(false)
    }
  }

  // Handle edit note
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingNote) return

    setIsSaving(true)

    try {
      const response = await noteService.updateNote(editingNote.id, {
        title: formData.title || null,
        body: formData.body,
        target_id: formData.target_id || undefined,
        is_pinned: formData.is_pinned,
      })

      // Optimistic update - remove dari kedua list, lalu add ke yang sesuai
      setPinnedNotes((prev) => prev.filter((n) => n.id !== editingNote.id))
      setUnpinnedNotes((prev) => prev.filter((n) => n.id !== editingNote.id))

      if (response.data.is_pinned) {
        setPinnedNotes((prev) => [response.data, ...prev])
      } else {
        setUnpinnedNotes((prev) => [response.data, ...prev])
      }

      // Reset form dan close modal
      resetForm()
      closeModal('modalEditCatatan')
      cleanupBackdrop()
      showToast.noteUpdated()

      // Silent fetch di background untuk sinkronisasi
      fetchNotesSilent()
    } catch (err: unknown) {
      closeModal('modalEditCatatan')
      cleanupBackdrop()
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsSaving(false)
    }
  }

  // Handle toggle pin
  const handleTogglePin = async (note: Note) => {
    try {
      const response = await noteService.togglePin(note.id)

      // Optimistic update - remove dari kedua list, lalu add ke yang sesuai
      setPinnedNotes((prev) => prev.filter((n) => n.id !== note.id))
      setUnpinnedNotes((prev) => prev.filter((n) => n.id !== note.id))

      if (response.data.is_pinned) {
        setPinnedNotes((prev) => [response.data, ...prev])
      } else {
        setUnpinnedNotes((prev) => [response.data, ...prev])
      }

      note.is_pinned ? showToast.noteUnpinned() : showToast.notePinned()

      // Silent fetch di background untuk sinkronisasi
      fetchNotesSilent()
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    }
  }

  // Handle delete
  const handleDelete = async () => {
    if (!deletingNote) return

    setIsSaving(true)

    try {
      await noteService.deleteNote(deletingNote.id)

      // Optimistic update
      setPinnedNotes((prev) => prev.filter((n) => n.id !== deletingNote.id))
      setUnpinnedNotes((prev) => prev.filter((n) => n.id !== deletingNote.id))

      setDeletingNote(null)
      closeModal('modalHapusCatatan')
      cleanupBackdrop()
      showToast.noteDeleted()

      // Silent fetch di background untuk sinkronisasi
      fetchNotesSilent()
    } catch (err: unknown) {
      closeModal('modalHapusCatatan')
      cleanupBackdrop()
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsSaving(false)
    }
  }

  // Fetch archived notes
  const fetchArchivedNotes = async (page: number = 1) => {
    if (page === 1) {
      setIsLoadingArchive(true)
    }

    try {
      const response = await noteService.getArchivedNotes(page)

      if (page === 1) {
        setArchivedNotes(response.data)
      } else {
        setArchivedNotes((prev) => [...prev, ...response.data])
      }

      // Update pagination
      if (response.pagination) {
        setArchivedPage(page)
        setArchivedHasMore(page < response.pagination.last_page)
      } else {
        setArchivedHasMore(false)
      }
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsLoadingArchive(false)
    }
  }

  // Load more archived notes
  const loadMoreArchived = () => {
    if (!isLoadingArchive && archivedHasMore) {
      fetchArchivedNotes(archivedPage + 1)
    }
  }

  // Open archive modal
  const openArchiveModal = () => {
    setArchivedPage(1)
    setArchivedHasMore(true)
    fetchArchivedNotes(1)
  }

  // Handle archive
  const handleArchive = async (note: Note) => {
    try {
      await noteService.archiveNote(note.id)

      // Remove from current list
      setPinnedNotes((prev) => prev.filter((n) => n.id !== note.id))
      setUnpinnedNotes((prev) => prev.filter((n) => n.id !== note.id))

      // Update total
      setUnpinnedTotal((prev) => Math.max(0, prev - 1))

      showToast.noteArchived()

      // Silent fetch untuk sinkronisasi
      fetchNotesSilent()
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    }
  }

  // Handle unarchive
  const handleUnarchive = async (note: Note) => {
    try {
      const response = await noteService.unarchiveNote(note.id)

      // Remove from archived list
      setArchivedNotes((prev) => prev.filter((n) => n.id !== note.id))

      // Add to unpinned list
      setUnpinnedNotes((prev) => [response.data, ...prev])

      // Update total
      setUnpinnedTotal((prev) => prev + 1)

      showToast.noteUnarchived()
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    }
  }

  // Open view modal
  const openViewModal = (note: Note) => {
    setViewingNote(note)
  }

  // Open edit modal
  const openEditModal = (note: Note) => {
    setEditingNote(note)
    setFormData({
      title: note.title,
      body: note.body,
      target_id: note.target_id,
      is_pinned: note.is_pinned,
    })
  }

  // Open delete modal
  const openDeleteModal = (note: Note) => {
    setDeletingNote(note)
  }

  // Reset form
  const resetForm = () => {
    setFormData({
      title: null,
      body: '',
      target_id: null,
      is_pinned: false,
    })
    setEditingNote(null)
  }

  // Loading state
  if (isLoading) {
    return (
      <MainLayout title="Manajemen Catatan">
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
          <div className="text-center">
            <div className="spinner-border text-primary mb-3" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-muted">Memuat catatan...</p>
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout title="Manajemen Catatan">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 mt-3">
        <div>
          <h4 className="fw-bold mb-1">Daftar Catatan</h4>
          <p className="text-muted small mb-0">Simpan catatan penting dan ide Anda.</p>
        </div>
        <div className="d-flex gap-2">
          <button
            className="btn btn-outline-secondary fw-medium"
            data-bs-toggle="modal"
            data-bs-target="#modalArchive"
            onClick={openArchiveModal}
          >
            <i className="bi bi-archive me-1"></i>
            <span className="d-none d-sm-inline">Arsip</span>
          </button>
          <button
            className="btn btn-primary fw-medium shadow-sm"
            data-bs-toggle="modal"
            data-bs-target="#modalTambahCatatan"
            onClick={resetForm}
          >
            <i className="bi bi-plus-lg me-1"></i>
            <span className="d-none d-sm-inline">Tambah Catatan</span>
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="alert alert-danger mb-4">
          <i className="bi bi-exclamation-circle me-2"></i>
          {error}
          <button className="btn btn-sm btn-outline-danger ms-3" onClick={fetchNotes}>
            Coba Lagi
          </button>
        </div>
      )}

      {/* Pinned Notes Section */}
      {pinnedNotes.length > 0 && (
        <div className="pinned-section rounded-4 p-3 mb-4">
          <h6 className="fw-bold text-warning mb-3">
            <i className="bi bi-pin-angle-fill me-2"></i>Catatan Tersemat
          </h6>
          <div className="row g-3">
            {pinnedNotes.map((note) => (
              <div key={note.id} className="col-12 col-md-6 col-lg-4">
                <NoteCard
                  note={note}
                  onView={openViewModal}
                  onEdit={openEditModal}
                  onDelete={openDeleteModal}
                  onTogglePin={handleTogglePin}
                  onArchive={handleArchive}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All Notes Section */}
      <div className="mb-3">
        <h6 className="fw-bold text-secondary">
          <i className="bi bi-folder2 me-2"></i>Semua Catatan
          {unpinnedTotal > 0 && (
            <span className="badge bg-secondary bg-opacity-25 text-secondary ms-2 rounded-pill">
              {unpinnedTotal}
            </span>
          )}
        </h6>
      </div>

      {unpinnedNotes.length === 0 && pinnedNotes.length === 0 ? (
        <div className="text-center py-5">
          <div className="text-muted mb-3">
            <i className="bi bi-sticky" style={{ fontSize: '4rem' }}></i>
          </div>
          <h6 className="text-muted">Belum ada catatan</h6>
          <p className="text-muted small">Klik "Tambah Catatan" untuk membuat yang pertama</p>
        </div>
      ) : unpinnedNotes.length === 0 ? (
        <div className="text-center py-4 text-muted">
          <p className="mb-0 small">Semua catatan sudah disematkan</p>
        </div>
      ) : (
        <>
          <div className="row g-3">
            {unpinnedNotes.map((note) => (
              <div key={note.id} className="col-12 col-md-6 col-lg-4">
                <NoteCard
                  note={note}
                  onView={openViewModal}
                  onEdit={openEditModal}
                  onDelete={openDeleteModal}
                  onTogglePin={handleTogglePin}
                  onArchive={handleArchive}
                />
              </div>
            ))}
          </div>

          {/* Load More Button */}
          {unpinnedHasMore && (
            <div className="text-center mt-4 pb-4">
              <button
                className="btn btn-outline-primary"
                onClick={handleLoadMoreUnpinned}
                disabled={isLoadingMore}
              >
                {isLoadingMore ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    Memuat...
                  </>
                ) : (
                  <>
                    <i className="bi bi-arrow-down me-1"></i>
                    Muat Lebih
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal Tambah Catatan */}
      <NoteFormModal
        formData={formData}
        setFormData={setFormData}
        targetOptions={targetOptions}
        targetOptionsLoading={targetOptionsLoading}
        onSubmit={handleCreate}
        isSaving={isSaving}
        modalId="modalTambahCatatan"
        title="Tambah Catatan Baru"
      />

      {/* Modal Edit Catatan */}
      <NoteFormModal
        formData={formData}
        setFormData={setFormData}
        targetOptions={targetOptions}
        targetOptionsLoading={targetOptionsLoading}
        onSubmit={handleEdit}
        isSaving={isSaving}
        modalId="modalEditCatatan"
        title="Edit Catatan"
      />

      {/* Modal Lihat Catatan */}
      <ViewNoteModal note={viewingNote} onEdit={openEditModal} />

      {/* Modal Hapus Catatan */}
      <HapusNoteModal
        note={deletingNote}
        onConfirm={handleDelete}
        isSaving={isSaving}
        onCancel={() => setDeletingNote(null)}
      />

      {/* Modal Arsip */}
      <ArchiveModal
        archivedNotes={archivedNotes}
        isLoading={isLoadingArchive}
        hasMore={archivedHasMore}
        onUnarchive={handleUnarchive}
        onLoadMore={loadMoreArchived}
      />
    </MainLayout>
  )
}
