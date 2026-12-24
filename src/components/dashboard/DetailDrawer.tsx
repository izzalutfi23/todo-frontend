import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Drawer from '../ui/Drawer'
import Button from '../ui/Button'
import Skeleton from '../ui/Skeleton'
import { taskService } from '../../services/task'
import { noteService } from '../../services/note'
import { targetService } from '../../services/target'
import { getApiError } from '../../utils/apiError'
import { formatDueDate, formatLongDate, formatRelativeTime, isOverdue } from '../../utils/date'
import {
  getTargetStatusLabel,
  getTaskStatusLabel,
  TARGET_STATUS_TONE,
  TASK_STATUS_TONE,
} from '../../constants/status'
import type {
  Note as DashboardNote,
  Target as DashboardTarget,
  Task as DashboardTask,
} from '../../types/dashboard'
import type { Note as FullNote } from '../../types/note'
import type { Target as FullTarget } from '../../types/target'
import type { Task as FullTask } from '../../types/task'

export type DashboardDetail =
  | { type: 'task'; task: DashboardTask }
  | { type: 'note'; note: DashboardNote }
  | { type: 'target'; target: DashboardTarget }

interface DetailDrawerProps {
  detail: DashboardDetail
  onClose: () => void
}

const PAGE_COPY: Record<DashboardDetail['type'], { page: string; path: string; label: string }> = {
  task: { page: 'Tugas', path: '/tasks', label: 'Buka halaman Tugas' },
  note: { page: 'Catatan', path: '/notes', label: 'Buka halaman Catatan' },
  target: { page: 'Target', path: '/target', label: 'Buka halaman Target' },
}

export default function DetailDrawer({ detail, onClose }: DetailDrawerProps) {
  const [fullTask, setFullTask] = useState<FullTask | null>(null)
  const [fullNote, setFullNote] = useState<FullNote | null>(null)
  const [fullTarget, setFullTarget] = useState<FullTarget | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    const timer = window.setTimeout(() => {
      const load = async () => {
        try {
          if (detail.type === 'task') {
            const response = await taskService.getTask(detail.task.id)
            if (!cancelled) setFullTask(response.data)
          } else if (detail.type === 'note') {
            const response = await noteService.getNote(detail.note.id)
            if (!cancelled) setFullNote(response.data)
          } else {
            const response = await targetService.getTarget(detail.target.id)
            if (!cancelled) setFullTarget(response.data)
          }

          if (!cancelled) setLoadError('')
        } catch (error) {
          if (!cancelled) {
            setLoadError(getApiError(error, 'Data mungkin belum terbaru.'))
          }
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
  }, [detail, attempt])

  const retry = () => {
    setIsLoading(true)
    setLoadError('')
    setAttempt((current) => current + 1)
  }

  const title =
    detail.type === 'task'
      ? fullTask?.title || detail.task.title
      : detail.type === 'note'
        ? fullNote?.title || detail.note.title || 'Tanpa judul'
        : fullTarget?.title || detail.target.title

  const description =
    detail.type === 'task'
      ? 'Detail tugas'
      : detail.type === 'note'
        ? 'Detail catatan'
        : 'Detail target'

  const copy = PAGE_COPY[detail.type]

  return (
    <Drawer
      open
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          <Link to={copy.path} className="nt-btn nt-btn--primary">
            <i className="bi bi-arrow-up-right" aria-hidden="true" />
            {copy.label}
          </Link>
        </>
      }
    >
      {detail.type === 'task' ? (
        <TaskDetail fallback={detail.task} fresh={fullTask} isLoading={isLoading} />
      ) : null}

      {detail.type === 'note' ? (
        <NoteDetail fallback={detail.note} fresh={fullNote} isLoading={isLoading} />
      ) : null}

      {detail.type === 'target' ? (
        <TargetDetail fallback={detail.target} fresh={fullTarget} isLoading={isLoading} />
      ) : null}

      {loadError ? (
        <div className="nt-detail__notice" role="status">
          <div className="nt-alert nt-alert--info">
            <i className="bi bi-info-circle" aria-hidden="true" />
            <span>
              Data mungkin belum terbaru.
              {loadError && loadError !== 'Data mungkin belum terbaru.'
                ? ` ${loadError}`
                : ''}
            </span>
          </div>
          <button type="button" className="nt-btn nt-btn--secondary nt-btn--sm" onClick={retry}>
            <i className="bi bi-arrow-clockwise" aria-hidden="true" />
            Coba lagi
          </button>
        </div>
      ) : null}
    </Drawer>
  )
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="nt-detail__row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function LoadingLines() {
  return (
    <div className="nt-detail__loading" aria-hidden="true">
      <Skeleton width="100%" height="12px" />
      <Skeleton width="82%" height="12px" />
    </div>
  )
}

function TaskDetail({
  fallback,
  fresh,
  isLoading,
}: {
  fallback: DashboardTask
  fresh: FullTask | null
  isLoading: boolean
}) {
  const task = fresh ?? fallback
  const overdue = task.status !== 'done' && isOverdue(task.due_date)

  return (
    <div className="nt-detail">
      <div className="nt-detail__chips">
        <span className={`nt-badge nt-badge--${TASK_STATUS_TONE[task.status]}`}>
          {getTaskStatusLabel(task.status)}
        </span>
        {task.target ? (
          <span className="nt-badge nt-badge--neutral">
            <i className="bi bi-bullseye" aria-hidden="true" />
            {task.target.title}
          </span>
        ) : (
          <span className="nt-badge nt-badge--neutral">Tanpa target</span>
        )}
      </div>

      <dl className="nt-detail__list">
        <DetailRow label="Jatuh tempo">
          <span className={overdue ? 'nt-detail__danger' : undefined}>
            {formatDueDate(task.due_date) || '—'}
          </span>
        </DetailRow>
        <DetailRow label="Terakhir diperbarui">
          {formatRelativeTime(task.updated_at) || '—'}
        </DetailRow>
        <DetailRow label="Dibuat">{formatLongDate(task.created_at) || '—'}</DetailRow>
      </dl>

      {isLoading ? <LoadingLines /> : null}
    </div>
  )
}

function NoteDetail({
  fallback,
  fresh,
  isLoading,
}: {
  fallback: DashboardNote
  fresh: FullNote | null
  isLoading: boolean
}) {
  return (
    <div className="nt-detail">
      <div className="nt-detail__chips">
        <span className="nt-badge nt-badge--amber">
          <i className="bi bi-pin-angle-fill" aria-hidden="true" />
          Disematkan
        </span>
        {fresh?.target ? (
          <span className="nt-badge nt-badge--neutral">{fresh.target.title}</span>
        ) : null}
      </div>

      {fresh?.body ? (
        <p className="nt-detail__body">{fresh.body}</p>
      ) : isLoading ? (
        <div className="nt-detail__body">
          <LoadingLines />
        </div>
      ) : (
        <p className="nt-detail__body nt-detail__body--muted">
          Isi catatan tidak tersedia di ringkasan. Buka halaman Catatan untuk membaca
          selengkapnya.
        </p>
      )}

      <dl className="nt-detail__list">
        <DetailRow label="Terakhir diperbarui">
          {formatRelativeTime(fresh?.updated_at || fallback.updated_at) || '—'}
        </DetailRow>
      </dl>
    </div>
  )
}

function TargetDetail({
  fallback,
  fresh,
  isLoading,
}: {
  fallback: DashboardTarget
  fresh: FullTarget | null
  isLoading: boolean
}) {
  const progress = Math.min(100, Math.max(0, fallback.progress))
  const status = fresh?.status

  return (
    <div className="nt-detail">
      <div className="nt-detail__chips">
        {status ? (
          <span className={`nt-badge nt-badge--${TARGET_STATUS_TONE[status]}`}>
            {getTargetStatusLabel(status)}
          </span>
        ) : null}
        <span className="nt-badge nt-badge--neutral">
          {fallback.completed_tasks}/{fallback.total_tasks} tugas
        </span>
      </div>

      <div className="nt-detail__progress-head">
        <span>Progres</span>
        <strong className="nt-tabular">{progress}%</strong>
      </div>
      <div
        className="nt-dash-progress"
        role="progressbar"
        aria-label={`Progres ${fallback.title}`}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span
          className={`nt-dash-progress__fill${progress >= 100 ? ' is-done' : ''}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {fresh?.description ? <p className="nt-detail__body">{fresh.description}</p> : null}

      <dl className="nt-detail__list">
        <DetailRow label="Deadline">
          {formatDueDate(fallback.deadline) || '—'}
        </DetailRow>
        {fresh?.start_date ? (
          <DetailRow label="Mulai">{formatLongDate(fresh.start_date) || '—'}</DetailRow>
        ) : null}
        <DetailRow label="Tugas selesai">
          {fallback.completed_tasks} dari {fallback.total_tasks}
        </DetailRow>
      </dl>

      {isLoading ? <LoadingLines /> : null}
    </div>
  )
}
