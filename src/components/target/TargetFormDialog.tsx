import { useRef, useState } from 'react'
import Dialog from '../ui/Dialog'
import Button from '../ui/Button'
import TextField from '../ui/TextField'
import { targetService } from '../../services/target'
import type { Target, TargetRequest } from '../../types/target'
import { getApiError, getFieldErrors } from '../../utils/apiError'
import { toDateInputValue } from '../../utils/date'
import { showToast } from '../../utils/toast'
import { TARGET_STATUS_LABELS } from '../../constants/status'

type FormMode = 'create' | 'edit'

interface TargetFormDialogProps {
  mode: FormMode
  target?: Target | null
  onClose: () => void
  onSaved: (target: Target, mode: FormMode) => void
}

export default function TargetFormDialog({
  mode,
  target,
  onClose,
  onSaved,
}: TargetFormDialogProps) {
  const titleRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(target?.title ?? '')
  const [description, setDescription] = useState(target?.description ?? '')
  const [startDate, setStartDate] = useState(toDateInputValue(target?.start_date))
  const [deadline, setDeadline] = useState(toDateInputValue(target?.deadline))
  const [status, setStatus] = useState<Target['status']>(target?.status ?? 'pending')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const formId = 'nt-target-form'

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setGeneralError('')

    const errors: Record<string, string> = {}
    if (!title.trim()) errors.title = 'Judul target wajib diisi.'
    if (startDate && deadline && deadline < startDate) {
      errors.deadline = 'Tenggat tidak boleh sebelum tanggal mulai.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    const payload: TargetRequest = {
      title: title.trim(),
      description: description.trim() || undefined,
      start_date: startDate || undefined,
      deadline: deadline || undefined,
      status,
    }

    setIsSaving(true)

    try {
      const response =
        mode === 'edit' && target
          ? await targetService.updateTarget(target.id, payload)
          : await targetService.createTarget(payload)

      onSaved(response.data, mode)
      if (mode === 'edit') showToast.targetUpdated()
      else showToast.targetCreated()
      onClose()
    } catch (err) {
      const fields = getFieldErrors(err)
      setFieldErrors({
        title: fields.title || '',
        description: fields.description || '',
        start_date: fields.start_date || '',
        deadline: fields.deadline || '',
      })
      setGeneralError(getApiError(err, 'Gagal menyimpan target. Coba lagi.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={mode === 'edit' ? 'Edit target' : 'Target baru'}
      description={
        mode === 'edit'
          ? 'Perbarui arah kerja atau tenggatnya.'
          : 'Beri nama arah kerja yang ingin kamu capai.'
      }
      size="md"
      initialFocusRef={titleRef}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button type="submit" form={formId} loading={isSaving} loadingText="Menyimpan…">
            {mode === 'edit' ? 'Simpan perubahan' : 'Simpan target'}
          </Button>
        </>
      }
    >
      {generalError ? (
        <div className="nt-alert nt-alert--error nt-target-form__alert" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true" />
          <span>{generalError}</span>
        </div>
      ) : null}

      <form id={formId} className="nt-target-form" onSubmit={handleSubmit} noValidate>
        <TextField
          ref={titleRef}
          label="Judul target"
          placeholder="Contoh: Redesign website"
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
          <label className="nt-label" htmlFor="nt-target-description">
            Deskripsi
          </label>
          <textarea
            id="nt-target-description"
            className={`nt-input nt-textarea${fieldErrors.description ? ' nt-input--error' : ''}`}
            rows={3}
            placeholder="Apa hasil akhir yang ingin dicapai?"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          {fieldErrors.description ? (
            <span className="nt-field-error">{fieldErrors.description}</span>
          ) : (
            <span className="nt-field-hint">Opsional, tapi membantu saat target mulai panjang.</span>
          )}
        </div>

        <div className="nt-target-form__row">
          <div className="nt-field">
            <label className="nt-label" htmlFor="nt-target-start">
              Tanggal mulai
            </label>
            <input
              id="nt-target-start"
              type="date"
              className={`nt-input${fieldErrors.start_date ? ' nt-input--error' : ''}`}
              value={startDate}
              onChange={(event) => {
                setStartDate(event.target.value)
                if (fieldErrors.start_date) setFieldErrors((current) => ({ ...current, start_date: '' }))
              }}
            />
            {fieldErrors.start_date ? (
              <span className="nt-field-error">{fieldErrors.start_date}</span>
            ) : null}
          </div>

          <div className="nt-field">
            <label className="nt-label" htmlFor="nt-target-deadline">
              Tenggat
            </label>
            <input
              id="nt-target-deadline"
              type="date"
              className={`nt-input${fieldErrors.deadline ? ' nt-input--error' : ''}`}
              value={deadline}
              onChange={(event) => {
                setDeadline(event.target.value)
                if (fieldErrors.deadline) setFieldErrors((current) => ({ ...current, deadline: '' }))
              }}
            />
            {fieldErrors.deadline ? (
              <span className="nt-field-error">{fieldErrors.deadline}</span>
            ) : null}
          </div>
        </div>

        <div className="nt-field">
          <label className="nt-label" htmlFor="nt-target-status">
            Status
          </label>
          <select
            id="nt-target-status"
            className="nt-input nt-select"
            value={status}
            onChange={(event) => setStatus(event.target.value as Target['status'])}
          >
            {(Object.keys(TARGET_STATUS_LABELS) as Target['status'][]).map((value) => (
              <option key={value} value={value}>
                {TARGET_STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
      </form>
    </Dialog>
  )
}
