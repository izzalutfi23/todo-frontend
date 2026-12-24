import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import Drawer from '../ui/Drawer'
import Button from '../ui/Button'
import Skeleton from '../ui/Skeleton'
import EmptyState from '../ui/EmptyState'
import { targetService } from '../../services/target'
import type { Target } from '../../types/target'
import { getApiError } from '../../utils/apiError'
import { formatRelativeTime } from '../../utils/date'

interface ArchiveDrawerProps {
  onClose: () => void
  onUnarchived: (target: Target) => void
  onRearchived: (target: Target) => void
}

export default function ArchiveDrawer({
  onClose,
  onUnarchived,
  onRearchived,
}: ArchiveDrawerProps) {
  const [targets, setTargets] = useState<Target[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let cancelled = false

    const timer = window.setTimeout(() => {
      const load = async () => {
        try {
          const response = await targetService.getArchivedTargets(1)
          if (cancelled) return
          setTargets(response.data)
          setPage(1)
          setHasMore(response.pagination ? 1 < response.pagination.last_page : false)
          setTotal(response.pagination?.total ?? response.data.length)
          setError('')
        } catch (err) {
          if (cancelled) return
          setError(getApiError(err, 'Gagal memuat arsip. Coba lagi.'))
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
  }, [reloadToken])

  const loadMore = async () => {
    if (isLoadingMore || !hasMore) return
    setIsLoadingMore(true)

    try {
      const response = await targetService.getArchivedTargets(page + 1)
      setTargets((current) => [...current, ...response.data])
      setPage((current) => current + 1)
      setHasMore(response.pagination ? page + 1 < response.pagination.last_page : false)
      setTotal(response.pagination?.total ?? total)
    } catch (err) {
      toast.error(getApiError(err, 'Gagal memuat arsip. Coba lagi.'))
    } finally {
      setIsLoadingMore(false)
    }
  }

  const handleUndo = async (target: Target) => {
    try {
      await targetService.archiveTarget(target.id)
      setTargets((current) =>
        current.some((item) => item.id === target.id) ? current : [target, ...current],
      )
      setTotal((current) => current + 1)
      onRearchived(target)
      toast.success('Target diarsipkan kembali.')
    } catch (err) {
      toast.error(getApiError(err, 'Gagal mengurungkan. Coba lagi.'))
    }
  }

  const handleUnarchive = async (target: Target) => {
    try {
      const response = await targetService.unarchiveTarget(target.id)
      setTargets((current) => current.filter((item) => item.id !== target.id))
      setTotal((current) => Math.max(0, current - 1))
      onUnarchived(response.data)
      toast.success(
        <span>
          Target dikembalikan.{' '}
          <button
            type="button"
            className="nt-toast-action"
            onClick={() => {
              toast.dismiss()
              void handleUndo(response.data)
            }}
          >
            Urungkan
          </button>
        </span>,
        { autoClose: 6000 },
      )
    } catch (err) {
      toast.error(getApiError(err, 'Gagal mengembalikan target. Coba lagi.'))
    }
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title="Target diarsipkan"
      description={`${total} target tersimpan di arsip.`}
    >
      {error ? (
        <div className="nt-alert nt-alert--error nt-target-archive__alert" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true" />
          <span>{error}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setIsLoading(true)
              setError('')
              setReloadToken((current) => current + 1)
            }}
          >
            Coba lagi
          </Button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="nt-target-archive__loading" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} width="100%" height="54px" radius="8px" />
          ))}
        </div>
      ) : targets.length === 0 ? (
        <EmptyState
          icon="bi-archive"
          title="Arsip masih kosong."
          description="Target yang kamu arsipkan akan muncul di sini."
        />
      ) : (
        <div className="nt-target-archive__list">
          {targets.map((target) => (
            <div key={target.id} className="nt-target-archive__item">
              <div className="nt-target-archive__main">
                <p className="nt-target-archive__title">{target.title}</p>
                <p className="nt-target-archive__meta">
                  Diarsipkan {formatRelativeTime(target.updated_at)}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  void handleUnarchive(target)
                }}
              >
                Kembalikan
              </Button>
            </div>
          ))}

          {hasMore ? (
            <div className="nt-target-archive__more">
              <Button
                variant="ghost"
                size="sm"
                loading={isLoadingMore}
                loadingText="Memuat…"
                onClick={() => {
                  void loadMore()
                }}
              >
                Muat lebih
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </Drawer>
  )
}
