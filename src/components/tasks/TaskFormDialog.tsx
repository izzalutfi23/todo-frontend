import { useRef, useState } from 'react'
import Dialog from '../ui/Dialog'
import Button from '../ui/Button'
import TextField from '../ui/TextField'
import { taskService } from '../../services/task'
import type { Task, TaskRequest, TargetOption } from '../../types/task'
import { TASK_STATUS_LABELS, type TaskStatus } from '../../constants/status'
import { getApiError, getFieldErrors } from '../../utils/apiError'
import { toDateInputValue } from '../../utils/date'

type FormMode = 'create' | 'edit'

interface TaskFormDialogProps {
  mode: FormMode
  task?: Task | null
  targetOptions: TargetOption[]
  onClose: () => void
  onSaved: (task: Task, mode: FormMode) => void
}

const STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'done']

export default function TaskFormDialog({
  mode,
  task,
  targetOptions,
  onClose,
  onSaved,
}: TaskFormDialogProps) {
  const titleRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(task?.title ?? '')
  const [targetId, setTargetId] = useState(
    task?.target_id !== null && task?.target_id !== undefined ? String(task.target_id) : '',
  )
  const [dueDate, setDueDate] = useState(toDateInputValue(task?.due_date))
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'todo')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const formId = 'nt-task-form'

  // Pertahankan target lama yang tidak lagi muncul di daftar opsi (mis. sudah diarsipkan).
  const options: TargetOption[] =
    task?.target_id && !targetOptions.some((option) => option.id === task.target_id)
      ? [
          { id: task.target_id, title: task.target?.title ?? `Target #${task.target_id}` },
          ...targetOptions,
        ]
      : targetOptions

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setGeneralError('')

    const errors: Record<string, string> = {}
    if (!title.trim()) errors.title = 'Judul tugas wajib diisi.'

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      titleRef.current?.focus()
      return
    }

    const payload: TaskRequest = {
      title: title.trim(),
      target_id: targetId ? Number(targetId) : null,
      due_date: dueDate || undefined,
      status,
    }

    setIsSaving(true)

    try {
      const response =
        mode === 'edit' && task
          ? await taskService.updateTask(task.id, payload)
          : await taskService.createTask(payload)

      let saved: Task = response.data

      if (saved.target_id) {
        if (!saved.target) {
          const match = options.find((option) => option.id === saved.target_id)
          if (match) saved = { ...saved, target: { id: match.id, title: match.title } }
        }
      } else {
        saved = { ...saved, target: null }
      }

      onSaved(saved, mode)
      onClose()
    } catch (err) {
      const fields = getFieldErrors(err)
      setFieldErrors({
        title: fields.title || '',
        target_id: fields.target_id || '',
        due_date: fields.due_date || '',
        status: fields.status || '',
      })
      setGeneralError(getApiError(err, 'Gagal menyimpan tugas. Coba lagi.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={mode === 'edit' ? 'Edit tugas' : 'Tugas baru'}
      description={
        mode === 'edit'
          ? 'Perbarui detail atau status tugas.'
          : 'Catat satu langkah yang perlu dikerjakan.'
      }
      size="md"
      initialFocusRef={titleRef}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button type="submit" form={formId} loading={isSaving} loadingText="Menyimpan…">
            {mode === 'edit' ? 'Simpan perubahan' : 'Simpan tugas'}
          </Button>
        </>
      }
    >
      {generalError ? (
        <div className="nt-alert nt-alert--error nt-task-form__alert" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true" />
          <span>{generalError}</span>
        </div>
      ) : null}

      <form id={formId} className="nt-task-form" onSubmit={handleSubmit} noValidate>
        <TextField
          ref={titleRef}
          label="Judul tugas"
          placeholder="Apa yang perlu dikerjakan?"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
            if (fieldErrors.title) setFieldErrors((current) => ({ ...current, title: '' }))
          }}
          error={fieldErrors.title}
          maxLength={255}
          autoComplete="off"
        />

        <div className="nt-field">
          <label className="nt-label" htmlFor="nt-task-target">
            Target
          </label>
          <select
            id="nt-task-target"
            className={`nt-input nt-select${fieldErrors.target_id ? ' nt-input--error' : ''}`}
            value={targetId}
            onChange={(event) => {
              setTargetId(event.target.value)
              if (fieldErrors.target_id) {
                setFieldErrors((current) => ({ ...current, target_id: '' }))
              }
            }}
          >
            <option value="">Tanpa target</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.title}
              </option>
            ))}
          </select>
          {fieldErrors.target_id ? (
            <span className="nt-field-error">{fieldErrors.target_id}</span>
          ) : (
            <span className="nt-field-hint">Opsional. Kaitkan tugas dengan arah kerja.</span>
          )}
        </div>

        <div className="nt-task-form__row">
          <div className="nt-field">
            <label className="nt-label" htmlFor="nt-task-due">
              Jatuh tempo
            </label>
            <input
              id="nt-task-due"
              type="date"
              className={`nt-input${fieldErrors.due_date ? ' nt-input--error' : ''}`}
              value={dueDate}
              onChange={(event) => {
                setDueDate(event.target.value)
                if (fieldErrors.due_date) {
                  setFieldErrors((current) => ({ ...current, due_date: '' }))
                }
              }}
            />
            {fieldErrors.due_date ? (
              <span className="nt-field-error">{fieldErrors.due_date}</span>
            ) : (
              <span className="nt-field-hint">Opsional.</span>
            )}
          </div>

          <div className="nt-field">
            <label className="nt-label" htmlFor="nt-task-status">
              Status
            </label>
            <select
              id="nt-task-status"
              className={`nt-input nt-select${fieldErrors.status ? ' nt-input--error' : ''}`}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as TaskStatus)
                if (fieldErrors.status) setFieldErrors((current) => ({ ...current, status: '' }))
              }}
            >
              {STATUS_ORDER.map((value) => (
                <option key={value} value={value}>
                  {TASK_STATUS_LABELS[value]}
                </option>
              ))}
            </select>
            {fieldErrors.status ? (
              <span className="nt-field-error">{fieldErrors.status}</span>
            ) : null}
          </div>
        </div>
      </form>
    </Dialog>
  )
}
