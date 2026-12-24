import { useState } from 'react'
import { toast } from 'react-toastify'
import Dialog from '../ui/Dialog'
import Button from '../ui/Button'
import { taskService } from '../../services/task'
import type { Task } from '../../types/task'
import { getApiError } from '../../utils/apiError'

interface DeleteTaskDialogProps {
  task: Task
  onClose: () => void
  onDeleted: (task: Task) => void
}

export default function DeleteTaskDialog({
  task,
  onClose,
  onDeleted,
}: DeleteTaskDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')

  const handleDelete = async () => {
    setError('')
    setIsDeleting(true)

    try {
      await taskService.deleteTask(task.id)
      onDeleted(task)
      toast.success('Tugas dihapus.')
      onClose()
    } catch (err) {
      setError(getApiError(err, 'Gagal menghapus tugas. Coba lagi.'))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Hapus tugas?"
      description="Tugas yang dihapus tidak bisa dikembalikan. Tindakan ini permanen."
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
            Hapus tugas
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

      <p className="nt-task-delete__name">{task.title}</p>
      <p className="nt-task-delete__hint">
        Jika tugas ini sudah selesai, kamu bisa mengarsipkannya agar tetap tersimpan tanpa
        memenuhi daftar utama.
      </p>
    </Dialog>
  )
}
