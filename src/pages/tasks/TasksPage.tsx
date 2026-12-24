import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { toast } from 'react-toastify'
import MainLayout from '../../components/layout/MainLayout'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import Skeleton from '../../components/ui/Skeleton'
import TaskCard from '../../components/tasks/TaskCard'
import TaskRow from '../../components/tasks/TaskRow'
import TaskFormDialog from '../../components/tasks/TaskFormDialog'
import TaskDetailDrawer from '../../components/tasks/TaskDetailDrawer'
import TaskArchiveDrawer from '../../components/tasks/TaskArchiveDrawer'
import DeleteTaskDialog from '../../components/tasks/DeleteTaskDialog'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { taskService } from '../../services/task'
import { targetService } from '../../services/target'
import type { Task, TargetOption } from '../../types/task'
import { TASK_STATUS_LABELS, type TaskStatus } from '../../constants/status'
import { getApiError } from '../../utils/apiError'
import { isOverdue, startOfToday } from '../../utils/date'

type SortOption = 'deadline' | 'newest' | 'title'
type StatusFilter = 'all' | TaskStatus
type DueFilter = 'all' | 'today' | 'overdue' | 'week' | 'none'

interface FormState {
  mode: 'create' | 'edit'
  task?: Task
}

interface TaskHandlers {
  onOpen: (task: Task) => void
  onToggle: (task: Task) => void
  onEdit: (task: Task) => void
  onStatusChange: (task: Task, status: TaskStatus) => void
  onArchive: (task: Task) => void
  onDelete: (task: Task) => void
}

const STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'done']

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  ...STATUS_ORDER.map((status) => ({
    value: status as StatusFilter,
    label: TASK_STATUS_LABELS[status],
  })),
]

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName.toLowerCase()
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable
}

function preserveTarget(next: Task, previous: Task | null): Task {
  if (!next.target_id) return { ...next, target: null }
  if (next.target) return next
  return { ...next, target: previous?.target ?? null }
}

function matchesDueFilter(task: Task, filter: DueFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'none') return !task.due_date
  if (!task.due_date) return false

  const due = new Date(task.due_date)
  if (Number.isNaN(due.getTime())) return false

  const today = startOfToday()

  if (filter === 'today') {
    return (
      due.getFullYear() === today.getFullYear() &&
      due.getMonth() === today.getMonth() &&
      due.getDate() === today.getDate()
    )
  }

  if (filter === 'overdue') {
    return task.status !== 'done' && due.getTime() < today.getTime()
  }

  const end = new Date(today)
  end.setDate(end.getDate() + 7)
  end.setHours(23, 59, 59, 999)
  return due.getTime() >= today.getTime() && due.getTime() <= end.getTime()
}

function buildSummary(tasks: Task[]): string {
  if (tasks.length === 0) return 'Belum ada tugas. Mulai dari satu langkah kecil.'

  const inProgress = tasks.filter((task) => task.status === 'in_progress').length
  const done = tasks.filter((task) => task.status === 'done').length
  const overdue = tasks.filter((task) => task.status !== 'done' && isOverdue(task.due_date)).length

  const parts = [`${tasks.length} tugas`, `${inProgress} dikerjakan`, `${done} selesai`]
  if (overdue > 0) parts.push(`${overdue} terlambat`)
  return `${parts.join(' · ')}.`
}

function TasksIntro({
  summary,
  actions,
}: {
  summary: string
  actions?: { onArchive: () => void; onCreate: () => void }
}) {
  return (
    <section className="nt-tasks-intro" aria-label="Ringkasan tugas">
      <div>
        <h2 className="nt-tasks-intro__title">Langkah kerja</h2>
        <p className="nt-tasks-intro__subtitle">{summary}</p>
      </div>

      {actions ? (
        <div className="nt-tasks-intro__actions">
          <Button variant="ghost" icon="bi-archive" onClick={actions.onArchive}>
            Arsip
          </Button>
          <Button icon="bi-plus-lg" onClick={actions.onCreate}>
            Tambah tugas
          </Button>
        </div>
      ) : null}
    </section>
  )
}

function TasksSkeleton({ isMobile }: { isMobile: boolean }) {
  return (
    <div className="nt-tasks-skeleton" aria-busy="true">
      <span className="nt-sr-only" role="status">
        Memuat tugas…
      </span>
      <div className="nt-tasks-skeleton__toolbar" aria-hidden="true">
        <Skeleton width="280px" height="42px" radius="12px" />
        <Skeleton width="96px" height="42px" radius="12px" />
        <Skeleton width="170px" height="42px" radius="12px" />
      </div>
      {isMobile ? (
        <div className="nt-tasks-skeleton__list" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((item) => (
            <Skeleton key={item} width="100%" height="68px" radius="16px" />
          ))}
        </div>
      ) : (
        <div className="nt-tasks-skeleton__cols" aria-hidden="true">
          {[0, 1, 2].map((column) => (
            <div key={column} className="nt-tasks-skeleton__col">
              <Skeleton width="110px" height="18px" radius="6px" />
              {[0, 1].map((card) => (
                <Skeleton key={card} width="100%" height="112px" radius="16px" />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

interface TasksToolbarProps {
  searchRef: RefObject<HTMLInputElement | null>
  query: string
  onQueryChange: (value: string) => void
  filtersOpen: boolean
  onToggleFilters: () => void
  filterCount: number
  statusFilter: StatusFilter
  onStatusFilterChange: (value: StatusFilter) => void
  targetFilter: string
  onTargetFilterChange: (value: string) => void
  dueFilter: DueFilter
  onDueFilterChange: (value: DueFilter) => void
  sort: SortOption
  onSortChange: (value: SortOption) => void
  view: 'board' | 'list'
  onViewChange: (value: 'board' | 'list') => void
  isMobile: boolean
  targetOptions: TargetOption[]
  hasActiveFilters: boolean
  onResetFilters: () => void
}

function TasksToolbar({
  searchRef,
  query,
  onQueryChange,
  filtersOpen,
  onToggleFilters,
  filterCount,
  statusFilter,
  onStatusFilterChange,
  targetFilter,
  onTargetFilterChange,
  dueFilter,
  onDueFilterChange,
  sort,
  onSortChange,
  view,
  onViewChange,
  isMobile,
  targetOptions,
  hasActiveFilters,
  onResetFilters,
}: TasksToolbarProps) {
  return (
    <section className="nt-tasks-toolbar" aria-label="Cari dan filter tugas">
      <div className="nt-tasks-toolbar__row">
        <div className="nt-tasks-search">
          <i className="bi bi-search" aria-hidden="true" />
          <input
            ref={searchRef}
            id="nt-tasks-search"
            type="search"
            className="nt-tasks-search__input"
            placeholder="Cari judul atau target"
            aria-label="Cari tugas"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
          />
          {query ? (
            <button
              type="button"
              className="nt-tasks-search__clear"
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
          className={`nt-tasks-filter-toggle${
            filtersOpen || filterCount > 0 ? ' is-active' : ''
          }`}
          aria-expanded={filtersOpen}
          aria-controls="nt-tasks-filters"
          onClick={onToggleFilters}
        >
          <i className="bi bi-sliders" aria-hidden="true" />
          Filter
          {filterCount > 0 ? <span className="nt-tasks-filter-badge">{filterCount}</span> : null}
        </button>

        <div className="nt-tasks-toolbar__end">
          <label className="nt-tasks-sort">
            <span className="nt-tasks-sort__label">Urutkan</span>
            <select
              className="nt-tasks-sort__select"
              aria-label="Urutkan tugas"
              value={sort}
              onChange={(event) => onSortChange(event.target.value as SortOption)}
            >
              <option value="deadline">Tenggat terdekat</option>
              <option value="newest">Terbaru</option>
              <option value="title">Judul A–Z</option>
            </select>
          </label>

          {!isMobile ? (
            <div className="nt-tasks-view" role="group" aria-label="Tampilan tugas">
              <button
                type="button"
                className={`nt-tasks-view__btn${view === 'board' ? ' is-active' : ''}`}
                aria-pressed={view === 'board'}
                onClick={() => onViewChange('board')}
              >
                <i className="bi bi-columns-gap" aria-hidden="true" />
                Board
              </button>
              <button
                type="button"
                className={`nt-tasks-view__btn${view === 'list' ? ' is-active' : ''}`}
                aria-pressed={view === 'list'}
                onClick={() => onViewChange('list')}
              >
                <i className="bi bi-list-ul" aria-hidden="true" />
                List
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {filtersOpen ? (
        <div className="nt-tasks-filters" id="nt-tasks-filters">
          {!isMobile ? (
            <div className="nt-tasks-filter-group">
              <span className="nt-tasks-filter-label">Status</span>
              <div className="nt-tasks-chips" role="group" aria-label="Filter status tugas">
                {STATUS_FILTERS.map((filter) => (
                  <button
                    key={filter.value}
                    type="button"
                    className={`nt-tasks-chip${
                      statusFilter === filter.value ? ' is-active' : ''
                    }`}
                    aria-pressed={statusFilter === filter.value}
                    onClick={() => onStatusFilterChange(filter.value)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="nt-tasks-filter-group">
            <label className="nt-tasks-filter-label" htmlFor="nt-task-filter-target">
              Target
            </label>
            <select
              id="nt-task-filter-target"
              className="nt-input nt-select nt-tasks-filter-select"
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

          <div className="nt-tasks-filter-group">
            <label className="nt-tasks-filter-label" htmlFor="nt-task-filter-due">
              Tenggat
            </label>
            <select
              id="nt-task-filter-due"
              className="nt-input nt-select nt-tasks-filter-select"
              value={dueFilter}
              onChange={(event) => onDueFilterChange(event.target.value as DueFilter)}
            >
              <option value="all">Semua tenggat</option>
              <option value="today">Hari ini</option>
              <option value="overdue">Terlambat</option>
              <option value="week">7 hari ke depan</option>
              <option value="none">Tanpa tenggat</option>
            </select>
          </div>

          {hasActiveFilters ? (
            <button type="button" className="nt-tasks-filter-reset" onClick={onResetFilters}>
              Reset filter
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

interface MobileTaskTabsProps {
  active: TaskStatus
  onTabChange: (status: TaskStatus) => void
  counts: Record<TaskStatus, number>
  tasks: Task[]
  pendingIds: Set<number>
  handlers: TaskHandlers
}

function MobileTaskTabs({
  active,
  onTabChange,
  counts,
  tasks,
  pendingIds,
  handlers,
}: MobileTaskTabsProps) {
  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number

    if (event.key === 'ArrowRight') nextIndex = (index + 1) % STATUS_ORDER.length
    else if (event.key === 'ArrowLeft')
      nextIndex = (index - 1 + STATUS_ORDER.length) % STATUS_ORDER.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = STATUS_ORDER.length - 1
    else return

    event.preventDefault()
    const nextStatus = STATUS_ORDER[nextIndex]
    onTabChange(nextStatus)
    window.setTimeout(() => {
      document.getElementById(`nt-task-tab-${nextStatus}`)?.focus()
    }, 0)
  }

  return (
    <div className="nt-tasks-mobile">
      <div className="nt-tasks-tabs" role="tablist" aria-label="Status tugas">
        {STATUS_ORDER.map((status, index) => {
          const selected = active === status
          return (
            <button
              key={status}
              id={`nt-task-tab-${status}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="nt-task-tabpanel"
              tabIndex={selected ? 0 : -1}
              className={`nt-tasks-tab${selected ? ' is-active' : ''}`}
              onClick={() => onTabChange(status)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              <span
                className={`nt-task-status__dot nt-task-status__dot--${status}`}
                aria-hidden="true"
              />
              {TASK_STATUS_LABELS[status]}
              <span className="nt-tasks-tab__count">{counts[status]}</span>
            </button>
          )
        })}
      </div>

      <div
        id="nt-task-tabpanel"
        role="tabpanel"
        aria-labelledby={`nt-task-tab-${active}`}
        className="nt-tasks-tabpanel"
      >
        {tasks.length === 0 ? (
          <div className="nt-tasks-list nt-tasks-list--empty">
            <p className="nt-tasks-column-empty">Tidak ada tugas di status ini.</p>
          </div>
        ) : (
          <div className="nt-tasks-list">
            {tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                pending={pendingIds.has(task.id)}
                {...handlers}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function TasksPage() {
  const isMobile = useMediaQuery('(max-width: 767.98px)')
  const searchRef = useRef<HTMLInputElement>(null)

  const [tasks, setTasks] = useState<Task[]>([])
  const [targetOptions, setTargetOptions] = useState<TargetOption[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [targetFilter, setTargetFilter] = useState('all')
  const [dueFilter, setDueFilter] = useState<DueFilter>('all')
  const [sort, setSort] = useState<SortOption>('deadline')
  const [view, setView] = useState<'board' | 'list'>('board')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [mobileTab, setMobileTab] = useState<TaskStatus>('todo')

  const [detail, setDetail] = useState<Task | null>(null)
  const [form, setForm] = useState<FormState | null>(null)
  const [deleting, setDeleting] = useState<Task | null>(null)
  const [archiveOpen, setArchiveOpen] = useState(false)

  const pendingRef = useRef<Set<number>>(new Set())
  const [pendingIds, setPendingIds] = useState<Set<number>>(() => new Set())

  useEffect(() => {
    document.title = 'NextTask | Tugas'

    let cancelled = false

    // Ditunda satu tick agar pemuatan data tidak memicu cascading render.
    const timer = window.setTimeout(() => {
      const load = async () => {
        const [tasksResult, optionsResult] = await Promise.allSettled([
          taskService.getTasks(),
          targetService.getTargetOptions(),
        ])

        if (cancelled) return

        if (tasksResult.status === 'fulfilled') {
          setTasks(tasksResult.value.data)
          setError('')
        } else {
          setError(getApiError(tasksResult.reason, 'Gagal memuat tugas. Coba lagi.'))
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

  // Sinkronkan daftar saat tugas dibuat dari dialog Quick Add di shell.
  useEffect(() => {
    const handleChanged = () => {
      const refresh = async () => {
        const [tasksResult, optionsResult] = await Promise.allSettled([
          taskService.getTasks(),
          targetService.getTargetOptions(),
        ])

        if (tasksResult.status === 'fulfilled') {
          setTasks(tasksResult.value.data)
        } else {
          toast.error(getApiError(tasksResult.reason, 'Daftar tugas belum tersegarkan.'))
        }

        if (optionsResult.status === 'fulfilled') {
          setTargetOptions(optionsResult.value.data)
        }
      }

      void refresh()
    }

    window.addEventListener('tasks:changed', handleChanged)
    return () => window.removeEventListener('tasks:changed', handleChanged)
  }, [])

  // Pintasan "/" untuk fokus ke pencarian, selama tidak sedang mengetik atau membuka dialog.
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

  const baseFilteredTasks = useMemo(() => {
    const term = query.trim().toLowerCase()

    const filtered = tasks.filter((task) => {
      const matchesQuery =
        !term ||
        task.title.toLowerCase().includes(term) ||
        (task.target?.title ?? '').toLowerCase().includes(term)

      const matchesTarget =
        targetFilter === 'all' ||
        (targetFilter === 'none'
          ? task.target_id === null
          : task.target_id === Number(targetFilter.replace('target:', '')))

      return matchesQuery && matchesTarget && matchesDueFilter(task, dueFilter)
    })

    return [...filtered].sort((a, b) => {
      if (sort === 'title') {
        return (
          a.title.localeCompare(b.title, 'id', { sensitivity: 'base' }) || a.id - b.id
        )
      }

      if (sort === 'newest') {
        const diff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        return diff !== 0 ? diff : b.id - a.id
      }

      if (!a.due_date && !b.due_date) return b.id - a.id
      if (!a.due_date) return 1
      if (!b.due_date) return -1

      const diff = new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
      return diff !== 0 ? diff : b.id - a.id
    })
  }, [tasks, query, targetFilter, dueFilter, sort])

  const counts = useMemo<Record<TaskStatus, number>>(
    () => ({
      todo: baseFilteredTasks.filter((task) => task.status === 'todo').length,
      in_progress: baseFilteredTasks.filter((task) => task.status === 'in_progress').length,
      done: baseFilteredTasks.filter((task) => task.status === 'done').length,
    }),
    [baseFilteredTasks],
  )

  const desktopStatusTasks =
    statusFilter === 'all'
      ? baseFilteredTasks
      : baseFilteredTasks.filter((task) => task.status === statusFilter)

  const displayedTotal = isMobile ? baseFilteredTasks.length : desktopStatusTasks.length
  const mobileTasks = baseFilteredTasks.filter((task) => task.status === mobileTab)
  const visibleStatuses: TaskStatus[] =
    statusFilter === 'all' ? STATUS_ORDER : [statusFilter]

  const hasActiveFilters =
    query.trim() !== '' ||
    targetFilter !== 'all' ||
    dueFilter !== 'all' ||
    (!isMobile && statusFilter !== 'all')

  const filterCount =
    (targetFilter !== 'all' ? 1 : 0) +
    (dueFilter !== 'all' ? 1 : 0) +
    (!isMobile && statusFilter !== 'all' ? 1 : 0)

  const resetFilters = () => {
    setQuery('')
    setStatusFilter('all')
    setTargetFilter('all')
    setDueFilter('all')
    setSort('deadline')
  }

  const handleTaskUpdated = (updated: Task) => {
    setTasks((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    )
    setDetail((current) => (current && current.id === updated.id ? updated : current))
  }

  const persistStatus = async (task: Task, next: TaskStatus): Promise<Task | null> => {
    if (pendingRef.current.has(task.id)) return null

    pendingRef.current.add(task.id)
    setPendingIds(new Set(pendingRef.current))

    const previousStatus = task.status

    setTasks((current) =>
      current.map((item) => (item.id === task.id ? { ...item, status: next } : item)),
    )
    setDetail((current) =>
      current && current.id === task.id ? { ...current, status: next } : current,
    )

    try {
      const response = await taskService.updateStatus(task.id, { status: next })
      const updated = preserveTarget(
        { ...task, ...response.data, status: response.data.status ?? next },
        task,
      )
      setTasks((current) =>
        current.map((item) => (item.id === task.id ? updated : item)),
      )
      setDetail((current) => (current && current.id === task.id ? updated : current))
      return updated
    } catch (err) {
      setTasks((current) =>
        current.map((item) =>
          item.id === task.id ? { ...item, status: previousStatus } : item,
        ),
      )
      setDetail((current) =>
        current && current.id === task.id ? { ...current, status: previousStatus } : current,
      )
      toast.error(getApiError(err, 'Status belum tersimpan. Coba lagi.'))
      return null
    } finally {
      pendingRef.current.delete(task.id)
      setPendingIds(new Set(pendingRef.current))
    }
  }

  const undoComplete = async (task: Task, previousStatus: TaskStatus) => {
    const restored = await persistStatus(task, previousStatus)
    if (restored) toast.success('Penyelesaian diurungkan.')
  }

  const handleToggle = async (task: Task) => {
    if (pendingRef.current.has(task.id)) return

    if (task.status === 'done') {
      const updated = await persistStatus(task, 'todo')
      if (updated) toast.success('Tugas dibuka kembali.')
      return
    }

    const previousStatus = task.status
    const updated = await persistStatus(task, 'done')
    if (!updated) return

    const toastId = toast.success(
      <span>
        Tugas selesai.{' '}
        <button
          type="button"
          className="nt-toast-action"
          onClick={() => {
            toast.dismiss(toastId)
            void undoComplete(updated, previousStatus)
          }}
        >
          Urungkan
        </button>
      </span>,
      { autoClose: 6000 },
    )
  }

  const handleStatusChange = async (task: Task, next: TaskStatus) => {
    if (task.status === next) return
    const updated = await persistStatus(task, next)
    if (updated) toast.success('Status tugas diperbarui.')
  }

  const handleSaved = (saved: Task, mode: 'create' | 'edit') => {
    if (mode === 'edit') {
      handleTaskUpdated(saved)
      toast.success('Tugas diperbarui.')
      return
    }

    setTasks((current) => [saved, ...current])
    const toastId = toast.success(
      <span>
        Tugas ditambahkan.{' '}
        <button
          type="button"
          className="nt-toast-action"
          onClick={() => {
            toast.dismiss(toastId)
            setDetail(saved)
          }}
        >
          Lihat
        </button>
      </span>,
      { autoClose: 5000 },
    )
  }

  const undoArchive = async (task: Task) => {
    try {
      const response = await taskService.unarchiveTask(task.id)
      const restored = preserveTarget({ ...task, ...response.data }, task)

      setTasks((current) =>
        current.some((item) => item.id === restored.id)
          ? current.map((item) => (item.id === restored.id ? restored : item))
          : [restored, ...current],
      )
      toast.success('Tugas dikembalikan.')
    } catch (err) {
      toast.error(getApiError(err, 'Gagal mengurungkan. Coba lagi.'))
    }
  }

  const handleArchive = async (task: Task) => {
    const previousTasks = tasks

    setDetail((current) => (current && current.id === task.id ? null : current))
    setTasks((current) => current.filter((item) => item.id !== task.id))

    try {
      await taskService.archiveTask(task.id)
      toast.success(
        <span>
          Tugas diarsipkan.{' '}
          <button
            type="button"
            className="nt-toast-action"
            onClick={() => {
              toast.dismiss()
              void undoArchive(task)
            }}
          >
            Urungkan
          </button>
        </span>,
        { autoClose: 6000 },
      )
    } catch (err) {
      setTasks(previousTasks)
      toast.error(getApiError(err, 'Gagal mengarsipkan tugas. Coba lagi.'))
    }
  }

  const handleDeleted = (task: Task) => {
    setDetail((current) => (current && current.id === task.id ? null : current))
    setTasks((current) => current.filter((item) => item.id !== task.id))
  }

  const handleUnarchived = (task: Task) => {
    setTasks((current) =>
      current.some((item) => item.id === task.id)
        ? current.map((item) => (item.id === task.id ? task : item))
        : [task, ...current],
    )
    setDetail((current) => (current && current.id === task.id ? task : current))
  }

  const handleRearchived = (task: Task) => {
    setDetail((current) => (current && current.id === task.id ? null : current))
    setTasks((current) => current.filter((item) => item.id !== task.id))
  }

  const handlers: TaskHandlers = {
    onOpen: setDetail,
    onToggle: (task) => {
      void handleToggle(task)
    },
    onEdit: (task) => {
      setDetail(null)
      setForm({ mode: 'edit', task })
    },
    onStatusChange: (task, status) => {
      void handleStatusChange(task, status)
    },
    onArchive: (task) => {
      void handleArchive(task)
    },
    onDelete: (task) => {
      setDetail(null)
      setDeleting(task)
    },
  }

  const introActions = {
    onArchive: () => setArchiveOpen(true),
    onCreate: () => setForm({ mode: 'create' }),
  }

  if (isLoading) {
    return (
      <MainLayout title="Tugas">
        <div className="nt-tasks-page">
          <TasksIntro summary="Memuat tugas…" />
          <TasksSkeleton isMobile={isMobile} />
        </div>
      </MainLayout>
    )
  }

  if (error) {
    return (
      <MainLayout title="Tugas">
        <div className="nt-tasks-page">
          <TasksIntro summary="Daftar tugas belum bisa dimuat." actions={introActions} />

          <div className="nt-tasks-error" role="alert">
            <span className="nt-tasks-error__icon" aria-hidden="true">
              <i className="bi bi-cloud-slash" />
            </span>
            <p className="nt-tasks-error__title">Tugas belum bisa dimuat</p>
            <p className="nt-tasks-error__text">
              {error || 'Terjadi kendala saat mengambil tugas. Periksa koneksi lalu coba lagi.'}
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
    <MainLayout title="Tugas">
      <div className="nt-tasks-page">
        <TasksIntro summary={buildSummary(tasks)} actions={introActions} />

        {tasks.length === 0 ? (
          <div className="nt-tasks-surface">
            <EmptyState
              icon="bi-check2-square"
              title="Belum ada tugas."
              description="Mulai dari satu langkah kecil. Tambahkan tugas pertama untuk hari ini."
              action={
                <Button icon="bi-plus-lg" onClick={() => setForm({ mode: 'create' })}>
                  Tambah tugas pertama
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <TasksToolbar
              searchRef={searchRef}
              query={query}
              onQueryChange={setQuery}
              filtersOpen={filtersOpen}
              onToggleFilters={() => setFiltersOpen((current) => !current)}
              filterCount={filterCount}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              targetFilter={targetFilter}
              onTargetFilterChange={setTargetFilter}
              dueFilter={dueFilter}
              onDueFilterChange={setDueFilter}
              sort={sort}
              onSortChange={setSort}
              view={view}
              onViewChange={setView}
              isMobile={isMobile}
              targetOptions={targetOptions}
              hasActiveFilters={hasActiveFilters}
              onResetFilters={resetFilters}
            />

            {hasActiveFilters ? (
              <div className="nt-tasks-result">
                <span>
                  Menampilkan {displayedTotal} dari {tasks.length} tugas. Pencarian dan filter
                  mencakup seluruh tugas yang dimuat.
                </span>
                <button type="button" className="nt-tasks-result__reset" onClick={resetFilters}>
                  Reset
                </button>
              </div>
            ) : null}

            {displayedTotal === 0 ? (
              <div className="nt-tasks-surface">
                <EmptyState
                  icon="bi-search"
                  title="Tidak ada tugas yang cocok."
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
            ) : isMobile ? (
              <MobileTaskTabs
                active={mobileTab}
                onTabChange={setMobileTab}
                counts={counts}
                tasks={mobileTasks}
                pendingIds={pendingIds}
                handlers={handlers}
              />
            ) : view === 'list' ? (
              <div className="nt-tasks-list" aria-label="Daftar tugas">
                {desktopStatusTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    pending={pendingIds.has(task.id)}
                    {...handlers}
                  />
                ))}
              </div>
            ) : (
              <div
                className={`nt-tasks-board${
                  visibleStatuses.length === 1 ? ' nt-tasks-board--single' : ''
                }`}
              >
                {visibleStatuses.map((status) => {
                  const columnTasks = baseFilteredTasks.filter(
                    (task) => task.status === status,
                  )
                  return (
                    <section
                      key={status}
                      className="nt-board-col"
                      aria-labelledby={`nt-board-col-${status}`}
                    >
                      <div className="nt-board-col__head">
                        <h3 className="nt-board-col__title" id={`nt-board-col-${status}`}>
                          <span
                            className={`nt-task-status__dot nt-task-status__dot--${status}`}
                            aria-hidden="true"
                          />
                          {TASK_STATUS_LABELS[status]}
                        </h3>
                        <span className="nt-board-col__count">{counts[status]}</span>
                      </div>
                      <div className="nt-board-col__list">
                        {columnTasks.map((task) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            pending={pendingIds.has(task.id)}
                            {...handlers}
                          />
                        ))}
                        {columnTasks.length === 0 ? (
                          <p className="nt-board-col__empty">
                            Tidak ada tugas di kolom ini.
                          </p>
                        ) : null}
                      </div>
                    </section>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>

      {detail ? (
        <TaskDetailDrawer
          key={detail.id}
          task={detail}
          onClose={() => setDetail(null)}
          onUpdated={handleTaskUpdated}
          onEdit={(task) => {
            setDetail(null)
            setForm({ mode: 'edit', task })
          }}
          onArchive={(task) => {
            void handleArchive(task)
          }}
          onDelete={(task) => {
            setDetail(null)
            setDeleting(task)
          }}
        />
      ) : null}

      {form ? (
        <TaskFormDialog
          key={`${form.mode}-${form.task?.id ?? 'new'}`}
          mode={form.mode}
          task={form.task}
          targetOptions={targetOptions}
          onClose={() => setForm(null)}
          onSaved={handleSaved}
        />
      ) : null}

      {deleting ? (
        <DeleteTaskDialog
          task={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={handleDeleted}
        />
      ) : null}

      {archiveOpen ? (
        <TaskArchiveDrawer
          onClose={() => setArchiveOpen(false)}
          onUnarchived={handleUnarchived}
          onRearchived={handleRearchived}
        />
      ) : null}
    </MainLayout>
  )
}
