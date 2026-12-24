import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import Drawer from '../ui/Drawer'
import Button from '../ui/Button'
import Skeleton from '../ui/Skeleton'
import EmptyState from '../ui/EmptyState'
import { taskService } from '../../services/task'
import type { Task } from '../../types/task'
import { getApiError } from '../../utils/apiError'
import { formatRelativeTime } from '../../utils/date'

interface TaskArchiveDrawerProps {
  onClose: () => void
  onUnarchived: (task: Task) => void
  onRearchived: (task: Task) => void
}

export default function TaskArchiveDrawer({
  onClose,
  onUnarchived,
  onRearchived,
}: TaskArchiveDrawerProps) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [pendingId, setPendingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let cancelled = false

    const timer = window.setTimeout(() => {
      const load = async () => {
        try {
          const response = await taskService.getArchivedTasks(1)
          if (cancelled) return
          setTasks(response.data)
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
      const nextPage = page + 1
      const response = await taskService.getArchivedTasks(nextPage)
      setTasks((current) => {
        const known = new Set(current.map((item) => item.id))
        return [...current, ...response.data.filter((item) => !known.has(item.id))]
      })
      setPage(nextPage)
      setHasMore(response.pagination ? nextPage < response.pagination.last_page : false)
      setTotal(response.pagination?.total ?? total)
    } catch (err) {
      toast.error(getApiError(err, 'Gagal memuat arsip. Coba lagi.'))
    } finally {
      setIsLoadingMore(false)
    }
  }

  const handleUndo = async (task: Task) => {
    try {
      await taskService.archiveTask(task.id)
      setTasks((current) =>
        current.some((item) => item.id === task.id) ? current : [task, ...current],
      )
      setTotal((current) => current + 1)
      onRearchived(task)
      toast.success('Tugas diarsipkan kembali.')
    } catch (err) {
      toast.error(getApiError(err, 'Gagal mengurungkan. Coba lagi.'))
    }
  }

  const handleUnarchive = async (task: Task) => {
    if (pendingId !== null) return
    setPendingId(task.id)

    try {
      const response = await taskService.unarchiveTask(task.id)
      const restored: Task = {
        ...task,
        ...response.data,
        target: response.data.target ?? task.target,
      }
      setTasks((current) => current.filter((item) => item.id !== task.id))
      setTotal((current) => Math.max(0, current - 1))
      onUnarchived(restored)
      toast.success(
        <span>
          Tugas dikembalikan.{' '}
          <button
            type="button"
            className="nt-toast-action"
            onClick={() => {
              toast.dismiss()
              void handleUndo(restored)
            }}
          >
            Urungkan
          </button>
        </span>,
        { autoClose: 6000 },
      )
    } catch (err) {
      toast.error(getApiError(err, 'Gagal mengembalikan tugas. Coba lagi.'))
    } finally {
      setPendingId(null)
    }
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title="Tugas diarsipkan"
      description={`${total} tugas tersimpan di arsip.`}
    >
      {error ? (
        <div className="nt-alert nt-alert--error nt-tasks-archive__alert" role="alert">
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
        <div className="nt-tasks-archive__loading" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} width="100%" height="54px" radius="8px" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon="bi-archive"
          title="Arsip masih kosong."
          description="Tugas selesai yang kamu arsipkan akan muncul di sini."
        />
      ) : (
        <div className="nt-tasks-archive__list">
          {tasks.map((task) => (
            <div key={task.id} className="nt-tasks-archive__item">
              <div className="nt-tasks-archive__main">
                <p className="nt-tasks-archive__title">{task.title}</p>
                <p className="nt-tasks-archive__meta">
                  Diarsipkan {formatRelativeTime(task.updated_at)}
                  {task.target ? ` · ${task.target.title}` : ''}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                loading={pendingId === task.id}
                loadingText="Mengembalikan…"
                disabled={pendingId !== null && pendingId !== task.id}
                onClick={() => {
                  void handleUnarchive(task)
                }}
              >
                Kembalikan
              </Button>
            </div>
          ))}

          {hasMore ? (
            <div className="nt-tasks-archive__more">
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
              <p className="nt-tasks-archive__meta-center">
                {tasks.length} dari {total} tugas termuat
              </p>
            </div>
          ) : (
            <p className="nt-tasks-archive__meta-center nt-tasks-archive__more">
              Semua arsip sudah dimuat.
            </p>
          )}
        </div>
      )}
    </Drawer>
  )
}
