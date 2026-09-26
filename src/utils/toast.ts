import { toast } from 'react-toastify'

// Toast messages based on API responses
export const showToast = {
  // Success toasts
  success: (message: string) => toast.success(message),
  targetCreated: () => toast.success('Target berhasil dibuat'),
  targetUpdated: () => toast.success('Target berhasil diperbarui'),
  targetDeleted: () => toast.success('Target berhasil dihapus'),
  targetArchived: () => toast.success('Target berhasil diarsipkan'),
  targetUnarchived: () => toast.success('Target berhasil dikembalikan'),

  // Task toasts
  taskCreated: () => toast.success('Tugas berhasil dibuat'),
  taskUpdated: () => toast.success('Tugas berhasil diperbarui'),
  taskDeleted: () => toast.success('Tugas berhasil dihapus'),
  taskArchived: () => toast.success('Tugas berhasil diarsipkan'),
  taskUnarchived: () => toast.success('Tugas berhasil dikembalikan'),
  taskStatusChanged: () => toast.success('Status tugas berhasil diubah'),

  // Note toasts
  noteCreated: () => toast.success('Catatan berhasil dibuat'),
  noteUpdated: () => toast.success('Catatan berhasil diperbarui'),
  noteDeleted: () => toast.success('Catatan berhasil dihapus'),
  notePinned: () => toast.success('Catatan disematkan'),
  noteUnpinned: () => toast.success('Sematan catatan dilepas'),
  noteArchived: () => toast.success('Catatan berhasil diarsipkan'),
  noteUnarchived: () => toast.success('Catatan berhasil dikembalikan'),

  // Error toasts
  error: (message: string) => toast.error(message),
  unauthorized: () => toast.error('Sesi berakhir. Silakan login kembali.'),
  forbidden: () => toast.error('Anda tidak memiliki akses ke target ini'),
  notFound: () => toast.error('Data target tidak ditemukan'),
  networkError: () => toast.error('Terjadi kesalahan koneksi. Silakan coba lagi.'),

  // Validation errors - extract first error message
  validation: (errors: Record<string, string[]>) => {
    const firstField = Object.keys(errors)[0]
    if (firstField && errors[firstField]?.[0]) {
      toast.error(errors[firstField][0])
    } else {
      toast.error('Validasi gagal')
    }
  },

  // Generic error handler from API response
  fromResponse: (response: { status: boolean; message?: string; data?: unknown }) => {
    if (response.status) {
      return
    }
    // Check if it's a validation error (data contains field errors)
    if (response.data && typeof response.data === 'object' && !Array.isArray(response.data)) {
      const data = response.data as Record<string, unknown>
      if (Object.keys(data).some(key => Array.isArray(data[key]))) {
        showToast.validation(data as Record<string, string[]>)
        return
      }
    }
    toast.error(response.message || 'Terjadi kesalahan')
  },
}
