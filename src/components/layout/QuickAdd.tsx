import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import Dialog from '../ui/Dialog'
import Button from '../ui/Button'
import TextField from '../ui/TextField'
import { targetService } from '../../services/target'
import { taskService } from '../../services/task'
import { getApiError } from '../../utils/apiError'

interface TargetOption {
  id: number
  title: string
}

interface QuickAddProps {
  open: boolean
  onClose: () => void
}

export default function QuickAdd({ open, onClose }: QuickAddProps) {
  const navigate = useNavigate()
  const titleRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [targetId, setTargetId] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [targets, setTargets] = useState<TargetOption[]>([])
  const [isLoadingTargets, setIsLoadingTargets] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [titleError, setTitleError] = useState('')

  // Komponen hanya di-mount saat dialog dibuka, jadi state selalu segar.
  useEffect(() => {
    let cancelled = false

    targetService
      .getTargetOptions()
      .then((response) => {
        if (cancelled) return
        setTargets(response.data)
      })
      .catch(() => {
        if (cancelled) return
        setTargets([])
      })
      .finally(() => {
        if (!cancelled) setIsLoadingTargets(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setTitleError('')

    if (!title.trim()) {
      setTitleError('Judul tugas wajib diisi.')
      titleRef.current?.focus()
      return
    }

    setIsSaving(true)
    try {
      await taskService.createTask({
        title: title.trim(),
        target_id: targetId ? Number(targetId) : null,
        due_date: dueDate || undefined,
        status: 'todo',
      })

      window.dispatchEvent(new Event('tasks:changed'))

      const toastId = toast.success(
        <span>
          Tugas ditambahkan.{' '}
          <button
            type="button"
            className="nt-toast-action"
            onClick={() => {
              toast.dismiss(toastId)
              navigate('/tasks')
            }}
          >
            Lihat
          </button>
        </span>,
        { autoClose: 5000 },
      )

      onClose()
    } catch (err) {
      setError(getApiError(err, 'Gagal menyimpan tugas. Coba lagi.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Tugas baru"
      description="Tangkap tugas dalam beberapa detik."
      size="md"
      initialFocusRef={titleRef}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button type="submit" form="nt-quick-add-form" loading={isSaving} loadingText="Menyimpan…">
            Simpan tugas
          </Button>
        </>
      }
    >
      <div className="nt-quick-add__note">
        <i className="bi bi-info-circle me-1" aria-hidden="true" />
        Tugas masuk ke kolom <strong>Akan Datang</strong>.
      </div>

      {error ? (
        <div className="nt-alert nt-alert--error nt-auth-alert" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <form id="nt-quick-add-form" onSubmit={handleSubmit} noValidate>
        <TextField
          ref={titleRef}
          label="Judul tugas"
          placeholder="Apa yang perlu dikerjakan?"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
            if (titleError) setTitleError('')
          }}
          error={titleError}
          autoComplete="off"
        />

        <div className="nt-quick-add__row">
          <div className="nt-field">
            <label className="nt-label" htmlFor="quick-add-target">
              Target
            </label>
            <select
              id="quick-add-target"
              className="nt-input nt-select"
              value={targetId}
              onChange={(event) => setTargetId(event.target.value)}
              disabled={isLoadingTargets}
            >
              <option value="">Tanpa target</option>
              {targets.map((target) => (
                <option key={target.id} value={target.id}>
                  {target.title}
                </option>
              ))}
            </select>
            {isLoadingTargets ? <span className="nt-field-hint">Memuat target…</span> : null}
          </div>

          <div className="nt-field">
            <label className="nt-label" htmlFor="quick-add-due">
              Jatuh tempo
            </label>
            <input
              id="quick-add-due"
              type="date"
              className="nt-input"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
            <span className="nt-field-hint">Opsional.</span>
          </div>
        </div>
      </form>
    </Dialog>
  )
}
