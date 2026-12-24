import { useEffect, useState } from 'react'
import Drawer from '../ui/Drawer'
import Button from '../ui/Button'
import Skeleton from '../ui/Skeleton'
import { targetService } from '../../services/target'
import type { Target } from '../../types/target'
import { getTargetStatusLabel, TARGET_STATUS_LABELS } from '../../constants/status'
import { getApiError } from '../../utils/apiError'
import { formatLongDate, formatRelativeTime } from '../../utils/date'
import { toast } from 'react-toastify'

interface TargetDetailDrawerProps {
  target: Target
  onClose: () => void
  onUpdated: (target: Target) => void
  onEdit: (target: Target) => void
  onArchive: (target: Target) => void
  onDelete: (target: Target) => void
}

const STATUS_ORDER = ['pending', 'in_progress', 'completed'] as const

export default function TargetDetailDrawer({
  target,
  onClose,
  onUpdated,
  onEdit,
  onArchive,
  onDelete,
}: TargetDetailDrawerProps) {
  const [fresh, setFresh] = useState<Target | null>(null)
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
          const response = await targetService.getTarget(target.id)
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
  }, [target.id, reloadToken])

  const view: Target = fresh ?? target

  const handleStatus = async (next: Target['status']) => {
    if (next === view.status || isSavingStatus) return

    const previous = view
    setIsSavingStatus(true)
    setFresh({ ...view, status: next })
    onUpdated({ ...target, status: next })

    try {
      const response = await targetService.updateStatus(target.id, { status: next })
      setFresh(response.data)
      onUpdated(response.data)
      toast.success('Status target diperbarui.')
    } catch (err) {
      setFresh(previous)
      onUpdated({ ...target, status: previous.status })
      toast.error(getApiError(err, 'Gagal mengubah status. Coba lagi.'))
    } finally {
      setIsSavingStatus(false)
    }
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title={view.title}
      description={`Target · ${getTargetStatusLabel(view.status)}`}
      footer={
        <div className="nt-target-detail__actions">
          <Button
            variant="ghost"
            className="nt-target-detail__delete"
            icon="bi-trash"
            onClick={() => onDelete(target)}
          >
            Hapus
          </Button>
          <div className="nt-target-detail__actions-end">
            <Button variant="ghost" icon="bi-archive" onClick={() => onArchive(target)}>
              Arsipkan
            </Button>
            <Button variant="secondary" icon="bi-pencil" onClick={() => onEdit(target)}>
              Edit
            </Button>
          </div>
        </div>
      }
    >
      {loadError ? (
        <div className="nt-alert nt-alert--info nt-target-detail__alert" role="status">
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

      <div className="nt-target-detail__status">
        <span className="nt-target-detail__label">Status</span>
        <div className="nt-segmented" role="group" aria-label="Ubah status target">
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
                className={`nt-target-status__dot nt-target-status__dot--${value}`}
                aria-hidden="true"
              />
              {TARGET_STATUS_LABELS[value]}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="nt-target-detail__loading" aria-hidden="true">
          <Skeleton width="100%" height="14px" radius="4px" />
          <Skeleton width="82%" height="14px" radius="4px" />
          <Skeleton width="60%" height="14px" radius="4px" />
        </div>
      ) : (
        <p className="nt-target-detail__description">
          {view.description || 'Belum ada deskripsi untuk target ini.'}
        </p>
      )}

      <dl className="nt-detail__list">
        <div className="nt-detail__row">
          <dt>Mulai</dt>
          <dd>{view.start_date ? formatLongDate(view.start_date) : 'Belum ditentukan'}</dd>
        </div>
        <div className="nt-detail__row">
          <dt>Tenggat</dt>
          <dd>{view.deadline ? formatLongDate(view.deadline) : 'Belum ditentukan'}</dd>
        </div>
        <div className="nt-detail__row">
          <dt>Diperbarui</dt>
          <dd>{formatRelativeTime(view.updated_at)}</dd>
        </div>
      </dl>
    </Drawer>
  )
}
