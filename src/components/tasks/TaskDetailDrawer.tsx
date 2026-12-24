import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import Drawer from '../ui/Drawer'
import Button from '../ui/Button'
import { taskService } from '../../services/task'
import type { Task } from '../../types/task'
import {
  getTaskStatusLabel,
  TASK_STATUS_LABELS,
  type TaskStatus,
} from '../../constants/status'
import { getApiError } from '../../utils/apiError'
import { formatLongDate, formatRelativeTime, isOverdue } from '../../utils/date'

interface TaskDetailDrawerProps {
  task: Task
  onClose: () => void
  onUpdated: (task: Task) => void
  onEdit: (task: Task) => void
  onArchive: (task: Task) => void
  onDelete: (task: Task) => void
}

const STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'done']

export default function TaskDetailDrawer({
  task,
  onClose,
  onUpdated,
  onEdit,
  onArchive,
  onDelete,
}: TaskDetailDrawerProps) {
  const [fresh, setFresh] = useState<Task | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [isSavingStatus, setIsSavingStatus] = useState(false)

  useEffect(() => {
    let cancelled = false

    // Ditunda satu tick agar pemuatan detail tidak memicu cascading render.
    const timer = window.setTimeout(() => {
      const load = async () => {
        try {
          const response = await taskService.getTask(task.id)
          if (cancelled) return
          setFresh(response.data)
          setLoadError('')
        } catch (err) {
          if (cancelled) return
          setLoadError(getApiError(err, 'Data mungkin belum terbaru.'))
        } finally {
          if (!cancelled) setIsLoading(false)
        }
      }

      void load()
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [task.id, reloadToken])

  const view = fresh ?? task
  const overdue = view.status !== 'done' && isOverdue(view.due_date)

  const handleStatus = async (next: TaskStatus) => {
    if (next === view.status || isSavingStatus) return

    const previous = view
    setIsSavingStatus(true)
    setFresh({ ...view, status: next })
    onUpdated({ ...view, status: next })

    try {
      const response = await taskService.updateStatus(task.id, { status: next })
      const updated: Task = {
        ...view,
        ...response.data,
        target: response.data.target ?? view.target,
      }
      setFresh(updated)
      onUpdated(updated)
      toast.success('Status tugas diperbarui.')
    } catch (err) {
      setFresh(previous)
      onUpdated(previous)
      toast.error(getApiError(err, 'Status belum tersimpan. Coba lagi.'))
    } finally {
      setIsSavingStatus(false)
    }
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title={view.title}
      description={`Tugas · ${getTaskStatusLabel(view.status)}`}
      footer={
        <div className="nt-task-detail__actions">
          <Button
            variant="ghost"
            className="nt-task-detail__delete"
            icon="bi-trash"
            onClick={() => onDelete(view)}
          >
            Hapus
          </Button>
          <div className="nt-task-detail__actions-end">
            {view.status === 'done' ? (
              <Button variant="ghost" icon="bi-archive" onClick={() => onArchive(view)}>
                Arsipkan
              </Button>
            ) : null}
            <Button variant="secondary" icon="bi-pencil" onClick={() => onEdit(view)}>
              Edit
            </Button>
          </div>
        </div>
      }
    >
      <span className="nt-sr-only" role="status">
        {isLoading ? 'Memuat detail terbaru…' : ''}
      </span>

      {loadError ? (
        <div className="nt-alert nt-alert--info nt-task-detail__alert" role="status">
          <i className="bi bi-info-circle" aria-hidden="true" />
          <span>
            Data mungkin belum terbaru.
            {loadError !== 'Data mungkin belum terbaru.' ? ` ${loadError}` : ''}
          </span>
          <button
            type="button"
            className="nt-link-btn"
            onClick={() => {
              setIsLoading(true)
              setLoadError('')
              setReloadToken((current) => current + 1)
            }}
          >
            Coba lagi
          </button>
        </div>
      ) : null}

      <div className="nt-task-detail__status">
        <span className="nt-task-detail__label">Status</span>
        <div className="nt-segmented" role="group" aria-label="Ubah status tugas">
          {STATUS_ORDER.map((value) => (
            <button
              key={value}
              type="button"
              className={`nt-segmented__item${view.status === value ? ' is-active' : ''}`}
              aria-pressed={view.status === value}
              disabled={isSavingStatus}
              onClick={() => {
                void handleStatus(value)
              }}
            >
              <span
                className={`nt-task-status__dot nt-task-status__dot--${value}`}
                aria-hidden="true"
              />
              {TASK_STATUS_LABELS[value]}
            </button>
          ))}
        </div>
      </div>

      <dl className="nt-detail__list">
        <div className="nt-detail__row">
          <dt>Target</dt>
          <dd>
            {view.target ? (
              <span className="nt-task-detail__target">
                <i className="bi bi-bullseye" aria-hidden="true" />
                {view.target.title}
              </span>
            ) : (
              'Tanpa target'
            )}
          </dd>
        </div>
        <div className="nt-detail__row">
          <dt>Jatuh tempo</dt>
          <dd className={overdue ? 'nt-task-detail__overdue' : undefined}>
            {view.due_date ? formatLongDate(view.due_date) : 'Tanpa tenggat'}
          </dd>
        </div>
        <div className="nt-detail__row">
          <dt>Dibuat</dt>
          <dd>{formatLongDate(view.created_at)}</dd>
        </div>
        <div className="nt-detail__row">
          <dt>Diperbarui</dt>
          <dd>{formatRelativeTime(view.updated_at)}</dd>
        </div>
      </dl>
    </Drawer>
  )
}
