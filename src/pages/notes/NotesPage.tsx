import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { toast } from 'react-toastify'
import MainLayout from '../../components/layout/MainLayout'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import Skeleton from '../../components/ui/Skeleton'
import NoteCard from '../../components/notes/NoteCard'
import NoteDetailDrawer from '../../components/notes/NoteDetailDrawer'
import NoteFormDialog from '../../components/notes/NoteFormDialog'
import NoteArchiveDrawer from '../../components/notes/NoteArchiveDrawer'
import DeleteNoteDialog from '../../components/notes/DeleteNoteDialog'
import { noteService } from '../../services/note'
import { targetService } from '../../services/target'
import type { Note, TargetOption } from '../../types/note'
import { getApiError } from '../../utils/apiError'

type SortOption = 'updated' | 'oldest' | 'title'

interface FormState {
  mode: 'create' | 'edit'
  note?: Note
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName.toLowerCase()
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable
}

function withTarget(note: Note, fallback: Note | null, targetOptions: TargetOption[]): Note {
  if (!note.target_id) return { ...note, target: null }
  if (note.target) return note

  if (fallback?.target && fallback.target.id === note.target_id) {
    return { ...note, target: fallback.target }
  }

  const option = targetOptions.find((item) => item.id === note.target_id)
  return {
    ...note,
    target: option ? { id: option.id, title: option.title } : null,
  }
}

function sortNotes(notes: Note[], sort: SortOption): Note[] {
  return [...notes].sort((a, b) => {
    if (sort === 'title') {
      const aTitle = a.title || 'Tanpa judul'
      const bTitle = b.title || 'Tanpa judul'
      return aTitle.localeCompare(bTitle, 'id', { sensitivity: 'base' }) || a.id - b.id
    }

    const diff = new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime()
    if (diff !== 0) return sort === 'oldest' ? diff : -diff
    return sort === 'oldest' ? a.id - b.id : b.id - a.id
  })
}

function matchesTarget(note: Note, targetFilter: string): boolean {
  if (targetFilter === 'all') return true
  if (targetFilter === 'none') return note.target_id === null
  return note.target_id === Number(targetFilter.replace('target:', ''))
}

function filterNotes(notes: Note[], term: string, targetFilter: string): Note[] {
  return notes.filter((note) => {
    const matchesQuery =
      !term ||
      (note.title ?? '').toLowerCase().includes(term) ||
      note.body.toLowerCase().includes(term) ||
      (note.target?.title ?? '').toLowerCase().includes(term)

    return matchesQuery && matchesTarget(note, targetFilter)
  })
}

function buildSummary(pinnedTotal: number, unpinnedTotal: number): string {
  const total = pinnedTotal + unpinnedTotal
  if (total === 0) return 'Belum ada catatan. Simpan ide pertamamu.'

  const parts = [`${total} catatan`]
  if (pinnedTotal > 0) parts.push(`${pinnedTotal} tersemat`)
  return `${parts.join(' · ')}.`
}

function NotesIntro({
  summary,
  actions,
}: {
  summary: string
  actions?: { onArchive: () => void; onCreate: () => void }
}) {
  return (
    <section className="nt-notes-intro" aria-label="Ringkasan catatan">
      <div>
        <h2 className="nt-notes-intro__title">Ruang ide</h2>
        <p className="nt-notes-intro__subtitle">{summary}</p>
      </div>

      {actions ? (
        <div className="nt-notes-intro__actions">
          <Button variant="ghost" icon="bi-archive" onClick={actions.onArchive}>
            Arsip
          </Button>
          <Button icon="bi-plus-lg" onClick={actions.onCreate}>
            Tambah catatan
          </Button>
        </div>
      ) : null}
    </section>
  )
}

function NotesSkeleton() {
  return (
    <div className="nt-notes-skeleton" aria-busy="true">
      <span className="nt-sr-only" role="status">
        Memuat catatan…
      </span>
      <div className="nt-notes-skeleton__toolbar" aria-hidden="true">
        <Skeleton width="300px" height="42px" radius="12px" />
        <Skeleton width="96px" height="42px" radius="12px" />
        <Skeleton width="180px" height="42px" radius="12px" />
      </div>
      <div className="nt-notes-skeleton__section" aria-hidden="true">
        <Skeleton width="130px" height="18px" radius="6px" />
        <div className="nt-notes-grid">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} width="100%" height="192px" radius="16px" />
          ))}
        </div>
      </div>
    </div>
  )
}

interface NotesToolbarProps {
  searchRef: RefObject<HTMLInputElement | null>
  query: string
  onQueryChange: (value: string) => void
  filtersOpen: boolean
  onToggleFilters: () => void
  filterCount: number
  targetFilter: string
  onTargetFilterChange: (value: string) => void
  sort: SortOption
  onSortChange: (value: SortOption) => void
  targetOptions: TargetOption[]
  hasActiveFilters: boolean
  onResetFilters: () => void
}

function NotesToolbar({
  searchRef,
  query,
  onQueryChange,
  filtersOpen,
  onToggleFilters,
  filterCount,
  targetFilter,
  onTargetFilterChange,
  sort,
  onSortChange,
  targetOptions,
  hasActiveFilters,
  onResetFilters,
}: NotesToolbarProps) {
  return (
    <section className="nt-notes-toolbar" aria-label="Cari dan filter catatan">
      <div className="nt-notes-toolbar__row">
        <div className="nt-notes-search">
          <i className="bi bi-search" aria-hidden="true" />
          <input
            ref={searchRef}
            id="nt-notes-search"
            type="search"
            className="nt-notes-search__input"
            placeholder="Cari judul, isi, atau target"
            aria-label="Cari catatan"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
          />
          {query ? (
            <button
              type="button"
              className="nt-notes-search__clear"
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

        <button
          type="button"
          className={`nt-notes-filter-toggle${
            filtersOpen || filterCount > 0 ? ' is-active' : ''
          }`}
          aria-expanded={filtersOpen}
          aria-controls="nt-notes-filters"
          onClick={onToggleFilters}
        >
          <i className="bi bi-sliders" aria-hidden="true" />
          Filter
          {filterCount > 0 ? <span className="nt-notes-filter-badge">{filterCount}</span> : null}
        </button>

        <div className="nt-notes-toolbar__end">
          <label className="nt-notes-sort">
            <span className="nt-notes-sort__label">Urutkan</span>
            <select
              className="nt-notes-sort__select"
              aria-label="Urutkan catatan"
              value={sort}
              onChange={(event) => onSortChange(event.target.value as SortOption)}
            >
              <option value="updated">Terbaru</option>
              <option value="oldest">Terlama</option>
              <option value="title">Judul A–Z</option>
            </select>
          </label>
        </div>
      </div>

      {filtersOpen ? (
        <div className="nt-notes-filters" id="nt-notes-filters">
          <div className="nt-notes-filter-group">
            <label className="nt-notes-filter-label" htmlFor="nt-note-filter-target">
              Target
            </label>
            <select
              id="nt-note-filter-target"
              className="nt-input nt-select nt-notes-filter-select"
              value={targetFilter}
              onChange={(event) => onTargetFilterChange(event.target.value)}
            >
              <option value="all">Semua target</option>
              <option value="none">Tanpa target</option>
              {targetOptions.map((option) => (
                <option key={option.id} value={`target:${option.id}`}>
                  {option.title}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters ? (
            <button type="button" className="nt-notes-filter-reset" onClick={onResetFilters}>
              Reset filter
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

export default function NotesPage() {
  const searchRef = useRef<HTMLInputElement>(null)
  const pendingRef = useRef<Set<number>>(new Set())

  const [pinnedNotes, setPinnedNotes] = useState<Note[]>([])
  const [unpinnedNotes, setUnpinnedNotes] = useState<Note[]>([])
  const [pinnedTotal, setPinnedTotal] = useState(0)
  const [unpinnedTotal, setUnpinnedTotal] = useState(0)
  const [unpinnedPage, setUnpinnedPage] = useState(1)
  const [unpinnedLastPage, setUnpinnedLastPage] = useState(1)
  const [targetOptions, setTargetOptions] = useState<TargetOption[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [pendingIds, setPendingIds] = useState<Set<number>>(() => new Set())

  const [query, setQuery] = useState('')
  const [targetFilter, setTargetFilter] = useState('all')
  const [sort, setSort] = useState<SortOption>('updated')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const [detail, setDetail] = useState<Note | null>(null)
  const [form, setForm] = useState<FormState | null>(null)
  const [deleting, setDeleting] = useState<Note | null>(null)
  const [archiveOpen, setArchiveOpen] = useState(false)

  useEffect(() => {
    document.title = 'NextTask | Catatan'

    let cancelled = false

    // Ditunda satu tick agar pemuatan data tidak memicu cascading render.
    const timer = window.setTimeout(() => {
      const load = async () => {
        const [notesResult, optionsResult] = await Promise.allSettled([
          Promise.all([noteService.getNotes(true, 1), noteService.getNotes(false, 1)]),
          targetService.getTargetOptions(),
        ])

        if (cancelled) return

        if (notesResult.status === 'fulfilled') {
          const [pinnedResponse, unpinnedResponse] = notesResult.value
          setPinnedNotes(pinnedResponse.data)
          setPinnedTotal(pinnedResponse.pagination?.total ?? pinnedResponse.data.length)
          setUnpinnedNotes(unpinnedResponse.data)
          setUnpinnedTotal(unpinnedResponse.pagination?.total ?? unpinnedResponse.data.length)
          setUnpinnedPage(1)
          setUnpinnedLastPage(unpinnedResponse.pagination?.last_page ?? 1)
          setError('')
        } else {
          setError(getApiError(notesResult.reason, 'Gagal memuat catatan. Coba lagi.'))
        }

        if (optionsResult.status === 'fulfilled') {
          setTargetOptions(optionsResult.value.data)
        }

        setIsLoading(false)
      }

      void load()
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [reloadToken])

  // Pintasan "/" untuk fokus ke pencarian, selama tidak sedang mengetik atau membuka overlay.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      if (isTypingTarget(event.target)) return
      if (form || deleting || detail || archiveOpen) return

      const search = searchRef.current
      if (!search) return

      event.preventDefault()
      search.focus()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [form, deleting, detail, archiveOpen])

  const term = query.trim().toLowerCase()
  const hasActiveFilters = term !== '' || targetFilter !== 'all' || sort !== 'updated'
  const filterCount = targetFilter !== 'all' ? 1 : 0

  const filteredPinned = useMemo(
    () => sortNotes(filterNotes(pinnedNotes, term, targetFilter), sort),
    [pinnedNotes, term, targetFilter, sort],
  )
  const filteredUnpinned = useMemo(
    () => sortNotes(filterNotes(unpinnedNotes, term, targetFilter), sort),
    [unpinnedNotes, term, targetFilter, sort],
  )

  const totalActive = pinnedTotal + unpinnedTotal
  const totalLoaded = pinnedNotes.length + unpinnedNotes.length
  const visibleCount = filteredPinned.length + filteredUnpinned.length
  const pinnedHasMore = pinnedTotal > pinnedNotes.length
  const unpinnedHasMore = unpinnedPage < unpinnedLastPage

  const resetFilters = () => {
    setQuery('')
    setTargetFilter('all')
    setSort('updated')
  }

  const adjustPinTotals = (fromPinned: boolean, toPinned: boolean) => {
    if (fromPinned === toPinned) return

    if (toPinned) {
      setPinnedTotal((current) => current + 1)
      setUnpinnedTotal((current) => Math.max(0, current - 1))
    } else {
      setPinnedTotal((current) => Math.max(0, current - 1))
      setUnpinnedTotal((current) => current + 1)
    }
  }

  const placeNote = (note: Note) => {
    if (note.is_pinned) {
      setPinnedNotes((current) => [note, ...current.filter((item) => item.id !== note.id)])
      setUnpinnedNotes((current) => current.filter((item) => item.id !== note.id))
    } else {
      setUnpinnedNotes((current) => [note, ...current.filter((item) => item.id !== note.id)])
      setPinnedNotes((current) => current.filter((item) => item.id !== note.id))
    }

    setDetail((current) => (current && current.id === note.id ? note : current))
  }

  const handleSaved = (saved: Note, mode: 'create' | 'edit') => {
    const normalized = withTarget(saved, form?.note ?? null, targetOptions)

    if (mode === 'edit' && form?.note) {
      adjustPinTotals(form.note.is_pinned, normalized.is_pinned)
      placeNote(normalized)
      toast.success('Catatan diperbarui.')
      return
    }

    if (normalized.is_pinned) {
      setPinnedTotal((current) => current + 1)
    } else {
      setUnpinnedTotal((current) => current + 1)
    }

    placeNote(normalized)

    const toastId = toast.success(
      <span>
        Catatan ditambahkan.{' '}
        <button
          type="button"
          className="nt-toast-action"
          onClick={() => {
            toast.dismiss(toastId)
            setDetail(normalized)
          }}
        >
          Lihat
        </button>
      </span>,
      { autoClose: 5000 },
    )
  }

  const handleTogglePin = async (note: Note): Promise<Note | null> => {
    if (pendingRef.current.has(note.id)) return null

    pendingRef.current.add(note.id)
    setPendingIds(new Set(pendingRef.current))

    const nextPinned = !note.is_pinned
    const previousPinned = pinnedNotes
    const previousUnpinned = unpinnedNotes
    const previousPinnedTotal = pinnedTotal
    const previousUnpinnedTotal = unpinnedTotal
    const previousDetail = detail

    adjustPinTotals(note.is_pinned, nextPinned)
    placeNote({ ...note, is_pinned: nextPinned })

    try {
      const response = await noteService.togglePin(note.id)
      const updated = withTarget(
        { ...note, ...response.data, is_pinned: response.data.is_pinned ?? nextPinned },
        note,
        targetOptions,
      )

      if (updated.is_pinned !== nextPinned) {
        adjustPinTotals(nextPinned, updated.is_pinned)
      }

      placeNote(updated)
      toast.success(updated.is_pinned ? 'Catatan disematkan.' : 'Sematan catatan dilepas.')
      return updated
    } catch (err) {
      setPinnedNotes(previousPinned)
      setUnpinnedNotes(previousUnpinned)
      setPinnedTotal(previousPinnedTotal)
      setUnpinnedTotal(previousUnpinnedTotal)
      setDetail(previousDetail)
      toast.error(getApiError(err, 'Sematan belum tersimpan. Coba lagi.'))
      return null
    } finally {
      pendingRef.current.delete(note.id)
      setPendingIds(new Set(pendingRef.current))
    }
  }

  const undoArchive = async (note: Note) => {
    try {
      const response = await noteService.unarchiveNote(note.id)
      const restored = withTarget({ ...note, ...response.data }, note, targetOptions)

      placeNote(restored)
      if (restored.is_pinned) setPinnedTotal((current) => current + 1)
      else setUnpinnedTotal((current) => current + 1)

      toast.success('Catatan dikembalikan.')
    } catch (err) {
      toast.error(getApiError(err, 'Gagal mengurungkan. Coba lagi.'))
    }
  }

  const handleArchive = async (note: Note) => {
    const previousPinned = pinnedNotes
    const previousUnpinned = unpinnedNotes
    const previousPinnedTotal = pinnedTotal
    const previousUnpinnedTotal = unpinnedTotal
    const previousDetail = detail

    setPinnedNotes((current) => current.filter((item) => item.id !== note.id))
    setUnpinnedNotes((current) => current.filter((item) => item.id !== note.id))
    if (note.is_pinned) setPinnedTotal((current) => Math.max(0, current - 1))
    else setUnpinnedTotal((current) => Math.max(0, current - 1))
    setDetail((current) => (current && current.id === note.id ? null : current))

    try {
      await noteService.archiveNote(note.id)
      toast.success(
        <span>
          Catatan diarsipkan.{' '}
          <button
            type="button"
            className="nt-toast-action"
            onClick={() => {
              toast.dismiss()
              void undoArchive(note)
            }}
          >
            Urungkan
          </button>
        </span>,
        { autoClose: 6000 },
      )
    } catch (err) {
      setPinnedNotes(previousPinned)
      setUnpinnedNotes(previousUnpinned)
      setPinnedTotal(previousPinnedTotal)
      setUnpinnedTotal(previousUnpinnedTotal)
      setDetail(previousDetail)
      toast.error(getApiError(err, 'Gagal mengarsipkan catatan. Coba lagi.'))
    }
  }

  const handleDeleted = (note: Note) => {
    setPinnedNotes((current) => current.filter((item) => item.id !== note.id))
    setUnpinnedNotes((current) => current.filter((item) => item.id !== note.id))
    if (note.is_pinned) setPinnedTotal((current) => Math.max(0, current - 1))
    else setUnpinnedTotal((current) => Math.max(0, current - 1))
    setDetail((current) => (current && current.id === note.id ? null : current))
  }

  const handleUnarchived = (note: Note) => {
    placeNote(note)
    if (note.is_pinned) setPinnedTotal((current) => current + 1)
    else setUnpinnedTotal((current) => current + 1)
  }

  const handleRearchived = (note: Note) => {
    setPinnedNotes((current) => current.filter((item) => item.id !== note.id))
    setUnpinnedNotes((current) => current.filter((item) => item.id !== note.id))
    if (note.is_pinned) setPinnedTotal((current) => Math.max(0, current - 1))
    else setUnpinnedTotal((current) => Math.max(0, current - 1))
    setDetail((current) => (current && current.id === note.id ? null : current))
  }

  const handleLoadMore = async () => {
    if (isLoadingMore || !unpinnedHasMore) return
    setIsLoadingMore(true)

    try {
      const nextPage = unpinnedPage + 1
      const response = await noteService.getNotes(false, nextPage)

      setUnpinnedNotes((current) => {
        const known = new Set(current.map((item) => item.id))
        return [...current, ...response.data.filter((item) => !known.has(item.id))]
      })
      setUnpinnedPage(nextPage)
      setUnpinnedTotal(response.pagination?.total ?? unpinnedTotal)
      setUnpinnedLastPage(response.pagination?.last_page ?? nextPage)
    } catch (err) {
      toast.error(getApiError(err, 'Gagal memuat catatan berikutnya. Coba lagi.'))
    } finally {
      setIsLoadingMore(false)
    }
  }

  const cardHandlers = {
    onOpen: setDetail,
    onEdit: (note: Note) => {
      setDetail(null)
      setForm({ mode: 'edit', note })
    },
    onTogglePin: (note: Note) => {
      void handleTogglePin(note)
    },
    onArchive: (note: Note) => {
      void handleArchive(note)
    },
    onDelete: (note: Note) => {
      setDetail(null)
      setDeleting(note)
    },
  }

  const introActions = {
    onArchive: () => setArchiveOpen(true),
    onCreate: () => setForm({ mode: 'create' }),
  }

  if (isLoading) {
    return (
      <MainLayout title="Catatan">
        <div className="nt-notes-page">
          <NotesIntro summary="Memuat catatan…" />
          <NotesSkeleton />
        </div>
      </MainLayout>
    )
  }

  if (error) {
    return (
      <MainLayout title="Catatan">
        <div className="nt-notes-page">
          <NotesIntro summary="Daftar catatan belum bisa dimuat." actions={introActions} />

          <div className="nt-notes-error" role="alert">
            <span className="nt-notes-error__icon" aria-hidden="true">
              <i className="bi bi-cloud-slash" />
            </span>
            <p className="nt-notes-error__title">Catatan belum bisa dimuat</p>
            <p className="nt-notes-error__text">
              {error || 'Terjadi kendala saat mengambil catatan. Periksa koneksi lalu coba lagi.'}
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
    <MainLayout title="Catatan">
      <div className="nt-notes-page">
        <NotesIntro summary={buildSummary(pinnedTotal, unpinnedTotal)} actions={introActions} />

        {totalActive === 0 ? (
          <div className="nt-notes-surface">
            <EmptyState
              icon="bi-journal-text"
              title="Belum ada catatan."
              description="Simpan ide pertamamu agar tidak hilang saat pekerjaan mulai ramai."
              action={
                <Button icon="bi-plus-lg" onClick={() => setForm({ mode: 'create' })}>
                  Tambah catatan pertama
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <NotesToolbar
              searchRef={searchRef}
              query={query}
              onQueryChange={setQuery}
              filtersOpen={filtersOpen}
              onToggleFilters={() => setFiltersOpen((current) => !current)}
              filterCount={filterCount}
              targetFilter={targetFilter}
              onTargetFilterChange={setTargetFilter}
              sort={sort}
              onSortChange={setSort}
              targetOptions={targetOptions}
              hasActiveFilters={hasActiveFilters}
              onResetFilters={resetFilters}
            />

            {hasActiveFilters ? (
              <div className="nt-notes-result" role="status">
                <span>
                  Menampilkan {visibleCount} dari {totalLoaded} catatan termuat. Pencarian dan
                  filter mencakup catatan yang sudah dimuat.
                </span>
                <button type="button" className="nt-notes-result__reset" onClick={resetFilters}>
                  Reset
                </button>
              </div>
            ) : null}

            {visibleCount === 0 ? (
              <div className="nt-notes-surface">
                <EmptyState
                  icon="bi-search"
                  title="Tidak ada catatan yang cocok."
                  description="Coba kata kunci lain atau longgarkan filter yang aktif."
                  action={
                    <Button
                      variant="secondary"
                      icon="bi-arrow-counterclockwise"
                      onClick={resetFilters}
                    >
                      Reset filter
                    </Button>
                  }
                />
              </div>
            ) : (
              <>
                {filteredPinned.length > 0 ? (
                  <section className="nt-notes-section" aria-labelledby="nt-notes-pinned">
                    <div className="nt-notes-section__head">
                      <h3 className="nt-notes-section__title" id="nt-notes-pinned">
                        <i className="bi bi-pin-angle-fill" aria-hidden="true" />
                        Tersemat
                      </h3>
                      <span className="nt-notes-section__count">
                        {hasActiveFilters ? filteredPinned.length : pinnedTotal}
                      </span>
                    </div>

                    {pinnedHasMore && !hasActiveFilters ? (
                      <p className="nt-notes-section__note">
                        Menampilkan {pinnedNotes.length} tersemat terbaru dari {pinnedTotal}.
                      </p>
                    ) : null}

                    <div className="nt-notes-grid">
                      {filteredPinned.map((note) => (
                        <NoteCard
                          key={note.id}
                          note={note}
                          pending={pendingIds.has(note.id)}
                          {...cardHandlers}
                        />
                      ))}
                    </div>
                  </section>
                ) : null}

                <section className="nt-notes-section" aria-labelledby="nt-notes-all">
                  <div className="nt-notes-section__head">
                    <h3 className="nt-notes-section__title" id="nt-notes-all">
                      Semua catatan
                    </h3>
                    <span className="nt-notes-section__count">
                      {hasActiveFilters ? filteredUnpinned.length : unpinnedTotal}
                    </span>
                  </div>

                  {filteredUnpinned.length === 0 ? (
                    <div className="nt-notes-section__empty">
                      {hasActiveFilters
                        ? 'Tidak ada catatan lain yang cocok.'
                        : 'Semua catatan sudah disematkan.'}
                    </div>
                  ) : (
                    <div className="nt-notes-grid">
                      {filteredUnpinned.map((note) => (
                        <NoteCard
                          key={note.id}
                          note={note}
                          pending={pendingIds.has(note.id)}
                          {...cardHandlers}
                        />
                      ))}
                    </div>
                  )}

                  {unpinnedHasMore ? (
                    <div className="nt-notes-more">
                      <Button
                        variant="secondary"
                        loading={isLoadingMore}
                        loadingText="Memuat…"
                        onClick={() => {
                          void handleLoadMore()
                        }}
                      >
                        Muat catatan lainnya
                      </Button>
                      <span className="nt-notes-more__meta">
                        {unpinnedNotes.length} dari {unpinnedTotal} catatan termuat
                      </span>
                    </div>
                  ) : unpinnedTotal > 0 && unpinnedNotes.length > 0 ? (
                    <p className="nt-notes-more__meta nt-notes-more__meta--end">
                      Semua halaman catatan sudah dimuat.
                    </p>
                  ) : null}
                </section>
              </>
            )}
          </>
        )}
      </div>

      {detail ? (
        <NoteDetailDrawer
          key={detail.id}
          note={detail}
          onClose={() => setDetail(null)}
          onEdit={(note) => {
            setDetail(null)
            setForm({ mode: 'edit', note })
          }}
          onTogglePin={handleTogglePin}
          onArchive={(note) => {
            void handleArchive(note)
          }}
          onDelete={(note) => {
            setDetail(null)
            setDeleting(note)
          }}
        />
      ) : null}

      {form ? (
        <NoteFormDialog
          key={`${form.mode}-${form.note?.id ?? 'new'}`}
          mode={form.mode}
          note={form.note}
          targetOptions={targetOptions}
          onClose={() => setForm(null)}
          onSaved={handleSaved}
        />
      ) : null}

      {deleting ? (
        <DeleteNoteDialog
          note={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={handleDeleted}
        />
      ) : null}

      {archiveOpen ? (
        <NoteArchiveDrawer
          onClose={() => setArchiveOpen(false)}
          onUnarchived={handleUnarchived}
          onRearchived={handleRearchived}
        />
      ) : null}
    </MainLayout>
  )
}
