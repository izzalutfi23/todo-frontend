import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import MainLayout from '../../components/layout/MainLayout'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import Skeleton from '../../components/ui/Skeleton'
import StatCard from '../../components/dashboard/StatCard'
import DetailDrawer, { type DashboardDetail } from '../../components/dashboard/DetailDrawer'
import { useAuth } from '../../context/AuthContext'
import { dashboardService } from '../../services/dashboard'
import { taskService } from '../../services/task'
import { getApiError } from '../../utils/apiError'
import { formatDueDate, formatLongDate, formatRelativeTime } from '../../utils/date'
import { getTaskStatusLabel } from '../../constants/status'
import type { DashboardData, Task } from '../../types/dashboard'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Selamat pagi'
  if (hour < 18) return 'Selamat siang'
  return 'Selamat malam'
}

function openQuickAdd() {
  window.dispatchEvent(new Event('quickadd:open'))
}

interface DashboardIntroProps {
  name: string
  todayCount: number
  overdueCount: number
  summary?: string
}

function buildSummary(todayCount: number, overdueCount: number) {
  const today =
    todayCount > 0
      ? `${todayCount} tugas jatuh tempo hari ini.`
      : 'Tidak ada tugas jatuh tempo hari ini.'

  if (overdueCount > 0) {
    return `${today} ${overdueCount} tugas sudah lewat tenggat.`
  }

  return today
}

function DashboardIntro({ name, todayCount, overdueCount, summary }: DashboardIntroProps) {
  return (
    <section className="nt-dash-intro" aria-label="Ringkasan hari ini">
      <div>
        <p className="nt-dash-intro__greeting">
          {getGreeting()}
          {name ? `, ${name}` : ''}.
        </p>
        <p className="nt-dash-intro__subtitle">
          {summary ?? buildSummary(todayCount, overdueCount)}
        </p>
      </div>

      <div className="nt-dash-intro__right">
        <span className="nt-dash-intro__date">
          <i className="bi bi-calendar3" aria-hidden="true" />
          {formatLongDate(new Date().toISOString())}
        </span>
      </div>
    </section>
  )
}

function DashboardSkeleton() {
  return (
    <div className="nt-dash-skeleton" aria-busy="true">
      <span className="nt-sr-only" role="status">
        Memuat dashboard…
      </span>

      <div className="nt-dash-skeleton__intro">
        <div className="nt-dash-skeleton__lines">
          <Skeleton width="260px" height="30px" radius="8px" />
          <Skeleton width="200px" height="16px" radius="6px" />
        </div>
        <Skeleton width="150px" height="38px" radius="10px" />
      </div>

      <Skeleton width="100%" height="112px" radius="16px" />

      <div className="nt-dash-content">
        <div className="nt-dash-main">
          <Skeleton className="nt-dash-skeleton__card" width="100%" height="300px" />
          <Skeleton className="nt-dash-skeleton__card" width="100%" height="170px" />
        </div>
        <div className="nt-dash-side">
          <Skeleton className="nt-dash-skeleton__card" width="100%" height="250px" />
          <Skeleton className="nt-dash-skeleton__card" width="100%" height="170px" />
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [completedIds, setCompletedIds] = useState<Set<number>>(() => new Set())
  const [detail, setDetail] = useState<DashboardDetail | null>(null)

  useEffect(() => {
    document.title = 'NextTask | Dashboard'

    let cancelled = false

    // Ditunda satu tick agar pemuatan data tidak memicu cascading render.
    const timer = window.setTimeout(() => {
      const load = async () => {
        try {
          const response = await dashboardService.getDashboard()
          if (cancelled) return
          setData(response.data)
          setError('')
        } catch (err) {
          if (cancelled) return
          setError(getApiError(err, 'Gagal memuat dashboard. Coba lagi.'))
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

  const refreshInBackground = useCallback(async () => {
    try {
      const response = await dashboardService.getDashboard()
      setData(response.data)
      setCompletedIds(new Set())
    } catch {
      // Penyegaran latar tidak boleh mengganggu tampilan yang sudah ada.
    }
  }, [])

  // Sinkronkan ringkasan saat tugas dibuat dari dialog tambah cepat.
  useEffect(() => {
    const handleTasksChanged = () => {
      void refreshInBackground()
    }

    window.addEventListener('tasks:changed', handleTasksChanged)
    return () => window.removeEventListener('tasks:changed', handleTasksChanged)
  }, [refreshInBackground])

  const retry = () => {
    setIsLoading(true)
    setError('')
    setReloadToken((current) => current + 1)
  }

  const handleComplete = async (task: Task) => {
    const previousStatus = task.status
    setCompletedIds((current) => new Set(current).add(task.id))

    try {
      await taskService.updateStatus(task.id, { status: 'done' })

      toast.success(
        <span>
          Tugas selesai.{' '}
          <button
            type="button"
            className="nt-toast-action"
            onClick={() => {
              toast.dismiss()
              void handleUndo(task.id, previousStatus)
            }}
          >
            Urungkan
          </button>
        </span>,
        { autoClose: 6000 },
      )

      void refreshInBackground()
    } catch (err) {
      setCompletedIds((current) => {
        const next = new Set(current)
        next.delete(task.id)
        return next
      })
      toast.error(getApiError(err, 'Gagal menyelesaikan tugas. Coba lagi.'))
    }
  }

  const handleUndo = async (taskId: number, previousStatus: Task['status']) => {
    try {
      await taskService.updateStatus(taskId, { status: previousStatus })
      setCompletedIds((current) => {
        const next = new Set(current)
        next.delete(taskId)
        return next
      })
      await refreshInBackground()
      toast.success('Tugas dikembalikan.')
    } catch (err) {
      toast.error(getApiError(err, 'Gagal mengurungkan. Coba lagi.'))
    }
  }

  const userName = user?.name?.trim().split(/\s+/)[0] || ''

  if (isLoading) {
    return (
      <MainLayout title="Dashboard">
        <DashboardSkeleton />
      </MainLayout>
    )
  }

  if (error || !data) {
    return (
      <MainLayout title="Dashboard">
        <div className="nt-dash">
          <DashboardIntro
            name={userName}
            todayCount={0}
            overdueCount={0}
            summary="Ringkasan hari ini belum bisa dimuat."
          />

          <div className="nt-dash-error" role="alert">
            <span className="nt-dash-error__icon" aria-hidden="true">
              <i className="bi bi-cloud-slash" />
            </span>
            <p className="nt-dash-error__title">Dashboard belum bisa dimuat</p>
            <p className="nt-dash-error__text">
              {error || 'Terjadi kendala saat mengambil ringkasan. Periksa koneksi lalu coba lagi.'}
            </p>
            <Button icon="bi-arrow-clockwise" onClick={retry}>
              Coba lagi
            </Button>
          </div>
        </div>
      </MainLayout>
    )
  }

  const { stats } = data
  const todayTasks = data.today_tasks.filter((task) => !completedIds.has(task.id))
  const overdueTasks = data.overdue_tasks.filter((task) => !completedIds.has(task.id))
  const overduePreview = overdueTasks.slice(0, 5)
  const recentTasks = data.recent_tasks
    .filter((task) => !completedIds.has(task.id))
    .slice(0, 5)

  const completedTotal = Math.min(stats.total_tasks, stats.completed_tasks + completedIds.size)
  const overdueCount = overdueTasks.length
  const weeklyCompleted = stats.completed_this_week + completedIds.size

  const detailKey = detail
    ? detail.type === 'task'
      ? `task-${detail.task.id}`
      : detail.type === 'note'
        ? `note-${detail.note.id}`
        : `target-${detail.target.id}`
    : ''

  return (
    <MainLayout title="Dashboard">
      <div className="nt-dash">
        <DashboardIntro
          name={userName}
          todayCount={todayTasks.length}
          overdueCount={overdueCount}
        />

        <div className="nt-dash-stats">
          <StatCard
            label="Target aktif"
            value={stats.active_targets}
            suffix={`/ ${stats.total_targets}`}
            insight={
              stats.active_targets > 0
                ? `${stats.active_targets} target berjalan`
                : 'Belum ada target berjalan'
            }
          />

          <StatCard
            label="Tugas selesai"
            tone="emerald"
            value={completedTotal}
            suffix={`/ ${stats.total_tasks}`}
            insight={
              weeklyCompleted > 0
                ? `+${weeklyCompleted} selesai minggu ini`
                : 'Belum ada progres minggu ini'
            }
          />

          <StatCard
            label="Terlambat"
            tone="rose"
            value={overdueCount}
            danger={overdueCount > 0}
            insight={overdueCount > 0 ? 'Perlu ditindaklanjuti' : 'Tidak ada keterlambatan'}
          />

          <StatCard
            label="Catatan"
            value={stats.total_notes}
            insight={
              data.pinned_notes.length > 0
                ? `${data.pinned_notes.length} catatan tersemat`
                : 'Belum ada catatan tersemat'
            }
          />
        </div>

        <div className="nt-dash-content">
          <div className="nt-dash-main">
            <section className="nt-dash-widget" aria-labelledby="dash-focus-title">
              <div className="nt-dash-widget__header">
                <h2 className="nt-dash-widget__title" id="dash-focus-title">
                  <i className="bi bi-sun" aria-hidden="true" />
                  Fokus hari ini
                </h2>
                <Link to="/tasks" className="nt-dash-link">
                  Lihat semua
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </div>

              {todayTasks.length > 0 ? (
                <div className="nt-dash-widget__body nt-dash-widget__body--flush">
                  {todayTasks.map((task) => (
                    <div key={task.id} className="nt-dash-task">
                      <button
                        type="button"
                        className={`nt-dash-check${task.status === 'done' ? ' is-done' : ''}`}
                        aria-label={
                          task.status === 'done'
                            ? `Tugas selesai: ${task.title}`
                            : `Tandai selesai: ${task.title}`
                        }
                        disabled={task.status === 'done'}
                        onClick={() => {
                          if (task.status !== 'done') void handleComplete(task)
                        }}
                      >
                        <i className="bi bi-check-lg" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        className="nt-dash-task__main"
                        onClick={() => setDetail({ type: 'task', task })}
                      >
                        <span className="nt-dash-task__title">{task.title}</span>
                        <span className="nt-dash-task__meta">
                          <span className="nt-dash-due">
                            <i className="bi bi-calendar-event" aria-hidden="true" />
                            {formatDueDate(task.due_date)}
                          </span>
                          {task.target ? (
                            <span className="nt-dash-task__tag">{task.target.title}</span>
                          ) : null}
                          {task.status === 'in_progress' ? (
                            <span className="nt-dash-task__state">Dikerjakan</span>
                          ) : null}
                        </span>
                      </button>

                      <i className="bi bi-chevron-right nt-dash-task__chevron" aria-hidden="true" />
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={data.today_tasks.length > 0 ? 'bi-check2-circle' : 'bi-sun'}
                  title={
                    data.today_tasks.length > 0
                      ? 'Semua tugas hari ini selesai.'
                      : 'Tidak ada tugas hari ini.'
                  }
                  description={
                    data.today_tasks.length > 0
                      ? 'Tidak ada yang tertinggal untuk hari ini.'
                      : 'Tambahkan tugas atau lanjutkan target yang sedang berjalan.'
                  }
                  action={
                    <Button variant="secondary" size="sm" icon="bi-plus-lg" onClick={openQuickAdd}>
                      Tambah tugas
                    </Button>
                  }
                />
              )}
            </section>

            {overdueTasks.length > 0 ? (
              <section
                className="nt-dash-widget nt-dash-widget--overdue"
                aria-labelledby="dash-overdue-title"
              >
                <div className="nt-dash-widget__header">
                  <h2 className="nt-dash-widget__title" id="dash-overdue-title">
                    <i className="bi bi-exclamation-triangle" aria-hidden="true" />
                    Butuh perhatian
                    <span className="nt-dash-widget__count">{overdueTasks.length}</span>
                  </h2>
                  <Link to="/tasks" className="nt-dash-link">
                    Lihat semua
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </div>

                <div className="nt-dash-widget__body nt-dash-widget__body--flush">
                  {overduePreview.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      className="nt-dash-overdue-row"
                      onClick={() => setDetail({ type: 'task', task })}
                    >
                      <span className="nt-dash-overdue-row__icon" aria-hidden="true">
                        <i className="bi bi-exclamation-triangle" />
                      </span>
                      <span className="nt-dash-overdue-row__main">
                        <span className="nt-dash-task__title">{task.title}</span>
                        <span className="nt-dash-task__meta">
                          <span className="nt-dash-due nt-dash-due--danger">
                            <i className="bi bi-calendar-x" aria-hidden="true" />
                            {formatDueDate(task.due_date)}
                          </span>
                          {task.target ? (
                            <span className="nt-dash-task__tag">{task.target.title}</span>
                          ) : null}
                        </span>
                      </span>
                      <i className="bi bi-chevron-right nt-dash-overdue-row__chevron" aria-hidden="true" />
                    </button>
                  ))}

                  {overdueTasks.length > overduePreview.length ? (
                    <p className="nt-dash-more">
                      +{overdueTasks.length - overduePreview.length} tugas terlambat lainnya.
                    </p>
                  ) : null}
                </div>
              </section>
            ) : null}

            <section className="nt-dash-widget" aria-labelledby="dash-activity-title">
              <div className="nt-dash-widget__header">
                <h2 className="nt-dash-widget__title" id="dash-activity-title">
                  <i className="bi bi-activity" aria-hidden="true" />
                  Aktivitas terbaru
                </h2>
                <Link to="/tasks" className="nt-dash-link">
                  Lihat semua
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </div>

              {recentTasks.length > 0 ? (
                <div className="nt-dash-widget__body nt-dash-widget__body--flush">
                  {recentTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      className="nt-dash-activity"
                      onClick={() => setDetail({ type: 'task', task })}
                    >
                      <span
                        className={`nt-dash-activity__dot${
                          task.status === 'done' ? ' is-done' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span className="nt-dash-activity__body">
                        <span className="nt-dash-activity__title">{task.title}</span>
                        <span className="nt-dash-activity__time">
                          {formatRelativeTime(task.updated_at)}
                        </span>
                      </span>
                      <span className="nt-dash-status">{getTaskStatusLabel(task.status)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="nt-dash-widget__body">
                  <p className="nt-dash-empty__text">
                    Belum ada aktivitas. Tugas yang kamu ubah akan muncul di sini.
                  </p>
                </div>
              )}
            </section>
          </div>

          <div className="nt-dash-side">
            <section className="nt-dash-widget" aria-labelledby="dash-targets-title">
              <div className="nt-dash-widget__header">
                <h2 className="nt-dash-widget__title" id="dash-targets-title">
                  <i className="bi bi-bullseye" aria-hidden="true" />
                  Target mendatang
                </h2>
                <Link to="/target" className="nt-dash-link">
                  Lihat semua
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </div>

              {data.upcoming_targets.length > 0 ? (
                <div className="nt-dash-widget__body nt-dash-widget__body--flush">
                  {data.upcoming_targets.map((target) => {
                    const progress = Math.min(100, Math.max(0, target.progress))

                    return (
                      <button
                        key={target.id}
                        type="button"
                        className="nt-dash-target"
                        onClick={() => setDetail({ type: 'target', target })}
                      >
                        <span className="nt-dash-target__top">
                          <span className="nt-dash-target__title">{target.title}</span>
                          <span className="nt-dash-target__percent nt-tabular">
                            {progress}%
                          </span>
                        </span>

                        <span
                          className="nt-dash-progress"
                          role="progressbar"
                          aria-label={`Progres ${target.title}`}
                          aria-valuenow={progress}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <span
                            className={`nt-dash-progress__fill${
                              progress >= 100 ? ' is-done' : ''
                            }`}
                            style={{ width: `${progress}%` }}
                          />
                        </span>

                        <span className="nt-dash-target__meta">
                          <span>
                            <i className="bi bi-calendar-check" aria-hidden="true" />{' '}
                            {formatDueDate(target.deadline)}
                          </span>
                          <span>
                            {target.completed_tasks}/{target.total_tasks} tugas
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <EmptyState
                  icon="bi-bullseye"
                  title="Belum ada target mendatang."
                  description="Target dengan tenggat terdekat akan muncul di sini."
                  action={
                    <Link to="/target" className="nt-btn nt-btn--secondary nt-btn--sm">
                      Lihat target
                    </Link>
                  }
                />
              )}
            </section>

            <section className="nt-dash-widget" aria-labelledby="dash-notes-title">
              <div className="nt-dash-widget__header">
                <h2 className="nt-dash-widget__title" id="dash-notes-title">
                  <i className="bi bi-journal-text" aria-hidden="true" />
                  Catatan tersemat
                </h2>
                <Link to="/notes" className="nt-dash-link">
                  Lihat semua
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </div>

              {data.pinned_notes.length > 0 ? (
                <div className="nt-dash-widget__body nt-dash-widget__body--flush">
                  {data.pinned_notes.slice(0, 3).map((note) => (
                    <button
                      key={note.id}
                      type="button"
                      className="nt-dash-note"
                      onClick={() => setDetail({ type: 'note', note })}
                    >
                      <i
                        className="bi bi-pin-angle-fill nt-dash-note__icon"
                        aria-hidden="true"
                      />
                      <span>
                        <span className="nt-dash-note__title">
                          {note.title || 'Tanpa judul'}
                        </span>
                        <span className="nt-dash-note__meta">
                          Diperbarui {formatRelativeTime(note.updated_at)}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon="bi-journal-text"
                  title="Belum ada catatan tersemat."
                  description="Sematkan catatan penting agar muncul di sini."
                  action={
                    <Link to="/notes" className="nt-btn nt-btn--secondary nt-btn--sm">
                      Buka catatan
                    </Link>
                  }
                />
              )}
            </section>
          </div>
        </div>
      </div>

      {detail ? (
        <DetailDrawer key={detailKey} detail={detail} onClose={() => setDetail(null)} />
      ) : null}
    </MainLayout>
  )
}
