import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Dialog from '../ui/Dialog'
import Button from '../ui/Button'
import { useAuth } from '../../context/AuthContext'

interface LogoutDialogProps {
  open: boolean
  onClose: () => void
}

export default function LogoutDialog({ open, onClose }: LogoutDialogProps) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)

  const handleLogout = async () => {
    setIsLoading(true)
    try {
      await logout()
      onClose()
      navigate('/login')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Keluar dari NextTask?"
      description="Kamu perlu masuk lagi untuk melanjutkan."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            Batal
          </Button>
          <Button variant="danger" onClick={handleLogout} loading={isLoading} loadingText="Keluar…">
            Keluar
          </Button>
        </>
      }
    >
      <p className="nt-field-hint" style={{ margin: 0 }}>
        Data kamu tetap tersimpan dan bisa diakses lagi setelah masuk.
      </p>
    </Dialog>
  )
}
