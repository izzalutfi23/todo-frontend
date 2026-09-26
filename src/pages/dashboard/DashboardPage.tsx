import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import MainLayout from '../../components/layout/MainLayout'
import { useAuth } from '../../context/AuthContext'
import { dashboardService } from '../../services/dashboard'
import type { DashboardData, Task } from '../../types/dashboard'

export default function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'NextTask | Dashboard'
  }, [])

  useEffect(() => {
    fetchDashboard()
  }, [])

  const fetchDashboard = async () => {
    setIsLoading(true)
    setError('')
    try {
      const response = await dashboardService.getDashboard()
      setData(response.data)
    } catch (err) {
      setError('Gagal memuat dashboard')
    } finally {
      setIsLoading(false)
    }
  }

  // Format date helper
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  // Format date short
  const formatDateShort = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
  }

  // Get greeting based on time
  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Selamat Pagi'
    if (hour < 18) return 'Selamat Siang'
    return 'Selamat Malam'
  }

  // Get status badge class
  const getStatusBadge = (status: Task['status']) => {
    switch (status) {
      case 'done':
        return 'bg-success bg-opacity-10 text-success'
      case 'in_progress':
        return 'bg-warning bg-opacity-10 text-warning'
      default:
        return 'bg-secondary bg-opacity-10 text-secondary'
    }
  }

  // Get status text
  const getStatusText = (status: Task['status']) => {
    switch (status) {
      case 'done':
        return 'Selesai'
      case 'in_progress':
        return 'Sedang Dikerjakan'
      default:
        return 'Todo'
    }
  }

  if (isLoading) {
    return (
      <MainLayout title="Dashboard">
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
          <div className="text-center">
            <div className="spinner-border text-primary mb-3" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-muted">Memuat dashboard...</p>
          </div>
        </div>
      </MainLayout>
    )
  }

  if (error || !data) {
    return (
      <MainLayout title="Dashboard">
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
          <div className="text-center">
            <div className="text-danger mb-3">
              <i className="bi bi-exclamation-circle" style={{ fontSize: '3rem' }}></i>
            </div>
            <p className="text-muted">{error || 'Gagal memuat data'}</p>
            <button className="btn btn-primary btn-sm" onClick={fetchDashboard}>
              <i className="bi bi-arrow-clockwise me-1"></i>
              Coba Lagi
            </button>
          </div>
        </div>
      </MainLayout>
    )
  }

  const userName = user?.name?.split(' ')[0] || 'User'

  return (
    <MainLayout title="Dashboard">
      {/* Salam */}
      <div className="mb-4 mt-3">
        <h4 className="fw-bold mb-1">{getGreeting()}, {userName}! 👋</h4>
        <p className="text-muted small">Berikut adalah ringkasan produktivitas Anda hari ini.</p>
      </div>

      {/* WIDGET STATISTIK */}
      <div className="row g-3 mb-4">
        {/* Target Aktif */}
        <div className="col-6 col-lg-3">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body">
              <div className="d-flex align-items-center mb-2">
                <div className="bg-primary bg-opacity-10 text-primary rounded p-2 me-2">
                  <i className="bi bi-bullseye fs-5"></i>
                </div>
                <h6 className="card-title text-muted mb-0 small fw-medium">Target Aktif</h6>
              </div>
              <h3 className="fw-bold mb-0">
                {data.stats.active_targets}
                <span className="text-muted fs-6 fw-normal">/ {data.stats.total_targets}</span>
              </h3>
            </div>
          </div>
        </div>

        {/* Tugas Selesai */}
        <div className="col-6 col-lg-3">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body">
              <div className="d-flex align-items-center mb-2">
                <div className="bg-success bg-opacity-10 text-success rounded p-2 me-2">
                  <i className="bi bi-check-circle fs-5"></i>
                </div>
                <h6 className="card-title text-muted mb-0 small fw-medium">Tugas Selesai</h6>
              </div>
              <h3 className="fw-bold mb-0">
                {data.stats.completed_tasks}
                <span className="text-muted fs-6 fw-normal">/ {data.stats.total_tasks}</span>
              </h3>
            </div>
          </div>
        </div>

        {/* Tugas Terlambat */}
        <div className="col-6 col-lg-3">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body">
              <div className="d-flex align-items-center mb-2">
                <div className="bg-danger bg-opacity-10 text-danger rounded p-2 me-2">
                  <i className="bi bi-exclamation-triangle fs-5"></i>
                </div>
                <h6 className="card-title text-muted mb-0 small fw-medium">Tugas Terlambat</h6>
              </div>
              <h3 className={`fw-bold mb-0 ${data.stats.overdue_tasks > 0 ? 'text-danger' : ''}`}>
                {data.stats.overdue_tasks}
              </h3>
            </div>
          </div>
        </div>

        {/* Total Catatan */}
        <div className="col-6 col-lg-3">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body">
              <div className="d-flex align-items-center mb-2">
                <div className="bg-warning bg-opacity-10 text-warning rounded p-2 me-2">
                  <i className="bi bi-journal-text fs-5"></i>
                </div>
                <h6 className="card-title text-muted mb-0 small fw-medium">Total Catatan</h6>
              </div>
              <h3 className="fw-bold mb-0">{data.stats.total_notes}</h3>
            </div>
          </div>
        </div>
      </div>

      {/* LAYOUT UTAMA */}
      <div className="row g-4">
        {/* KOLOM KIRI - Tugas */}
        <div className="col-lg-7 col-xl-8">
          {/* Tugas Terlambat */}
          {data.overdue_tasks.length > 0 && (
            <>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold text-danger mb-0">Butuh Perhatian (Overdue)</h6>
              </div>
              <div className="card border-0 shadow-sm rounded-4 mb-4">
                <ul className="list-group list-group-flush rounded-4">
                  {data.overdue_tasks.map((task) => (
                    <li key={task.id} className="list-group-item d-flex justify-content-between align-items-start p-3 border-bottom-1">
                      <div className="flex-grow-1">
                        <h6 className="mb-1 text-dark fw-medium">{task.title}</h6>
                        <div className="d-flex gap-2 text-muted small flex-wrap">
                          <span className="text-danger fw-medium">
                            <i className="bi bi-calendar-x me-1"></i>
                            {formatDate(task.due_date)}
                          </span>
                          {task.target && (
                            <>
                              <span>•</span>
                              <span className="badge bg-light text-dark border">{task.target.title}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {/* Tugas Hari Ini */}
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="fw-bold mb-0">Fokus Hari Ini</h6>
            <Link to="/tasks" className="text-decoration-none small text-primary">Lihat Semua</Link>
          </div>
          <div className="card border-0 shadow-sm rounded-4">
            {data.today_tasks.length > 0 ? (
              <ul className="list-group list-group-flush rounded-4">
                {data.today_tasks.map((task, index) => (
                  <li
                    key={task.id}
                    className={`list-group-item d-flex justify-content-between align-items-start p-3 ${index === data.today_tasks.length - 1 ? 'border-bottom-0' : ''}`}
                  >
                    <div className="flex-grow-1">
                      <h6 className="mb-1 text-dark fw-medium">{task.title}</h6>
                      <div className="d-flex gap-2 text-muted small flex-wrap">
                        <span>
                          <i className="bi bi-calendar-event me-1"></i>
                          {formatDateShort(task.due_date)}
                        </span>
                        {task.target && (
                          <>
                            <span>•</span>
                            <span className={`badge ${getStatusBadge(task.status)}`}>
                              {getStatusText(task.status)}
                            </span>
                            <span>•</span>
                            <span className="badge bg-light text-dark border">{task.target.title}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="card-body text-center py-5">
                <div className="text-success mb-3">
                  <i className="bi bi-check-circle" style={{ fontSize: '3rem' }}></i>
                </div>
                <h6 className="fw-medium text-muted">Tidak ada tugas hari ini</h6>
                <p className="text-muted small mb-0">Semua tugas sudah selesai. Hebat!</p>
              </div>
            )}
          </div>
        </div>

        {/* KOLOM KANAN - Target & Catatan */}
        <div className="col-lg-5 col-xl-4">
          {/* Target Mendatang */}
          <h6 className="fw-bold mb-3">Target Mendatang</h6>
          <div className="card border-0 shadow-sm rounded-4 mb-4">
            <div className="card-body p-3">
              {data.upcoming_targets.length > 0 ? (
                data.upcoming_targets.map((target, index) => (
                  <div key={target.id} className={index > 0 ? 'mt-3 pt-3 border-top' : ''}>
                    <div className="d-flex justify-content-between mb-1">
                      <span className="fw-medium small text-dark">{target.title}</span>
                      <span className={`small fw-bold ${target.progress === 100 ? 'text-success' : 'text-primary'}`}>
                        {target.progress}%
                      </span>
                    </div>
                    <div className="progress mb-1" style={{ height: '6px' }}>
                      <div
                        className={`progress-bar rounded-pill ${target.progress === 100 ? 'bg-success' : 'bg-primary'}`}
                        role="progressbar"
                        style={{ width: `${target.progress}%` }}
                        aria-valuenow={target.progress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      ></div>
                    </div>
                    <p className="text-muted mb-0" style={{ fontSize: '0.7rem' }}>
                      <i className="bi bi-calendar-check me-1"></i>
                      Deadline: {formatDateShort(target.deadline)}
                      {target.total_tasks > 0 && (
                        <> ({target.completed_tasks}/{target.total_tasks} Tugas)</>
                      )}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-muted text-center py-3 mb-0">Tidak ada target mendatang</p>
              )}
            </div>
          </div>

          {/* Catatan Disematkan */}
          <h6 className="fw-bold mb-3">Catatan Disematkan</h6>
          {data.pinned_notes.length > 0 ? (
            <div className="row g-2">
              {data.pinned_notes.map((note, index) => (
                <div key={note.id} className="col-6 col-lg-12">
                  <div className={`card ${index === 0 ? 'bg-warning bg-opacity-10 border-warning border-opacity-25' : 'bg-primary bg-opacity-10 border-primary border-opacity-25'} rounded-3 h-100`}>
                    <div className="card-body p-3">
                      <div className="d-flex justify-content-between align-items-start mb-1">
                        <h6 className="fw-bold text-dark small mb-0 lh-sm">{note.title}</h6>
                        <i className={`bi bi-pin-angle-fill ${index === 0 ? 'text-warning' : 'text-primary'}`}></i>
                      </div>
                      <p className="text-muted mb-0 mt-2" style={{ fontSize: '0.75rem' }}>
                        Terakhir diubah: {formatDateShort(note.updated_at)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body text-center py-4">
                <div className="text-muted mb-2">
                  <i className="bi bi-journal-text" style={{ fontSize: '2rem' }}></i>
                </div>
                <p className="text-muted small mb-0">Belum ada catatan</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  )
}
