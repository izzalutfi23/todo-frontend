import { useEffect, useRef, useState } from 'react'
import Dialog from '../ui/Dialog'
import Button from '../ui/Button'
import TextField from '../ui/TextField'
import { noteService } from '../../services/note'
import type { Note, NoteRequest, TargetOption } from '../../types/note'
import { getApiError, getFieldErrors } from '../../utils/apiError'

type FormMode = 'create' | 'edit'

interface NoteFormDialogProps {
  mode: FormMode
  note?: Note | null
  targetOptions: TargetOption[]
  onClose: () => void
  onSaved: (note: Note, mode: FormMode) => void
}

export default function NoteFormDialog({
  mode,
  note,
  targetOptions,
  onClose,
  onSaved,
}: NoteFormDialogProps) {
  const titleRef = useRef<HTMLInputElement>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)

  const initialTitle = note?.title ?? ''
  const initialBody = note?.body ?? ''
  const initialTarget =
    note?.target_id !== null && note?.target_id !== undefined ? String(note.target_id) : ''
  const initialPinned = note?.is_pinned ?? false

  const [title, setTitle] = useState(initialTitle)
  const [body, setBody] = useState(initialBody)
  const [targetId, setTargetId] = useState(initialTarget)
  const [isPinned, setIsPinned] = useState(initialPinned)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [discardConfirm, setDiscardConfirm] = useState(false)

  const formId = 'nt-note-form'

  const isDirty =
    title !== initialTitle ||
    body !== initialBody ||
    targetId !== initialTarget ||
    isPinned !== initialPinned

  // Pertahankan target lama yang tidak lagi muncul di daftar opsi (mis. sudah diarsipkan).
  const options: TargetOption[] =
    note?.target_id && !targetOptions.some((option) => option.id === note.target_id)
      ? [
          {
            id: note.target_id,
            title: note.target?.title ?? `Target #${note.target_id}`,
          },
          ...targetOptions,
        ]
      : targetOptions

  useEffect(() => {
    const textarea = bodyRef.current
    if (!textarea) return

    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(Math.max(textarea.scrollHeight, 116), 360)}px`
  }, [body])

  const requestClose = () => {
    if (isSaving || discardConfirm) return

    if (isDirty) {
      setDiscardConfirm(true)
      return
    }

    onClose()
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setGeneralError('')

    const errors: Record<string, string> = {}
    if (!body.trim()) errors.body = 'Isi catatan wajib diisi.'

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      bodyRef.current?.focus()
      return
    }

    const payload: NoteRequest = {
      title: title.trim() || null,
      body: body.trim(),
      target_id: targetId ? Number(targetId) : null,
      is_pinned: isPinned,
    }

    setIsSaving(true)

    try {
      const response =
        mode === 'edit' && note
          ? await noteService.updateNote(note.id, payload)
          : await noteService.createNote(payload)

      onSaved(response.data, mode)
      onClose()
    } catch (err) {
      const fields = getFieldErrors(err)
      setFieldErrors({
        title: fields.title || '',
        body: fields.body || '',
        target_id: fields.target_id || '',
      })
      setGeneralError(getApiError(err, 'Gagal menyimpan catatan. Coba lagi.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog
      open
      onClose={requestClose}
      title={mode === 'edit' ? 'Edit catatan' : 'Catatan baru'}
      description={
        discardConfirm
          ? 'Konfirmasi sebelum meninggalkan isian.'
          : mode === 'edit'
            ? 'Perbarui isi, target, atau sematan catatan.'
            : 'Simpan ide, referensi, atau konteks kerja yang ingin kamu ingat.'
      }
      size="md"
      initialFocusRef={titleRef}
      closeOnBackdrop={!isSaving && !discardConfirm}
      footer={
        discardConfirm ? (
          <>
            <Button variant="ghost" onClick={() => setDiscardConfirm(false)}>
              Lanjut mengedit
            </Button>
            <Button variant="danger" onClick={onClose}>
              Buang perubahan
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={requestClose} disabled={isSaving}>
              Batal
            </Button>
            <Button type="submit" form={formId} loading={isSaving} loadingText="Menyimpan…">
              {mode === 'edit' ? 'Simpan perubahan' : 'Simpan catatan'}
            </Button>
          </>
        )
      }
    >
      {discardConfirm ? (
        <div className="nt-note-form__discard">
          <span className="nt-note-form__discard-icon" aria-hidden="true">
            <i className="bi bi-exclamation-circle" />
          </span>
          <div>
            <p className="nt-note-form__discard-title">Buang perubahan yang belum disimpan?</p>
            <p className="nt-note-form__discard-text">
              Isian yang sudah kamu tulis akan hilang. Pilih “Lanjut mengedit” untuk kembali.
            </p>
          </div>
        </div>
      ) : (
        <>
          {generalError ? (
            <div className="nt-alert nt-alert--error nt-note-form__alert" role="alert">
              <i className="bi bi-exclamation-circle" aria-hidden="true" />
              <span>{generalError}</span>
            </div>
          ) : null}

          <form
            id={formId}
            className="nt-note-form"
            onSubmit={handleSubmit}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                event.preventDefault()
                event.currentTarget.requestSubmit()
              }
            }}
            noValidate
          >
            <TextField
              ref={titleRef}
              label="Judul"
              placeholder="Contoh: Ide onboarding baru"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                if (fieldErrors.title) setFieldErrors((current) => ({ ...current, title: '' }))
              }}
              error={fieldErrors.title}
              hint="Opsional. Catatan tanpa judul tetap bisa disimpan."
              maxLength={255}
              autoComplete="off"
            />

            <div className="nt-field">
              <label className="nt-label" htmlFor="nt-note-body">
                Isi catatan
              </label>
              <textarea
                ref={bodyRef}
                id="nt-note-body"
                className={`nt-input nt-textarea nt-note-form__body${
                  fieldErrors.body ? ' nt-input--error' : ''
                }`}
                value={body}
                onChange={(event) => {
                  setBody(event.target.value)
                  if (fieldErrors.body) setFieldErrors((current) => ({ ...current, body: '' }))
                }}
                placeholder="Tulis ide, referensi, atau konteks kerja…"
                aria-invalid={fieldErrors.body ? true : undefined}
                aria-describedby={fieldErrors.body ? 'nt-note-body-error' : 'nt-note-body-hint'}
              />
              {fieldErrors.body ? (
                <span className="nt-field-error" id="nt-note-body-error">
                  <i className="bi bi-exclamation-circle" aria-hidden="true" />
                  {fieldErrors.body}
                </span>
              ) : (
                <span className="nt-field-hint" id="nt-note-body-hint">
                  Wajib. Tekan Ctrl/⌘ + Enter untuk menyimpan.
                </span>
              )}
            </div>

            <div className="nt-field">
              <label className="nt-label" htmlFor="nt-note-target">
                Target
              </label>
              <select
                id="nt-note-target"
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
                <span className="nt-field-hint">
                  Opsional. Kaitkan catatan dengan arah kerja.
                </span>
              )}
            </div>

            <label className="nt-note-form__pin">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(event) => setIsPinned(event.target.checked)}
              />
              <span>
                <strong>Sematkan di atas</strong>
                <small>Catatan tersemat muncul lebih dulu di halaman Catatan.</small>
              </span>
            </label>
          </form>
        </>
      )}
    </Dialog>
  )
}
