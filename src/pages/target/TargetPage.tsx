import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import MainLayout from '../../components/layout/MainLayout'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import Skeleton from '../../components/ui/Skeleton'
import TargetCard from '../../components/target/TargetCard'
import TargetDetailDrawer from '../../components/target/TargetDetailDrawer'
import TargetFormDialog from '../../components/target/TargetFormDialog'
import DeleteTargetDialog from '../../components/target/DeleteTargetDialog'
import ArchiveDrawer from '../../components/target/ArchiveDrawer'
import { targetService } from '../../services/target'
import { getApiError } from '../../utils/apiError'
import type { Target } from '../../types/target'

type SortOption = 'deadline' | 'newest' | 'title'
type StatusFilter = 'all' | Target['status']

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'pending', label: 'Menunggu' },
  { value: 'in_progress', label: 'Berjalan' },
  { value: 'completed', label: 'Selesai' },
]

interface FormState {
  mode: 'create' | 'edit'
  target?: Target
}

function TargetIntro({
  total,
  loadedCount,
  inProgress,
  done,
  actions,
}: {
  total: number
  loadedCount: number
  inProgress: number
  done: number
  actions?: { onArchive: () => void; onCreate: () => void }
}) {
  const summary =
    total === 0
      ? 'Belum ada target. Mulai dari satu arah kerja yang jelas.'
      : total === loadedCount
        ? `${total} target · ${inProgress} berjalan · ${done} selesai.`
        : `${total} target di ruang kerja ini.`

  return (
    <section className="nt-target-intro" aria-label="Ringkasan target">
      <div>
        <h2 className="nt-target-intro__title">Arah kerja</h2>
        <p className="nt-target-intro__subtitle">{summary}</p>
      </div>

      {actions ? (
        <div className="nt-target-intro__actions">
          <Button variant="ghost" icon="bi-archive" onClick={actions.onArchive}>
            Arsip
          </Button>
          <Button icon="bi-plus-lg" onClick={actions.onCreate}>
            Tambah target
          </Button>
        </div>
      ) : null}
    </section>
  )
}

function TargetSkeleton() {
  return (
    <div className="nt-target-skeleton" aria-busy="true">
      <span className="nt-sr-only" role="status">
        Memuat target…
      </span>
      <Skeleton width="100%" height="54px" radius="14px" />
      <div className="nt-target-grid">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <Skeleton key={item} width="100%" height="196px" radius="16px" />
        ))}
      </div>
    </div>
  )
}

function TargetToolbar({
  query,
  onQueryChange,
  status,
  onStatusChange,
  sort,
  onSortChange,
}: {
  query: string
  onQueryChange: (value: string) => void
  status: StatusFilter
  onStatusChange: (value: StatusFilter) => void
  sort: SortOption
  onSortChange: (value: SortOption) => void
}) {
  const searchRef = useRef<HTMLInputElement>(null)

  return (
    <section className="nt-target-toolbar" aria-label="Cari dan filter target">
      <div className="nt-target-search">
        <i className="bi bi-search" aria-hidden="true" />
        <input
          ref={searchRef}
          type="search"
          className="nt-target-search__input"
          placeholder="Cari judul atau deskripsi"
          aria-label="Cari target"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
        {query ? (
          <button
            type="button"
            className="nt-target-search__clear"
            aria-label="Bersihkan pencarian"
            onClick={() => {
              onQueryChange('')
              searchRef.current?.focus()
            }}
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="nt-target-filters" role="group" aria-label="Filter status target">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            className={`nt-target-filter${status === filter.value ? ' is-active' : ''}`}
            aria-pressed={status === filter.value}
            onClick={() => onStatusChange(filter.value)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <label className="nt-target-sort">
        <span className="nt-target-sort__label">Urutkan</span>
        <select
          className="nt-target-sort__select"
          value={sort}
          onChange={(event) => onSortChange(event.target.value as SortOption)}
        >
          <option value="deadline">Tenggat terdekat</option>
          <option value="newest">Terbaru</option>
          <option value="title">Judul A–Z</option>
        </select>
      </label>
    </section>
  )
}

export default function TargetPage() {
  const [targets, setTargets] = useState<Target[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(6)
  const [hasMore, setHasMore] = useState(false)
  const [total, setTotal] = useState(0)

  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortOption>('deadline')

  const [detail, setDetail] = useState<Target | null>(null)
  const [form, setForm] = useState<FormState | null>(null)
  const [deleting, setDeleting] = useState<Target | null>(null)
  const [archiveOpen, setArchiveOpen] = useState(false)

  useEffect(() => {
    document.title = 'NextTask | Target'

    let cancelled = false

    // Ditunda satu tick agar pemuatan data tidak memicu cascading render.
    const timer = window.setTimeout(() => {
      const load = async () => {
        try {
          const response = await targetService.getTargets(1)
          if (cancelled) return

          setTargets(response.data)
          setPage(1)
          setPerPage(response.pagination?.per_page ?? 6)
          setHasMore(response.pagination ? 1 < response.pagination.last_page : false)
          setTotal(response.pagination?.total ?? response.data.length)
          setError('')
        } catch (err) {
          if (cancelled) return
          setError(getApiError(err, 'Gagal memuat target. Coba lagi.'))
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

  const visibleTargets = useMemo(() => {
    const term = query.trim().toLowerCase()

    const filtered = targets.filter((target) => {
      const matchesStatus = status === 'all' || target.status === status
      const matchesQuery =
        !term ||
        target.title.toLowerCase().includes(term) ||
        (target.description ?? '').toLowerCase().includes(term)

      return matchesStatus && matchesQuery
    })

    return [...filtered].sort((a, b) => {
      if (sort === 'title') {
        return a.title.localeCompare(b.title, 'id', { sensitivity: 'base' })
      }

      if (sort === 'newest') {
        const diff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        return diff !== 0 ? diff : b.id - a.id
      }

      if (!a.deadline && !b.deadline) return b.id - a.id
      if (!a.deadline) return 1
      if (!b.deadline) return -1

      const diff = new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
      return diff !== 0 ? diff : b.id - a.id
    })
  }, [targets, query, status, sort])

  const isFiltering = query.trim().length > 0 || status !== 'all' || sort !== 'deadline'

  const resetFilters = () => {
    setQuery('')
    setStatus('all')
    setSort('deadline')
  }

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMore) return
    setIsLoadingMore(true)

    try {
      const nextPage = page + 1
      const response = await targetService.getTargets(nextPage)

      setTargets((current) => {
        const known = new Set(current.map((item) => item.id))
        return [...current, ...response.data.filter((item) => !known.has(item.id))]
      })
      setPage(nextPage)
      setPerPage(response.pagination?.per_page ?? perPage)
      setHasMore(response.pagination ? nextPage < response.pagination.last_page : false)
      setTotal(response.pagination?.total ?? total)
    } catch (err) {
      toast.error(getApiError(err, 'Gagal memuat target berikutnya. Coba lagi.'))
    } finally {
      setIsLoadingMore(false)
    }
  }

  const handleSaved = (saved: Target, mode: 'create' | 'edit') => {
    if (mode === 'edit') {
      setTargets((current) => current.map((item) => (item.id === saved.id ? saved : item)))
      setDetail((current) => (current && current.id === saved.id ? saved : current))
      return
    }

    setTargets((current) => [saved, ...current])
    const nextTotal = total + 1
    setTotal(nextTotal)
    setHasMore(nextTotal > page * perPage)
  }

  const handleTargetUpdated = (updated: Target) => {
    setTargets((current) => current.map((item) => (item.id === updated.id ? updated : item)))
    setDetail((current) => (current && current.id === updated.id ? updated : current))
  }

  const undoArchive = async (target: Target) => {
    try {
      const response = await targetService.unarchiveTarget(target.id)
      setTargets((current) =>
        current.some((item) => item.id === target.id) ? current : [response.data, ...current],
      )
      const nextTotal = total + 1
      setTotal(nextTotal)
      setHasMore(nextTotal > page * perPage)
      toast.success('Target dikembalikan.')
    } catch (err) {
      toast.error(getApiError(err, 'Gagal mengurungkan. Coba lagi.'))
    }
  }

  const handleArchive = async (target: Target) => {
    const previousTargets = targets
    const previousTotal = total

    setDetail(null)
    setTargets((current) => current.filter((item) => item.id !== target.id))
    const nextTotal = Math.max(0, previousTotal - 1)
    setTotal(nextTotal)
    setHasMore(nextTotal > page * perPage)

    try {
      await targetService.archiveTarget(target.id)
      toast.success(
        <span>
          Target diarsipkan.{' '}
          <button
            type="button"
            className="nt-toast-action"
            onClick={() => {
              toast.dismiss()
              void undoArchive(target)
            }}
          >
            Urungkan
          </button>
        </span>,
        { autoClose: 6000 },
      )
    } catch (err) {
      setTargets(previousTargets)
      setTotal(previousTotal)
      setHasMore(previousTotal > page * perPage)
      toast.error(getApiError(err, 'Gagal mengarsipkan target. Coba lagi.'))
    }
  }

  const handleDeleted = (target: Target) => {
    setDetail((current) => (current && current.id === target.id ? null : current))
    setTargets((current) => current.filter((item) => item.id !== target.id))
    const nextTotal = Math.max(0, total - 1)
    setTotal(nextTotal)
    setHasMore(nextTotal > page * perPage)
  }

  const handleUnarchived = (target: Target) => {
    setTargets((current) =>
      current.some((item) => item.id === target.id) ? current : [target, ...current],
    )
    const nextTotal = total + 1
    setTotal(nextTotal)
    setHasMore(nextTotal > page * perPage)
  }

  const handleRearchived = (target: Target) => {
    setTargets((current) => current.filter((item) => item.id !== target.id))
    const nextTotal = Math.max(0, total - 1)
    setTotal(nextTotal)
    setHasMore(nextTotal > page * perPage)
  }

  const inProgress = targets.filter((target) => target.status === 'in_progress').length
  const done = targets.filter((target) => target.status === 'completed').length

  const actions = {
    onArchive: () => setArchiveOpen(true),
    onCreate: () => setForm({ mode: 'create' }),
  }

  if (isLoading) {
    return (
      <MainLayout title="Target">
        <div className="nt-target-page">
          <TargetIntro total={0} loadedCount={0} inProgress={0} done={0} />
          <TargetSkeleton />
        </div>
      </MainLayout>
    )
  }

  if (error) {
    return (
      <MainLayout title="Target">
        <div className="nt-target-page">
          <TargetIntro total={0} loadedCount={0} inProgress={0} done={0} actions={actions} />

          <div className="nt-target-error" role="alert">
            <span className="nt-target-error__icon" aria-hidden="true">
              <i className="bi bi-cloud-slash" />
            </span>
            <p className="nt-target-error__title">Target belum bisa dimuat</p>
            <p className="nt-target-error__text">
              {error || 'Terjadi kendala saat mengambil target. Periksa koneksi lalu coba lagi.'}
            </p>
            <Button
              icon="bi-arrow-clockwise"
              onClick={() => {
                setIsLoading(true)
                setError('')
                setReloadToken((current) => current + 1)
              }}
            >
              Coba lagi
            </Button>
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout title="Target">
      <div className="nt-target-page">
        <TargetIntro
          total={total}
          loadedCount={targets.length}
          inProgress={inProgress}
          done={done}
          actions={actions}
        />

        {targets.length > 0 ? (
          <TargetToolbar
            query={query}
            onQueryChange={setQuery}
            status={status}
            onStatusChange={setStatus}
            sort={sort}
            onSortChange={setSort}
          />
        ) : null}

        {isFiltering && targets.length > 0 ? (
          <div className="nt-target-result">
            <span>
              Menampilkan {visibleTargets.length} dari {targets.length} target
              {total > targets.length ? ` (${total} total)` : ''}.
              {hasMore ? ' Filter dan pencarian mencakup target yang sudah dimuat.' : ''}
            </span>
            <button type="button" className="nt-target-result__reset" onClick={resetFilters}>
              Reset
            </button>
          </div>
        ) : null}

        {targets.length === 0 ? (
          <div className="nt-target-surface">
            <EmptyState
              icon="bi-bullseye"
              title="Belum ada target."
              description="Target membantu kamu menjaga arah kerja tetap terlihat, bukan sekadar daftar tugas."
              action={
                <Button icon="bi-plus-lg" onClick={() => setForm({ mode: 'create' })}>
                  Buat target pertama
                </Button>
              }
            />
          </div>
        ) : visibleTargets.length === 0 ? (
          <div className="nt-target-surface">
            <EmptyState
              icon="bi-search"
              title="Tidak ada target yang cocok."
              description="Coba kata kunci lain atau longgarkan filter status."
              action={
                <Button variant="secondary" icon="bi-arrow-counterclockwise" onClick={resetFilters}>
                  Reset pencarian
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <div className="nt-target-grid">
              {visibleTargets.map((target) => (
                <TargetCard key={target.id} target={target} onOpen={setDetail} />
              ))}
            </div>

            {hasMore ? (
              <div className="nt-target-more">
                <Button
                  variant="secondary"
                  loading={isLoadingMore}
                  loadingText="Memuat…"
                  onClick={() => {
                    void handleLoadMore()
                  }}
                >
                  Muat target lainnya
                </Button>
                <span className="nt-target-more__meta">
                  {targets.length} dari {total} target termuat
                </span>
              </div>
            ) : total > visibleTargets.length && !isFiltering ? (
              <p className="nt-target-more__meta nt-target-more__meta--end">
                Semua {total} target sudah dimuat.
              </p>
            ) : null}
          </>
        )}
      </div>

      {detail ? (
        <TargetDetailDrawer
          key={detail.id}
          target={detail}
          onClose={() => setDetail(null)}
          onUpdated={handleTargetUpdated}
          onEdit={(target) => {
            setDetail(null)
            setForm({ mode: 'edit', target })
          }}
          onArchive={(target) => {
            void handleArchive(target)
          }}
          onDelete={(target) => {
            setDetail(null)
            setDeleting(target)
          }}
        />
      ) : null}

      {form ? (
        <TargetFormDialog
          key={`${form.mode}-${form.target?.id ?? 'new'}`}
          mode={form.mode}
          target={form.target}
          onClose={() => setForm(null)}
          onSaved={handleSaved}
        />
      ) : null}

      {deleting ? (
        <DeleteTargetDialog
          target={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={handleDeleted}
        />
      ) : null}

      {archiveOpen ? (
        <ArchiveDrawer
          onClose={() => setArchiveOpen(false)}
          onUnarchived={handleUnarchived}
          onRearchived={handleRearchived}
        />
      ) : null}
    </MainLayout>
  )
}
