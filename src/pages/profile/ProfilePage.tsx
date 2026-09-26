import { useEffect, useState, useRef } from 'react'
import MainLayout from '../../components/layout/MainLayout'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/auth'

export default function ProfilePage() {
  const { user, setUser } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  // Separate messages for Profile and Password sections
  const [profileSuccess, setProfileSuccess] = useState('')
  const [profileError, setProfileError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [uploadSuccess, setUploadSuccess] = useState('')
  const [uploadError, setUploadError] = useState('')
  const objectUrlRef = useRef<string>('')

  // Form states
  const [name, setName] = useState(user?.name || '')
  const [jobdesc, setJobdesc] = useState(user?.jobdesc || '')
  const [phone, setPhone] = useState(user?.phone || '')

  // Password form states
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Update form when user loads
  useEffect(() => {
    if (user) {
      setName(user.name || '')
      setJobdesc(user.jobdesc || '')
      setPhone(user.phone || '')
    }
  }, [user])

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
      }
    }
  }, [])

  useEffect(() => {
    document.title = 'NextTask | Profil'
  }, [])

  // Clear messages after delay
  useEffect(() => {
    const clearAll = () => {
      setProfileSuccess('')
      setProfileError('')
      setPasswordSuccess('')
      setPasswordError('')
      setUploadSuccess('')
      setUploadError('')
    }

    if (profileSuccess || profileError || passwordSuccess || passwordError || uploadSuccess || uploadError) {
      const timer = setTimeout(clearAll, 5000)
      return () => clearTimeout(timer)
    }
  }, [profileSuccess, profileError, passwordSuccess, passwordError, uploadSuccess, uploadError])

  // Format date helper
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  }

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        setUploadError('Ukuran file maksimal 5MB')
        return
      }
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setUploadError('Hanya file gambar yang diizinkan')
        return
      }
      setSelectedFile(file)
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
      }
      objectUrlRef.current = URL.createObjectURL(file)
      setPreviewUrl(objectUrlRef.current)
      setUploadError('')
    }
  }

  // Handle upload photo
  const handleUploadPhoto = async () => {
    if (!selectedFile) return

    setIsUploading(true)
    setUploadError('')
    setUploadSuccess('')

    try {
      const response = await authService.updatePhoto(selectedFile)

      // Update user state + localStorage
      if (user) {
        setUser({ ...user, photo: response.data.photo_url })
      }

      setUploadSuccess('Foto berhasil diupload!')

      // Reset file input
      setSelectedFile(null)
      setPreviewUrl('')
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      // Close modal after short delay
      setTimeout(() => {
        const modal = window.bootstrap?.Modal.getInstance(document.getElementById('modalGantiFoto'))
        modal?.hide()
      }, 1000)
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Upload gagal'
      setUploadError(message)
    } finally {
      setIsUploading(false)
    }
  }

  // Handle save profile
  const handleSaveProfile = async () => {
    setProfileError('')
    setProfileSuccess('')
    setIsSaving(true)

    try {
      await authService.updateProfile({ name, jobdesc, phone })
      if (user) {
        setUser({ ...user, name, jobdesc, phone })
      }
      setProfileSuccess('Profil berhasil diperbarui')
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Gagal menyimpan profil'
      setProfileError(message)
    } finally {
      setIsSaving(false)
    }
  }

  // Handle change password
  const handleChangePassword = async () => {
    setPasswordError('')
    setPasswordSuccess('')

    // Validation
    if (!currentPassword) {
      setPasswordError('Password lama harus diisi')
      return
    }
    if (!newPassword) {
      setPasswordError('Password baru harus diisi')
      return
    }
    if (newPassword.length < 8) {
      setPasswordError('Password baru minimal 8 karakter')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Konfirmasi password tidak cocok')
      return
    }

    setIsChangingPassword(true)

    try {
      await authService.updatePassword({
        old_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword
      })

      setPasswordSuccess('Password berhasil diubah!')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Gagal mengubah password'
      setPasswordError(message)
    } finally {
      setIsChangingPassword(false)
    }
  }

  // Render
  return (
    <MainLayout title="Profil Saya">
      <div className="container-fluid px-3 px-md-4">
        <div className="row justify-content-center mt-3">
          <div className="col-12 col-lg-8 col-xl-6">

            {/* Profile Header */}
            <div className="bg-white rounded-4 shadow-sm p-4 mb-4 text-center">
              <div className="position-relative d-inline-block mb-3">
                <img
                  src={user?.photo || '/img/avatar.jpg'}
                  alt="Foto Profil"
                  className="avatar-large rounded-circle border"
                />
                <button
                  className="btn btn-primary btn-sm rounded-circle position-absolute bottom-0 end-0"
                  data-bs-toggle="modal"
                  data-bs-target="#modalGantiFoto"
                >
                  <i className="bi bi-camera"></i>
                </button>
              </div>
              <h4 className="fw-bold mb-1">{user?.name || 'User'}</h4>
              <p className="text-muted mb-2">{user?.jobdesc || '-'}</p>
              {user?.email_verified_at ? (
                <span className="badge bg-success bg-opacity-10 text-success rounded-pill">
                  <i className="bi bi-patch-check-fill me-1"></i>Email Terverifikasi
                </span>
              ) : (
                <span className="badge bg-warning bg-opacity-10 text-warning rounded-pill">
                  <i className="bi bi-exclamation-circle me-1"></i>Email Belum Terverifikasi
                </span>
              )}
            </div>

            {/* Edit Profile */}
            <div className="bg-white rounded-4 shadow-sm p-4 mb-4">

              {/* Profile Success/Error Messages */}
              {profileSuccess && (
                <div className="alert alert-success py-2 px-3 mb-3">
                  <i className="bi bi-check-circle me-2"></i>
                  {profileSuccess}
                </div>
              )}
              {profileError && (
                <div className="alert alert-danger py-2 px-3 mb-3">
                  <i className="bi bi-exclamation-circle me-2"></i>
                  {profileError}
                </div>
              )}

              {/* Profile Info Section */}
              <div className="profile-section">
                <div className="d-flex align-items-center mb-4">
                  <div className="section-icon bg-primary bg-opacity-10 text-primary me-3">
                    <i className="bi bi-person"></i>
                  </div>
                  <div>
                    <h6 className="fw-bold mb-0">Informasi Profil</h6>
                    <small className="text-muted">Perbarui nama dan deskripsi akun Anda</small>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label fw-medium small">Nama Lengkap</label>
                  <input
                    type="text"
                    className="form-control"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Masukkan nama lengkap"
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-medium small">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={user?.email || ''}
                    disabled
                  />
                  <small className="text-muted">Email tidak dapat diubah</small>
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-6">
                    <label className="form-label fw-medium small">Jobdesc</label>
                    <input
                      type="text"
                      className="form-control"
                      value={jobdesc}
                      onChange={(e) => setJobdesc(e.target.value)}
                      placeholder="Contoh: Programmer"
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-medium small">No. Telepon</label>
                    <input
                      type="tel"
                      className="form-control"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="081234567890"
                    />
                  </div>
                </div>
                <button
                  className="btn btn-primary fw-medium"
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check2 me-1"></i>Simpan Perubahan
                    </>
                  )}
                </button>
              </div>

              {/* Update Password Section */}
              <div className="profile-section">
                <div className="d-flex align-items-center mb-4">
                  <div className="section-icon bg-warning bg-opacity-10 text-warning me-3">
                    <i className="bi bi-lock"></i>
                  </div>
                  <div>
                    <h6 className="fw-bold mb-0">Ubah Password</h6>
                    <small className="text-muted">Perbarui password untuk keamanan akun</small>
                  </div>
                </div>

                {/* Password Error/Success Messages */}
                {passwordError && (
                  <div className="alert alert-danger py-2 px-3 mb-3">
                    <i className="bi bi-exclamation-circle me-2"></i>
                    {passwordError}
                  </div>
                )}
                {passwordSuccess && (
                  <div className="alert alert-success py-2 px-3 mb-3">
                    <i className="bi bi-check-circle me-2"></i>
                    {passwordSuccess}
                  </div>
                )}

                <div className="mb-3">
                  <label className="form-label fw-medium small">Password Lama</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Masukkan password lama"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-6">
                    <label className="form-label fw-medium small">Password Baru</label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Minimal 8 karakter"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label fw-medium small">Konfirmasi Password</label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Ulangi password baru"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                </div>
                <button
                  className="btn btn-warning fw-medium"
                  onClick={handleChangePassword}
                  disabled={isChangingPassword}
                >
                  {isChangingPassword ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Mengubah...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-key me-1"></i>Ubah Password
                    </>
                  )}
                </button>
              </div>

              {/* Account Info Section */}
              <div className="profile-section">
                <div className="d-flex align-items-center mb-4">
                  <div className="section-icon bg-info bg-opacity-10 text-info me-3">
                    <i className="bi bi-info-circle"></i>
                  </div>
                  <div>
                    <h6 className="fw-bold mb-0">Informasi Akun</h6>
                    <small className="text-muted">Detail akun dan aktivitas</small>
                  </div>
                </div>

                <div className="row g-3">
                  <div className="col-6">
                    <div className="p-3 bg-light rounded-3">
                      <small className="text-muted d-block mb-1">Bergabung</small>
                      <span className="fw-medium">{user?.created_at ? formatDate(user.created_at) : '-'}</span>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="p-3 bg-light rounded-3">
                      <small className="text-muted d-block mb-1">Login Terakhir</small>
                      <span className="fw-medium">{user?.updated_at ? formatDate(user.updated_at) : '-'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Danger Zone */}
              <div>
                <div className="d-flex align-items-center mb-4">
                  <div className="section-icon bg-danger bg-opacity-10 text-danger me-3">
                    <i className="bi bi-exclamation-triangle"></i>
                  </div>
                  <div>
                    <h6 className="fw-bold mb-0 text-danger">Zona Berbahaya</h6>
                    <small className="text-muted">Tindakan permanen pada akun</small>
                  </div>
                </div>

                <button
                  className="btn btn-outline-danger fw-medium"
                  disabled
                  title="Fitur belum tersedia"
                >
                  <i className="bi bi-trash me-1"></i>Hapus Akun
                </button>
                <small className="text-muted d-block mt-2">Fitur hapus akun belum tersedia</small>
              </div>

            </div>

          </div>
        </div>
      </div>

      {/* Change Photo Modal */}
      <div className="modal fade" id="modalGantiFoto" tabIndex={-1} aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow rounded-4">
            <div className="modal-header border-0 pb-0">
              <h5 className="modal-title fw-bold">Ganti Foto Profil</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body p-4 text-center">
              <div className="mb-4">
                <img
                  src={previewUrl || user?.photo || '/img/avatar.jpg'}
                  alt="Foto Saat Ini"
                  className="avatar-medium rounded-circle mb-3"
                />
                <p className="text-muted small mb-0">Foto saat ini</p>
              </div>

              {uploadSuccess && (
                <div className="alert alert-success py-2 px-3 mb-3">
                  <i className="bi bi-check-circle me-2"></i>
                  {uploadSuccess}
                </div>
              )}
              {uploadError && (
                <div className="alert alert-danger py-2 px-3 mb-3">
                <i className="bi bi-exclamation-circle me-2"></i>
                {uploadError}
              </div>
              )}
              <hr />
              <div className="mb-3 text-start">
                <label className="form-label fw-medium small">Pilih Foto Baru</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="form-control"
                  accept="image/*"
                  onChange={handleFileChange}
                />
                <small className="text-muted">Format: JPG, PNG. Maksimal 5MB.</small>
              </div>
              <div className="d-grid">
                <button
                  type="button"
                  className="btn btn-primary fw-medium"
                  onClick={handleUploadPhoto}
                  disabled={!selectedFile || isUploading}
                >
                  {isUploading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Mengupload...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-upload me-1"></i>
                      Upload Foto
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
