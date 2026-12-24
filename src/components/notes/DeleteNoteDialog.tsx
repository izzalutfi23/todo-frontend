import { useState } from 'react'
import { toast } from 'react-toastify'
import Dialog from '../ui/Dialog'
import Button from '../ui/Button'
import { noteService } from '../../services/note'
import type { Note } from '../../types/note'
import { getApiError } from '../../utils/apiError'

interface DeleteNoteDialogProps {
  note: Note
  onClose: () => void
  onDeleted: (note: Note) => void
}

export default function DeleteNoteDialog({ note, onClose, onDeleted }: DeleteNoteDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')

  const handleDelete = async () => {
    setError('')
    setIsDeleting(true)

    try {
      await noteService.deleteNote(note.id)
      onDeleted(note)
      toast.success('Catatan dihapus.')
      onClose()
    } catch (err) {
      setError(getApiError(err, 'Gagal menghapus catatan. Coba lagi.'))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Hapus catatan?"
      description="Catatan yang dihapus tidak bisa dikembalikan. Tindakan ini permanen."
      size="sm"
      closeOnBackdrop={!isDeleting}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isDeleting} autoFocus>
            Batal
          </Button>
          <Button
            variant="danger"
            icon="bi-trash"
            loading={isDeleting}
            loadingText="Menghapus…"
            onClick={() => {
              void handleDelete()
            }}
          >
            Hapus catatan
          </Button>
        </>
      }
    >
      {error ? (
        <div className="nt-alert nt-alert--error" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <p className="nt-note-delete__name">{note.title || 'Tanpa judul'}</p>
      <p className="nt-note-delete__hint">
        Jika hanya ingin menyembunyikan catatan dari daftar utama, gunakan Arsipkan agar isinya
        tetap tersimpan.
      </p>
    </Dialog>
  )
}
