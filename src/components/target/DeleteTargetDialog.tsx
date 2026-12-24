import { useState } from 'react'
import Dialog from '../ui/Dialog'
import Button from '../ui/Button'
import { targetService } from '../../services/target'
import type { Target } from '../../types/target'
import { getApiError } from '../../utils/apiError'
import { toast } from 'react-toastify'

interface DeleteTargetDialogProps {
  target: Target
  onClose: () => void
  onDeleted: (target: Target) => void
}

export default function DeleteTargetDialog({
  target,
  onClose,
  onDeleted,
}: DeleteTargetDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')

  const handleDelete = async () => {
    setError('')
    setIsDeleting(true)

    try {
      await targetService.deleteTarget(target.id)
      onDeleted(target)
      toast.success('Target dihapus.')
      onClose()
    } catch (err) {
      setError(getApiError(err, 'Gagal menghapus target. Coba lagi.'))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Hapus target?"
      description="Target dan riwayatnya akan dihapus permanen. Tindakan ini tidak bisa dibatalkan."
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
            Hapus target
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

      <p className="nt-target-delete__name">{target.title}</p>
      <p className="nt-target-delete__hint">
        Jika hanya ingin menyembunyikannya sementara, gunakan <strong>Arsipkan</strong> dari
        detail target.
      </p>
    </Dialog>
  )
}
