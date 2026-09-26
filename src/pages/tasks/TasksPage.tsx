import { useEffect, useState } from 'react'
import Select from 'react-select'
import MainLayout from '../../components/layout/MainLayout'
import { taskService } from '../../services/task'
import { targetService } from '../../services/target'
import type { Task, TaskRequest } from '../../types/task'
import { showToast } from '../../utils/toast'

type TaskStatus = Task['status']

interface TargetOption {
  id: number
  title: string
}

const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; icon: string }> = {
  todo: { label: 'Akan Datang (Todo)', color: 'secondary', icon: 'bi-circle' },
  in_progress: { label: 'Sedang Dikerjakan', color: 'primary', icon: 'bi-clock-history' },
  done: { label: 'Selesai', color: 'success', icon: 'bi-check-circle-fill' },
}

const formatDate = (dateString: string): string => {
  const date = new Date(dateString)
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const isOverdue = (dueDate: string): boolean => {
  if (!dueDate) return false
  
  const due = new Date(dueDate)
  due.setHours(0, 0, 0, 0)

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return due < today
}

const getStatusBadgeClass = (status: TaskStatus): string => {
  const classes: Record<TaskStatus, string> = {
    todo: 'bg-secondary',
    in_progress: 'bg-primary',
    done: 'bg-success',
  }
  return classes[status]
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
// Components
// ============================================================================

interface TaskCardProps {
  task: Task
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onStatusChange: (task: Task, newStatus: TaskStatus) => void
  onArchive: (task: Task) => void
}

const TaskCard: React.FC<TaskCardProps> = ({ task, onEdit, onDelete, onStatusChange, onArchive }) => {
  const isDone = task.status === 'done'
  const overdue = !isDone && isOverdue(task.due_date)

  return (
    <div className={`card border-0 shadow-sm rounded-4 mb-3 task-card ${isDone ? 'bg-light' : ''}`}>
      <div className="card-body p-3">
        {/* Header: Target Badge + Dropdown */}
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div className="d-flex flex-column gap-1">
            {/* Target Badge - hanya tampil jika ada target */}
            {task.target && (
              <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill small d-inline-block" style={{ width: 'fit-content' }}>
                {task.target.title}
              </span>
            )}
            {/* Title */}
            <h6 className={`fw-bold mb-0 text-dark ${isDone ? 'text-decoration-line-through text-muted' : ''}`}>
              {task.title}
            </h6>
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
              {task.status === 'todo' && (
                <li>
                  <button className="dropdown-item" onClick={() => onStatusChange(task, 'in_progress')}>
                    <i className="bi bi-arrow-right-circle me-2"></i>Mulai Dikerjakan
                  </button>
                </li>
              )}
              {task.status === 'in_progress' && (
                <li>
                  <button className="dropdown-item" onClick={() => onStatusChange(task, 'done')}>
                    <i className="bi bi-check-circle me-2"></i>Tandai Selesai
                  </button>
                </li>
              )}
              {task.status === 'done' && (
                <li>
                  <button className="dropdown-item" onClick={() => onStatusChange(task, 'todo')}>
                    <i className="bi bi-arrow-counterclockwise me-2"></i>Batal Selesai
                  </button>
                </li>
              )}
              <li>
                <button
                  className="dropdown-item"
                  data-bs-toggle="modal"
                  data-bs-target="#modalEditTask"
                  onClick={() => onEdit(task)}
                >
                  <i className="bi bi-pencil me-2"></i>Edit
                </button>
              </li>
              {task.status === 'done' && (
                <li>
                  <button className="dropdown-item" onClick={() => onArchive(task)}>
                    <i className="bi bi-archive me-2"></i>Archive
                  </button>
                </li>
              )}
              <li><hr className="dropdown-divider" /></li>
              <li>
                <button
                  className="dropdown-item text-danger"
                  data-bs-toggle="modal"
                  data-bs-target="#modalHapusTask"
                  onClick={() => onDelete(task)}
                >
                  <i className="bi bi-trash me-2"></i>Hapus
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Due Date */}
        <div
          className={`d-flex align-items-center mt-2 ${overdue ? 'text-danger fw-medium' : 'text-muted'}`}
          style={{ fontSize: '0.75rem' }}
        >
          {isDone ? (
            <>
              <i className="bi bi-calendar-check me-1"></i>
              Diselesaikan {formatDate(task.updated_at)}
            </>
          ) : overdue ? (
            <>
              <i className="bi bi-exclamation-circle me-1"></i>
              Terlambat, {formatDate(task.due_date)}
            </>
          ) : (
            <>
              <i className="bi bi-calendar me-1"></i>
              {formatDate(task.due_date)}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

interface KanbanColumnProps {
  status: TaskStatus
  tasks: Task[]
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onStatusChange: (task: Task, newStatus: TaskStatus) => void
  onArchive: (task: Task) => void
}

const KanbanColumn: React.FC<KanbanColumnProps> = ({
  status,
  tasks,
  onEdit,
  onDelete,
  onStatusChange,
  onArchive,
}) => {
  const config = STATUS_CONFIG[status]
  const filteredTasks = tasks.filter((task) => task.status === status)
  const taskCount = filteredTasks.length

  return (
    <div className="col-12 col-lg-4">
      <div className="kanban-column">
        {/* Column Header */}
        <div className="d-flex justify-content-between align-items-center mb-3 px-1">
          <h6 className={`fw-bold mb-0 text-${config.color}`}>
            <i className={`bi ${config.icon} me-2`}></i>
            {config.label}
          </h6>
          <span className={`badge ${getStatusBadgeClass(status)} rounded-pill`}>
            {taskCount}
          </span>
        </div>

        {/* Task Cards */}
        {filteredTasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onEdit={onEdit}
            onDelete={onDelete}
            onStatusChange={onStatusChange}
            onArchive={onArchive}
          />
        ))}

        {/* Empty State */}
        {taskCount === 0 && (
          <div className="text-center text-muted py-4">
            <i className="bi bi-inbox" style={{ fontSize: '2rem' }}></i>
            <p className="mb-0 mt-2 small">Tidak ada tugas</p>
          </div>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Modal Components
// ============================================================================

interface TaskFormModalProps {
  formData: TaskRequest
  setFormData: React.Dispatch<React.SetStateAction<TaskRequest>>
  targetOptions: TargetOption[]
  targetOptionsLoading: boolean
  onSubmit: (e: React.FormEvent) => void
  isSaving: boolean
  modalId: string
  title: string
}

const TaskFormModal: React.FC<TaskFormModalProps> = ({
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
                <label className="form-label fw-medium small">Judul Tugas</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Apa yang perlu dikerjakan?"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label fw-medium small">Terakit Target (Opsional)</label>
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
              <div className="row g-3 mb-4">
                <div className="col-6">
                  <label className="form-label fw-medium small">Jatuh Tempo</label>
                  <input
                    type="date"
                    className="form-control"
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  />
                </div>
                <div className="col-6">
                  <label className="form-label fw-medium small">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as TaskStatus })}
                  >
                    <option value="todo">Todo</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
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
                  modalId === 'modalTambahTask' ? 'Simpan Tugas' : 'Simpan Perubahan'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

interface ArchiveModalProps {
  archivedTasks: Task[]
  isLoading: boolean
  hasMore: boolean
  onUnarchive: (task: Task) => void
  onLoadMore: () => void
}

const ArchiveModal: React.FC<ArchiveModalProps> = ({
  archivedTasks,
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
            Tugas Diarsipkan
          </h5>
          <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div className="modal-body p-4">
          {isLoading && archivedTasks.length === 0 ? (
            <div className="text-center py-4">
              <div className="spinner-border text-primary mb-3" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="text-muted mb-0">Memuat...</p>
            </div>
          ) : archivedTasks.length === 0 ? (
            <div className="text-center py-5">
              <div className="text-muted mb-3">
                <i className="bi bi-inbox" style={{ fontSize: '4rem' }}></i>
              </div>
              <h6 className="text-muted">Tidak ada tugas diarsipkan</h6>
              <p className="text-muted small">Tugas yang diarsipkan akan muncul di sini</p>
            </div>
          ) : (
            <>
              <div className="list-group">
                {archivedTasks.map((task) => (
                  <div key={task.id} className="list-group-item d-flex justify-content-between align-items-center border-0 border-bottom px-0">
                    <div>
                      <h6 className="mb-1 text-decoration-line-through text-muted">{task.title}</h6>
                      <small className="text-muted">
                        Diarsipkan {formatDate(task.updated_at)}
                        {task.target && (
                          <span className="ms-2">
                            <span className="badge bg-secondary bg-opacity-25 text-secondary rounded-pill small">
                              {task.target.title}
                            </span>
                          </span>
                        )}
                      </small>
                    </div>
                    <button
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => onUnarchive(task)}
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

interface HapusTaskModalProps {
  task: Task | null
  onConfirm: () => void
  isSaving: boolean
  onCancel: () => void
}

const HapusTaskModal: React.FC<HapusTaskModalProps> = ({ task, onConfirm, isSaving, onCancel }) => (
  <div className="modal fade" id="modalHapusTask" tabIndex={-1} aria-hidden="true">
    <div className="modal-dialog modal-dialog-centered modal-sm">
      <div className="modal-content border-0 shadow rounded-4 text-center p-3">
        <div className="modal-body">
          <div className="text-danger mb-3">
            <i className="bi bi-trash3" style={{ fontSize: '3rem' }}></i>
          </div>
          <h5 className="fw-bold mb-2">Hapus Tugas?</h5>
          <p className="text-muted small mb-4">
            {task ? `"${task.title}" akan dihapus.` : ''} Tindakan ini tidak dapat dibatalkan.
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

// ============================================================================
// Main Component
// ============================================================================

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Archive modal state
  const [archivedTasks, setArchivedTasks] = useState<Task[]>([])
  const [isLoadingArchive, setIsLoadingArchive] = useState(false)
  const [archivedPage, setArchivedPage] = useState(1)
  const [archivedHasMore, setArchivedHasMore] = useState(true)

  // Target options for dropdown
  const [targetOptions, setTargetOptions] = useState<TargetOption[]>([])
  const [targetOptionsLoading, setTargetOptionsLoading] = useState(false)

  // Form states
  const [formData, setFormData] = useState<TaskRequest>({
    title: '',
    target_id: null,
    status: 'todo',
    due_date: '',
  })
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)

  // Initial load
  useEffect(() => {
    document.title = 'NextTask | Tugas'
    fetchTasks()
    fetchTargetOptions()
  }, [])

  // Fetch tasks
  const fetchTasks = async () => {
    setIsLoading(true)
    setError('')

    try {
      const response = await taskService.getTasks()
      setTasks(response.data)
    } catch (err: unknown) {
      const errorMsg = (err as { message?: string })?.message || 'Gagal memuat tugas'
      setError(errorMsg)
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch target options
  const fetchTargetOptions = async () => {
    setTargetOptionsLoading(true)
    try {
      const response = await targetService.getTargetOptions()
      setTargetOptions(response.data)
    } catch (err: unknown) {
      // Silent fail - dropdown will just show empty options
      console.error('Failed to fetch target options:', err)
    } finally {
      setTargetOptionsLoading(false)
    }
  }

  // Handle create task
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    try {
      const response = await taskService.createTask({
        title: formData.title,
        target_id: formData.target_id || undefined,
        status: formData.status,
        due_date: formData.due_date || undefined,
      })

      // Attach target info from options if selected
      if (response.data.target_id) {
        const targetInfo = targetOptions.find(t => t.id === response.data.target_id)
        if (targetInfo) {
          response.data.target = { id: targetInfo.id, title: targetInfo.title }
        }
      }

      // Optimistic update - prepend new task
      setTasks((prev) => [response.data, ...prev])

      resetForm()
      closeModal('modalTambahTask')
      showToast.taskCreated()
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsSaving(false)
    }
  }

  // Handle edit task
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTask) return

    setIsSaving(true)

    try {
      const response = await taskService.updateTask(editingTask.id, {
        title: formData.title,
        target_id: formData.target_id,
        status: formData.status,
        due_date: formData.due_date || undefined,
      })

      // Attach target info from options if selected
      if (response.data.target_id) {
        const targetInfo = targetOptions.find(t => t.id === response.data.target_id)
        if (targetInfo) {
          response.data.target = { id: targetInfo.id, title: targetInfo.title }
        }
      } else {
        response.data.target = null
      }

      // Optimistic update
      setTasks((prev) => prev.map((t) => (t.id === editingTask.id ? response.data : t)))

      resetForm()
      closeModal('modalEditTask')
      showToast.taskUpdated()
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsSaving(false)
    }
  }

  // Handle status change
  const handleStatusChange = async (task: Task, newStatus: TaskStatus) => {
    try {
      const response = await taskService.updateStatus(task.id, { status: newStatus })

      // Preserve target info - backend might not return it
      if (!response.data.target && task.target) {
        response.data.target = task.target
      }

      // Optimistic update
      setTasks((prev) => prev.map((t) => (t.id === task.id ? response.data : t)))

      showToast.taskStatusChanged()
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    }
  }

  // Fetch archived tasks for modal
  const fetchArchivedTasks = async (page: number = 1) => {
    if (page === 1) {
      setIsLoadingArchive(true)
    }

    try {
      const response = await taskService.getArchivedTasks(page)

      if (page === 1) {
        setArchivedTasks(response.data)
      } else {
        setArchivedTasks((prev) => [...prev, ...response.data])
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

  // Load more archived tasks
  const loadMoreArchived = () => {
    if (!isLoadingArchive && archivedHasMore) {
      fetchArchivedTasks(archivedPage + 1)
    }
  }

  // Open archive modal
  const openArchiveModal = () => {
    // Reset pagination and fetch first page
    setArchivedPage(1)
    setArchivedHasMore(true)
    fetchArchivedTasks(1)
  }

  // Handle archive task
  const handleArchive = async (task: Task) => {
    try {
      await taskService.archiveTask(task.id)

      // Remove from list
      setTasks((prev) => prev.filter((t) => t.id !== task.id))

      showToast.taskArchived()
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    }
  }

  // Handle unarchive task
  const handleUnarchive = async (task: Task) => {
    try {
      const response = await taskService.unarchiveTask(task.id)

      // Remove from archived list
      setArchivedTasks(prev => prev.filter(t => t.id !== task.id))

      // Add back to main tasks with restored status
      setTasks(prev => [...prev, response.data])

      showToast.taskUnarchived()
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    }
  }

  // Handle delete
  const handleDelete = async () => {
    if (!deletingTask) return

    setIsSaving(true)

    try {
      await taskService.deleteTask(deletingTask.id)

      // Remove from list
      setTasks((prev) => prev.filter((t) => t.id !== deletingTask.id))

      setDeletingTask(null)
      closeModal('modalHapusTask')
      showToast.taskDeleted()
    } catch (err: unknown) {
      showToast.fromResponse(err as { status: boolean; message?: string; data?: unknown })
    } finally {
      setIsSaving(false)
    }
  }

  // Open edit modal
  const openEditModal = (task: Task) => {
    setEditingTask(task)
    setFormData({
      title: task.title,
      target_id: task.target_id,
      status: task.status,
      due_date: task.due_date ? task.due_date.split('T')[0] : '',
    })
  }

  // Open delete modal
  const openDeleteModal = (task: Task) => {
    setDeletingTask(task)
  }

  // Reset form
  const resetForm = () => {
    setFormData({
      title: '',
      target_id: null,
      status: 'todo',
      due_date: '',
    })
    setEditingTask(null)
  }

  // Loading state
  if (isLoading) {
    return (
      <MainLayout title="Manajemen Tugas">
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
          <div className="text-center">
            <div className="spinner-border text-primary mb-3" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-muted">Memuat tugas...</p>
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout title="Manajemen Tugas">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 mt-3">
        <div>
          <h4 className="fw-bold mb-1">Daftar Tugas</h4>
          <p className="text-muted small mb-0">Pantau dan selesaikan tugas harian Anda.</p>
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
            data-bs-target="#modalTambahTask"
            onClick={resetForm}
          >
            <i className="bi bi-plus-lg me-1"></i>
            <span className="d-none d-sm-inline">Tambah Tugas</span>
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="alert alert-danger mb-4">
          <i className="bi bi-exclamation-circle me-2"></i>
          {error}
          <button className="btn btn-sm btn-outline-danger ms-3" onClick={fetchTasks}>
            Coba Lagi
          </button>
        </div>
      )}

      {/* Kanban Board */}
      <div className="row g-4 pb-4">
        {(['todo', 'in_progress', 'done'] as TaskStatus[]).map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            tasks={tasks}
            onEdit={openEditModal}
            onDelete={openDeleteModal}
            onStatusChange={handleStatusChange}
            onArchive={handleArchive}
          />
        ))}
      </div>

      {/* Modal Tambah Task */}
      <TaskFormModal
        formData={formData}
        setFormData={setFormData}
        targetOptions={targetOptions}
        targetOptionsLoading={targetOptionsLoading}
        onSubmit={handleCreate}
        isSaving={isSaving}
        modalId="modalTambahTask"
        title="Tambah Tugas Baru"
      />

      {/* Modal Edit Task */}
      <TaskFormModal
        formData={formData}
        setFormData={setFormData}
        targetOptions={targetOptions}
        targetOptionsLoading={targetOptionsLoading}
        onSubmit={handleEdit}
        isSaving={isSaving}
        modalId="modalEditTask"
        title="Edit Tugas"
      />

      {/* Modal Arsip */}
      <ArchiveModal
        archivedTasks={archivedTasks}
        isLoading={isLoadingArchive}
        hasMore={archivedHasMore}
        onUnarchive={handleUnarchive}
        onLoadMore={loadMoreArchived}
      />

      {/* Modal Hapus Task */}
      <HapusTaskModal
        task={deletingTask}
        onConfirm={handleDelete}
        isSaving={isSaving}
        onCancel={() => setDeletingTask(null)}
      />
    </MainLayout>
  )
}
