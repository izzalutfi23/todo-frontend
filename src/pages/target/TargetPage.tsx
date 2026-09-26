import { useEffect, useState } from 'react'
import MainLayout from '../../components/layout/MainLayout'
import { targetService } from '../../services/target'
import type { Target } from '../../types/target'
import { showToast } from '../../utils/toast'

const formatDate = (dateString: string | null): string | null => {
  if (!dateString) return null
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
// Target Card Component
// ============================================================================

interface TargetCardProps {
  target: Target
  onEdit: (target: Target) => void
  onDelete: (target: Target) => void
  onArchive: (target: Target) => void
}

const TargetCard: React.FC<TargetCardProps> = ({ target, onEdit, onDelete, onArchive }) => {
  const getStatusBadge = () => {
    switch (target.status) {
      case 'done':
        return { class: 'bg-success text-white', text: 'Done' }
      case 'in_progress':
        return { class: 'bg-primary', text: 'In Progress' }
      default:
        return { class: 'bg-warning text-dark', text: 'Pending' }
    }
  }

  const statusBadge = getStatusBadge()

  return (
    <div className="card border-0 shadow-sm target-card h-100">
      <div className="card-body p-4">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <span className={`badge fw-medium rounded-pill px-3 py-2 ${statusBadge.class}`}>
            {statusBadge.text}
          </span>

          {/* Dropdown Menu */}
          <div className="dropdown">
            <button
              className="btn btn-sm text-muted p-0"
              type="button"
              data-bs-toggle="dropdown"
            >
              <i className="bi bi-three-dots-vertical"></i>
            </button>
            <ul className="dropdown-menu dropdown-menu-end shadow-sm border-0 small">
              <li>
                <button
                  className="dropdown-item"
                  data-bs-toggle="modal"
                  data-bs-target="#modalEditTarget"
                  onClick={() => onEdit(target)}
                >
                  <i className="bi bi-pencil me-2"></i>Edit
                </button>
              </li>
              <li>
                <button className="dropdown-item" onClick={() => onArchive(target)}>
                  <i className="bi bi-archive me-2"></i>Arsipkan
                </button>
              </li>
              <li><hr className="dropdown-divider" /></li>
              <li>
                <button
                  className="dropdown-item text-danger"
                  data-bs-toggle="modal"
                  data-bs-target="#modalHapusTarget"
                  onClick={() => onDelete(target)}
                >
                  <i className="bi bi-trash me-2"></i>Hapus
                </button>
              </li>
            </ul>
          </div>
        </div>

        <h5 className="fw-bold mt-3 mb-2 text-dark">{target.title}</h5>
        <p className="text-muted small mb-4">{target.description || 'Tidak ada deskripsi'}</p>

        <div className="d-flex justify-content-between align-items-center mt-auto pt-3 border-top">
          <div className="small text-muted">
            {target.start_date && target.deadline ? (
              <>
                <i className="bi bi-calendar-event me-1"></i>
                {formatDate(target.start_date)} - {formatDate(target.deadline)}
              </>
            ) : target.start_date ? (
              <>
                <i className="bi bi-calendar-event me-1"></i>
                Mulai: {formatDate(target.start_date)}
              </>
            ) : target.deadline ? (
              <>
                <i className="bi bi-calendar-check me-1"></i>
                Deadline: {formatDate(target.deadline)}
              </>
            ) : (
              <span className="text-muted">Tidak ada deadline</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Archive Modal Component
// ============================================================================

interface ArchiveModalProps {
  archivedTargets: Target[]
  isLoading: boolean
  hasMore: boolean
  onUnarchive: (target: Target) => void
  onLoadMore: () => void
}

const ArchiveModal: React.FC<ArchiveModalProps> = ({
  archivedTargets,
  isLoading,
  hasMore,
  onUnarchive,
  onLoadMore,
}) => (
  <div className="modal fade" id="modalArchive" tabIndex={-1} aria-hidden="true">
    <div className="modal-dialog modal-dialog-centered modal-lg">
      <div className="modal-content border-0 shadow rounded-4">
        <div className="modal-header border-0 pb-0">
          <h5 className="modal-title fw-bold">
            <i className="bi bi-archive me-2"></i>
            Target Diarsipkan
          </h5>
          <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div className="modal-body p-4">
          {isLoading && archivedTargets.length === 0 ? (
            <div className="text-center py-4">
              <div className="spinner-border text-primary mb-3" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="text-muted mb-0">Memuat...</p>
            </div>
          ) : archivedTargets.length === 0 ? (
            <div className="text-center py-5">
              <div className="text-muted mb-3">
                <i className="bi bi-inbox" style={{ fontSize: '4rem' }}></i>
              </div>
              <h6 className="text-muted">Tidak ada target diarsipkan</h6>
              <p className="text-muted small">Target yang diarsipkan akan muncul di sini</p>
            </div>
          ) : (
            <>
              <div className="list-group">
                {archivedTargets.map((target) => (
                  <div
                    key={target.id}
                    className="list-group-item d-flex justify-content-between align-items-center border-0 border-bottom px-0"
                  >
                    <div>
                      <h6 className="mb-1 text-decoration-line-through text-muted">{target.title}</h6>
                      <small className="text-muted">
                        Diarsipkan {formatDate(target.updated_at)}
                      </small>
                    </div>
                    <button className="btn btn-sm btn-outline-primary" onClick={() => onUnarchive(target)}>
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

export default function TargetPage() {
  const [targets, setTargets] = useState<Target[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Pagination state
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [total, setTotal] = useState(0)

  // Archive modal state
  const [archivedTargets, setArchivedTargets] = useState<Target[]>([])
  const [isLoadingArchive, setIsLoadingArchive] = useState(false)
  const [archivedPage, setArchivedPage] = useState(1)
  const [archivedHasMore, setArchivedHasMore] = useState(true)

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_date: '',
    deadline: '',
    status: 'pending' as Target['status'],
  })
  const [editingTarget, setEditingTarget] = useState<Target | null>(null)
  const [deletingTarget, setDeletingTarget] = useState<Target | null>(null)

  // Initial load
  useEffect(() => {
    document.title = 'NextTask | Target'
    setPage(1)
    fetchTargets(1)
  }, [])

  // Fetch targets
  const fetchTargets = async (pageNum: number = 1) => {
    if (pageNum === 1) {
      setIsLoading(true)
    } else {
      setIsLoadingMore(true)
    }
    setError('')

    try {
      const response = await targetService.getTargets(pageNum)

      if (pageNum === 1) {
        setTargets(response.data)
      } else {
        setTargets((prev) => [...prev, ...response.data])
      }

      setPage(pageNum)
      setHasMore(response.pagination ? pageNum < response.pagination.last_page : false)
      setTotal(response.pagination?.total || 0)
    } catch (err: unknown) {
      const errorMsg = (err as { message?: string })?.message || 'Gagal memuat target'
      setError(errorMsg)
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsLoading(false)
      setIsLoadingMore(false)
    }
  }

  // Silent fetch for background sync (no loading state)
  const fetchTargetsSilent = async () => {
    try {
      const response = await targetService.getTargets(1)
      setTargets(response.data)
      setPage(1)
      setHasMore(response.pagination ? 1 < response.pagination.last_page : false)
      setTotal(response.pagination?.total || 0)
    } catch {
      // Silent fail
    }
  }

  // Handle load more
  const handleLoadMore = () => {
    if (!isLoadingMore && hasMore) {
      fetchTargets(page + 1)
    }
  }

  // Fetch archived targets
  const fetchArchivedTargets = async (pageNum: number = 1) => {
    if (pageNum === 1) {
      setIsLoadingArchive(true)
    }

    try {
      const response = await targetService.getArchivedTargets(pageNum)

      if (pageNum === 1) {
        setArchivedTargets(response.data)
      } else {
        setArchivedTargets((prev) => [...prev, ...response.data])
      }

      setArchivedPage(pageNum)
      setArchivedHasMore(response.pagination ? pageNum < response.pagination.last_page : false)
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsLoadingArchive(false)
    }
  }

  // Load more archived
  const loadMoreArchived = () => {
    if (!isLoadingArchive && archivedHasMore) {
      fetchArchivedTargets(archivedPage + 1)
    }
  }

  // Open archive modal
  const openArchiveModal = () => {
    setArchivedPage(1)
    setArchivedHasMore(true)
    fetchArchivedTargets(1)
  }

  // Handle create target
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    try {
      const response = await targetService.createTarget({
        title: formData.title,
        description: formData.description || undefined,
        start_date: formData.start_date || undefined,
        deadline: formData.deadline || undefined,
        status: formData.status,
      })

      // Optimistic update - prepend (silent fetch akan handle pagination)
      setTargets((prev) => [response.data, ...prev])
      setTotal((prev) => prev + 1)

      resetForm()
      closeModal('modalTambahTarget')
      cleanupBackdrop()
      showToast.targetCreated()

      // Silent fetch untuk sinkronisasi
      fetchTargetsSilent()
    } catch (err: unknown) {
      closeModal('modalTambahTarget')
      cleanupBackdrop()
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsSaving(false)
    }
  }

  // Handle edit target
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTarget) return

    setIsSaving(true)

    try {
      const response = await targetService.updateTarget(editingTarget.id, {
        title: formData.title,
        description: formData.description || undefined,
        start_date: formData.start_date || undefined,
        deadline: formData.deadline || undefined,
        status: formData.status,
      })

      // Optimistic update
      setTargets((prev) => prev.map((t) => (t.id === editingTarget.id ? response.data : t)))

      resetForm()
      closeModal('modalEditTarget')
      cleanupBackdrop()
      showToast.targetUpdated()

      // Silent fetch untuk sinkronisasi
      fetchTargetsSilent()
    } catch (err: unknown) {
      closeModal('modalEditTarget')
      cleanupBackdrop()
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsSaving(false)
    }
  }

  // Handle archive
  const handleArchive = async (target: Target) => {
    try {
      await targetService.archiveTarget(target.id)

      // Optimistic update
      setTargets((prev) => prev.filter((t) => t.id !== target.id))
      setTotal((prev) => Math.max(0, prev - 1))

      showToast.targetArchived()

      // Silent fetch untuk sinkronisasi
      fetchTargetsSilent()
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    }
  }

  // Handle unarchive
  const handleUnarchive = async (target: Target) => {
    try {
      const response = await targetService.unarchiveTarget(target.id)

      // Remove from archived list
      setArchivedTargets((prev) => prev.filter((t) => t.id !== target.id))

      // Add to targets list
      setTargets((prev) => [response.data, ...prev])
      setTotal((prev) => prev + 1)

      showToast.targetUnarchived()

      // Silent fetch untuk sinkronisasi
      fetchTargetsSilent()
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    }
  }

  // Handle delete
  const handleDelete = async () => {
    if (!deletingTarget) return

    setIsSaving(true)

    try {
      await targetService.deleteTarget(deletingTarget.id)

      // Optimistic update
      const remainingTargets = targets.filter((t) => t.id !== deletingTarget.id)
      setTargets(remainingTargets)
      setTotal((prev) => Math.max(0, prev - 1))

      setDeletingTarget(null)
      closeModal('modalHapusTarget')
      cleanupBackdrop()
      showToast.targetDeleted()

      // Silent fetch untuk sinkronisasi (otomatis fill ke 9 items)
      fetchTargetsSilent()
    } catch (err: unknown) {
      closeModal('modalHapusTarget')
      cleanupBackdrop()
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsSaving(false)
    }
  }

  // Open edit modal
  const openEditModal = (target: Target) => {
    setEditingTarget(target)
    setFormData({
      title: target.title,
      description: target.description || '',
      start_date: target.start_date ? target.start_date.split('T')[0] : '',
      deadline: target.deadline ? target.deadline.split('T')[0] : '',
      status: target.status,
    })
  }

  // Open delete modal
  const openDeleteModal = (target: Target) => {
    setDeletingTarget(target)
  }

  // Reset form
  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      start_date: '',
      deadline: '',
      status: 'pending',
    })
    setEditingTarget(null)
  }

  // Loading state
  if (isLoading) {
    return (
      <MainLayout title="Manajemen Target">
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
          <div className="text-center">
            <div className="spinner-border text-primary mb-3" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-muted">Memuat target...</p>
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout title="Manajemen Target">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 mt-3">
        <div>
          <h4 className="fw-bold mb-1">Daftar Target</h4>
          <p className="text-muted small mb-0">Kelola tujuan dan proyek besar Anda.</p>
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
            data-bs-target="#modalTambahTarget"
            onClick={resetForm}
          >
            <i className="bi bi-plus-lg me-1"></i>
            <span className="d-none d-sm-inline">Tambah Target</span>
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="alert alert-danger mb-4">
          <i className="bi bi-exclamation-circle me-2"></i>
          {error}
          <button className="btn btn-sm btn-outline-danger ms-3" onClick={() => fetchTargets(1)}>
            Coba Lagi
          </button>
        </div>
      )}

      {/* Targets Section */}
      <div className="mb-3">
        <h6 className="fw-bold text-secondary">
          <i className="bi bi-bullseye me-2"></i>Semua Target
          {total > 0 && (
            <span className="badge bg-secondary bg-opacity-25 text-secondary ms-2 rounded-pill">
              {total}
            </span>
          )}
        </h6>
      </div>

      {targets.length === 0 ? (
        <div className="text-center py-5">
          <div className="text-muted mb-3">
            <i className="bi bi-bullseye" style={{ fontSize: '4rem' }}></i>
          </div>
          <h6 className="text-muted">Belum ada target</h6>
          <p className="text-muted small">Klik "Tambah Target" untuk membuat yang pertama.</p>
        </div>
      ) : (
        <>
          <div className="row g-4 pb-4">
            {targets.map((target) => (
              <div key={target.id} className="col-12 col-md-6 col-xl-4">
                <TargetCard
                  target={target}
                  onEdit={openEditModal}
                  onDelete={openDeleteModal}
                  onArchive={handleArchive}
                />
              </div>
            ))}
          </div>

          {/* Load More Button */}
          {hasMore && (
            <div className="text-center mt-4 pb-4">
              <button
                className="btn btn-outline-primary"
                onClick={handleLoadMore}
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

      {/* Modal Tambah Target */}
      <div className="modal fade" id="modalTambahTarget" tabIndex={-1} aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow rounded-4">
            <div className="modal-header border-0 pb-0">
              <h5 className="modal-title fw-bold">Tambah Target Baru</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body p-4">
                <div className="mb-3">
                  <label className="form-label fw-medium small">Judul Target</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Masukkan judul target"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-medium small">Deskripsi</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Jelaskan detail target ini"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  ></textarea>
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-6">
                    <label className="form-label fw-medium small">Tanggal Mulai</label>
                    <input
                      type="date"
                      className="form-control"
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-medium small">Deadline</label>
                    <input
                      type="date"
                      className="form-control"
                      value={formData.deadline}
                      onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                    />
                  </div>
                </div>
                <div className="mb-4">
                  <label className="form-label fw-medium small">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value as Target['status'] })
                    }
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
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
                    'Simpan Target'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Modal Edit Target */}
      <div className="modal fade" id="modalEditTarget" tabIndex={-1} aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow rounded-4">
            <div className="modal-header border-0 pb-0">
              <h5 className="modal-title fw-bold">Edit Target</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body p-4">
                <div className="mb-3">
                  <label className="form-label fw-medium small">Judul Target</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Masukkan judul target"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-medium small">Deskripsi</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Jelaskan detail target ini"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  ></textarea>
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-6">
                    <label className="form-label fw-medium small">Tanggal Mulai</label>
                    <input
                      type="date"
                      className="form-control"
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-medium small">Deadline</label>
                    <input
                      type="date"
                      className="form-control"
                      value={formData.deadline}
                      onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                    />
                  </div>
                </div>
                <div className="mb-4">
                  <label className="form-label fw-medium small">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value as Target['status'] })
                    }
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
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
                    'Simpan Perubahan'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Modal Hapus Target */}
      <div className="modal fade" id="modalHapusTarget" tabIndex={-1} aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content border-0 shadow rounded-4 text-center p-3">
            <div className="modal-body">
              <div className="text-danger mb-3">
                <i className="bi bi-exclamation-circle" style={{ fontSize: '3rem' }}></i>
              </div>
              <h5 className="fw-bold mb-2">Hapus Target?</h5>
              <p className="text-muted small mb-4">
                {deletingTarget
                  ? `"${deletingTarget.title}" akan dihapus.`
                  : ''}{' '}
                Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="d-flex gap-2 justify-content-center">
                <button
                  type="button"
                  className="btn btn-light fw-medium px-4"
                  data-bs-dismiss="modal"
                  onClick={() => {
                    setDeletingTarget(null)
                    cleanupBackdrop()
                  }}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="btn btn-danger fw-medium px-4"
                  onClick={handleDelete}
                  disabled={isSaving}
                >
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

      {/* Modal Arsip */}
      <ArchiveModal
        archivedTargets={archivedTargets}
        isLoading={isLoadingArchive}
        hasMore={archivedHasMore}
        onUnarchive={handleUnarchive}
        onLoadMore={loadMoreArchived}
      />
    </MainLayout>
  )
}
