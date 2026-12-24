import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import Drawer from '../ui/Drawer'
import Button from '../ui/Button'
import Skeleton from '../ui/Skeleton'
import EmptyState from '../ui/EmptyState'
import { noteService } from '../../services/note'
import type { Note } from '../../types/note'
import { getApiError } from '../../utils/apiError'
import { formatRelativeTime } from '../../utils/date'

interface NoteArchiveDrawerProps {
  onClose: () => void
  onUnarchived: (note: Note) => void
  onRearchived: (note: Note) => void
}

export default function NoteArchiveDrawer({
  onClose,
  onUnarchived,
  onRearchived,
}: NoteArchiveDrawerProps) {
  const [notes, setNotes] = useState<Note[]>([])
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
          const response = await noteService.getArchivedNotes(1)
          if (cancelled) return
          setNotes(response.data)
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
      const response = await noteService.getArchivedNotes(nextPage)
      setNotes((current) => {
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

  const handleUndo = async (note: Note) => {
    try {
      await noteService.archiveNote(note.id)
      setNotes((current) =>
        current.some((item) => item.id === note.id) ? current : [note, ...current],
      )
      setTotal((current) => current + 1)
      onRearchived(note)
      toast.success('Catatan diarsipkan kembali.')
    } catch (err) {
      toast.error(getApiError(err, 'Gagal mengurungkan. Coba lagi.'))
    }
  }

  const handleUnarchive = async (note: Note) => {
    if (pendingId !== null) return
    setPendingId(note.id)

    try {
      const response = await noteService.unarchiveNote(note.id)
      const restored: Note = {
        ...note,
        ...response.data,
        target: response.data.target ?? note.target,
      }
      setNotes((current) => current.filter((item) => item.id !== note.id))
      setTotal((current) => Math.max(0, current - 1))
      onUnarchived(restored)
      toast.success(
        <span>
          Catatan dikembalikan.{' '}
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
      toast.error(getApiError(err, 'Gagal mengembalikan catatan. Coba lagi.'))
    } finally {
      setPendingId(null)
    }
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title="Catatan diarsipkan"
      description={`${total} catatan tersimpan di arsip.`}
    >
      {error ? (
        <div className="nt-alert nt-alert--error nt-notes-archive__alert" role="alert">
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
        <div className="nt-notes-archive__loading" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} width="100%" height="54px" radius="8px" />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <EmptyState
          icon="bi-archive"
          title="Arsip masih kosong."
          description="Catatan yang kamu arsipkan akan muncul di sini."
        />
      ) : (
        <div className="nt-notes-archive__list">
          {notes.map((note) => (
            <div key={note.id} className="nt-notes-archive__item">
              <div className="nt-notes-archive__main">
                <p className="nt-notes-archive__title">{note.title || 'Tanpa judul'}</p>
                <p className="nt-notes-archive__meta">
                  Diarsipkan {formatRelativeTime(note.updated_at)}
                  {note.target ? ` · ${note.target.title}` : ''}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                loading={pendingId === note.id}
                loadingText="Mengembalikan…"
                disabled={pendingId !== null && pendingId !== note.id}
                onClick={() => {
                  void handleUnarchive(note)
                }}
              >
                Kembalikan
              </Button>
            </div>
          ))}

          {hasMore ? (
            <div className="nt-notes-archive__more">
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
              <p className="nt-notes-archive__meta-center">
                {notes.length} dari {total} catatan termuat
              </p>
            </div>
          ) : (
            <p className="nt-notes-archive__meta-center nt-notes-archive__more">
              Semua arsip sudah dimuat.
            </p>
          )}
        </div>
      )}
    </Drawer>
  )
}
