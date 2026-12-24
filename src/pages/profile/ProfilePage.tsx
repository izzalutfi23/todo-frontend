import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { toast } from 'react-toastify'
import MainLayout from '../../components/layout/MainLayout'
import Avatar from '../../components/ui/Avatar'
import Button from '../../components/ui/Button'
import Dialog from '../../components/ui/Dialog'
import Skeleton from '../../components/ui/Skeleton'
import TextField from '../../components/ui/TextField'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/auth'
import type { User } from '../../types/auth'
import { getApiError, getFieldErrors } from '../../utils/apiError'
import { formatLongDate } from '../../utils/date'
import { requiredMessage } from '../../utils/validation'

const MAX_PHOTO_BYTES = 5 * 1024 * 1024

function formatFileSize(bytes: number): string {
  const kb = bytes / 1024
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`
  return `${(kb / 1024).toFixed(1)} MB`
}

function passwordErrorsFromApi(err: unknown): Record<string, string> {
  const fieldErrors = getFieldErrors(err)
  const mapped: Record<string, string> = {}

  if (fieldErrors.old_password) mapped.currentPassword = fieldErrors.old_password
  if (fieldErrors.current_password) mapped.currentPassword = fieldErrors.current_password
  if (fieldErrors.new_password) mapped.newPassword = fieldErrors.new_password
  if (fieldErrors.new_password_confirmation) {
    mapped.confirmPassword = fieldErrors.new_password_confirmation
  }

  return mapped
}

function ProfileCard({
  title,
  description,
  children,
  tone,
}: {
  title: string
  description: string
  children: ReactNode
  tone?: 'danger'
}) {
  return (
    <section className={`nt-profile-card ${tone === 'danger' ? 'nt-profile-card--danger' : ''}`.trim()}>
      <header className="nt-profile-card__header">
        <h2 className="nt-profile-card__title">{title}</h2>
        <p className="nt-profile-card__description">{description}</p>
      </header>
      <div className="nt-profile-card__body">{children}</div>
    </section>
  )
}

function ProfileSkeleton() {
  return (
    <div className="nt-profile-skeleton" aria-busy="true">
      <span className="nt-sr-only" role="status">
        Memuat profil…
      </span>

      <div className="nt-profile-skeleton__identity" aria-hidden="true">
        <Skeleton width="96px" height="96px" radius="50%" />
        <div className="nt-profile-skeleton__lines">
          <Skeleton width="220px" height="22px" />
          <Skeleton width="160px" height="14px" />
          <Skeleton width="130px" height="22px" radius="999px" />
        </div>
      </div>

      <div className="nt-profile-skeleton__grid" aria-hidden="true">
        {[0, 1, 2, 3].map((card) => (
          <div className="nt-profile-skeleton__card" key={card}>
            <Skeleton width="150px" height="18px" />
            <Skeleton width="80%" height="13px" />
            <Skeleton height="42px" radius="12px" />
            <Skeleton height="42px" radius="12px" />
            <Skeleton width="140px" height="36px" radius="12px" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ProfilePage() {
  const { user, setUser } = useAuth()

  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const touchedRef = useRef(false)

  const [name, setName] = useState(user?.name ?? '')
  const [jobdesc, setJobdesc] = useState(user?.jobdesc ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')

  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({})
  const [profileAlert, setProfileAlert] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({})
  const [passwordAlert, setPasswordAlert] = useState('')
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const [photoOpen, setPhotoOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [isUploading, setIsUploading] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef('')

  useEffect(() => {
    let active = true

    const loadProfile = async () => {
      try {
        const response = await authService.getProfile()
        if (!active) return

        const fresh = response.data
        setUser(fresh)
        if (!touchedRef.current) {
          setName(fresh.name ?? '')
          setJobdesc(fresh.jobdesc ?? '')
          setPhone(fresh.phone ?? '')
        }
      } catch (err) {
        if (active) {
          setLoadError(getApiError(err, 'Data profil tidak dapat dimuat.'))
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadProfile()

    return () => {
      active = false
    }
  }, [setUser])

  useEffect(() => {
    document.title = 'NextTask | Profil'
  }, [])

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    }
  }, [])

  const isProfileDirty =
    name.trim() !== (user?.name ?? '') ||
    jobdesc.trim() !== (user?.jobdesc ?? '') ||
    phone.trim() !== (user?.phone ?? '')

  const resetProfileForm = () => {
    touchedRef.current = false
    setName(user?.name ?? '')
    setJobdesc(user?.jobdesc ?? '')
    setPhone(user?.phone ?? '')
    setProfileErrors({})
    setProfileAlert('')
  }

  const handleSaveProfile = async (event?: FormEvent) => {
    event?.preventDefault()
    setProfileAlert('')
    setProfileErrors({})

    if (!name.trim()) {
      setProfileErrors({ name: requiredMessage('Nama lengkap') })
      return
    }

    setIsSaving(true)

    try {
      const response = await authService.updateProfile({
        name: name.trim(),
        jobdesc: jobdesc.trim(),
        phone: phone.trim(),
      })

      const updated = response.data
      if (updated) {
        setUser(updated)
        setName(updated.name ?? '')
        setJobdesc(updated.jobdesc ?? '')
        setPhone(updated.phone ?? '')
      }
      touchedRef.current = false
      toast.success('Profil diperbarui')
    } catch (err) {
      const fieldErrors = getFieldErrors(err)
      const mappedErrors = {
        ...(fieldErrors.name ? { name: fieldErrors.name } : {}),
        ...(fieldErrors.jobdesc ? { jobdesc: fieldErrors.jobdesc } : {}),
        ...(fieldErrors.phone ? { phone: fieldErrors.phone } : {}),
      }
      const message = getApiError(err, 'Profil gagal disimpan. Coba lagi.')

      setProfileErrors(mappedErrors)
      setProfileAlert(Object.values(mappedErrors).includes(message) ? '' : message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleChangePassword = async (event?: FormEvent) => {
    event?.preventDefault()
    setPasswordAlert('')
    setPasswordErrors({})

    const nextErrors: Record<string, string> = {}
    if (!currentPassword) nextErrors.currentPassword = 'Password lama wajib diisi.'
    if (!newPassword) {
      nextErrors.newPassword = 'Password baru wajib diisi.'
    } else if (newPassword.length < 8) {
      nextErrors.newPassword = 'Password baru minimal 8 karakter.'
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Konfirmasi password wajib diisi.'
    } else if (newPassword && newPassword !== confirmPassword) {
      nextErrors.confirmPassword = 'Konfirmasi password tidak cocok.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setPasswordErrors(nextErrors)
      return
    }

    setIsChangingPassword(true)

    try {
      await authService.updatePassword({
        old_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword,
      })

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordErrors({})
      toast.success('Password diperbarui')
    } catch (err) {
      const mappedErrors = passwordErrorsFromApi(err)
      const message = getApiError(err, 'Password gagal diubah. Coba lagi.')

      setPasswordErrors(mappedErrors)
      setPasswordAlert(Object.values(mappedErrors).includes(message) ? '' : message)
    } finally {
      setIsChangingPassword(false)
    }
  }

  const openPhotoDialog = () => {
    setPhotoError('')
    setSelectedFile(null)
    setPreviewUrl('')
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = ''
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
    setPhotoOpen(true)
  }

  const closePhotoDialog = () => {
    if (isUploading) return
    setPhotoOpen(false)
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    setPhotoError('')
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setPhotoError('Hanya file gambar yang diizinkan.')
      setSelectedFile(null)
      return
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError('Ukuran file maksimal 5 MB.')
      setSelectedFile(null)
      return
    }

    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    objectUrlRef.current = URL.createObjectURL(file)
    setSelectedFile(file)
    setPreviewUrl(objectUrlRef.current)
  }

  const handleUploadPhoto = async () => {
    if (!selectedFile) return

    setIsUploading(true)
    setPhotoError('')

    try {
      const response = await authService.updatePhoto(selectedFile)
      const photoUrl = response.data?.photo_url ?? ''

      if (user) {
        setUser({ ...user, photo: photoUrl })
      }

      setSelectedFile(null)
      setPreviewUrl('')
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = ''
      }
      if (fileInputRef.current) fileInputRef.current.value = ''
      setPhotoOpen(false)
      toast.success('Foto profil diperbarui')
    } catch (err) {
      setPhotoError(getApiError(err, 'Foto gagal diunggah. Coba lagi.'))
    } finally {
      setIsUploading(false)
    }
  }

  const displayUser: User | null = user
  const verificationBadge = displayUser?.email_verified_at ? (
    <span className="nt-badge nt-badge--emerald">
      <i className="bi bi-patch-check-fill" aria-hidden="true" />
      Email terverifikasi
    </span>
  ) : (
    <span className="nt-badge nt-badge--amber">
      <i className="bi bi-exclamation-circle-fill" aria-hidden="true" />
      Email belum terverifikasi
    </span>
  )

  return (
    <MainLayout title="Profil">
      <div className="nt-profile-page">
        <section className="nt-profile-intro" aria-label="Ringkasan profil">
          <div>
            <h2 className="nt-profile-intro__title">Profil</h2>
            <p className="nt-profile-intro__subtitle">Kelola identitas dan keamanan akun kamu.</p>
          </div>
        </section>

        {isLoading ? (
          <ProfileSkeleton />
        ) : (
          <>
            {loadError ? (
              <div className="nt-alert nt-alert--error" role="alert">
                <i className="bi bi-exclamation-circle" aria-hidden="true" />
                <span>
                  {loadError} Data tersimpan tetap ditampilkan.{' '}
                  <button
                    type="button"
                    className="nt-link-btn"
                    onClick={() => {
                      setIsLoading(true)
                      setLoadError('')
                      authService
                        .getProfile()
                        .then((response) => {
                          const fresh = response.data
                          setUser(fresh)
                          if (!touchedRef.current) {
                            setName(fresh.name ?? '')
                            setJobdesc(fresh.jobdesc ?? '')
                            setPhone(fresh.phone ?? '')
                          }
                        })
                        .catch((err) => setLoadError(getApiError(err, 'Data profil tidak dapat dimuat.')))
                        .finally(() => setIsLoading(false))
                    }}
                  >
                    Coba lagi
                  </button>
                </span>
              </div>
            ) : null}

            <section className="nt-profile-identity" aria-label="Identitas akun">
              <Avatar src={displayUser?.photo} name={displayUser?.name} size="xl" />

              <div className="nt-profile-identity__meta">
                <h2 className="nt-profile-identity__name">{displayUser?.name || 'Pengguna NextTask'}</h2>
                <p className="nt-profile-identity__role">
                  {displayUser?.jobdesc?.trim() || 'Jabatan belum diisi'}
                </p>
                <div className="nt-profile-identity__badges">{verificationBadge}</div>
              </div>

              <Button variant="secondary" icon="bi-camera" onClick={openPhotoDialog}>
                Ganti foto
              </Button>
            </section>

            <div className="nt-profile-grid">
              <ProfileCard
                title="Informasi profil"
                description="Nama dan detail yang tampil di ruang kerja kamu."
              >
                <form className="nt-profile-form" onSubmit={handleSaveProfile} noValidate>
                  {profileAlert ? (
                    <div className="nt-alert nt-alert--error" role="alert">
                      <i className="bi bi-exclamation-circle" aria-hidden="true" />
                      <span>{profileAlert}</span>
                    </div>
                  ) : null}

                  <TextField
                    label="Nama lengkap"
                    id="nt-profile-name"
                    value={name}
                    onChange={(event) => {
                      touchedRef.current = true
                      setName(event.target.value)
                    }}
                    error={profileErrors.name}
                    autoComplete="name"
                    placeholder="Nama lengkap kamu"
                  />

                  <TextField
                    label="Email"
                    id="nt-profile-email"
                    type="email"
                    value={displayUser?.email ?? ''}
                    disabled
                    hint="Email tidak dapat diubah."
                  />

                  <div className="nt-profile-form__row">
                    <TextField
                      label="Jabatan"
                      id="nt-profile-jobdesc"
                      value={jobdesc}
                      onChange={(event) => {
                        touchedRef.current = true
                        setJobdesc(event.target.value)
                      }}
                      error={profileErrors.jobdesc}
                      autoComplete="organization-title"
                      placeholder="Contoh: Product Designer"
                    />

                    <TextField
                      label="No. telepon"
                      id="nt-profile-phone"
                      type="tel"
                      value={phone}
                      onChange={(event) => {
                        touchedRef.current = true
                        setPhone(event.target.value)
                      }}
                      error={profileErrors.phone}
                      autoComplete="tel"
                      placeholder="081234567890"
                    />
                  </div>

                  <div className="nt-profile-form__actions">
                    <Button type="submit" loading={isSaving} loadingText="Menyimpan…">
                      Simpan perubahan
                    </Button>
                    {isProfileDirty ? (
                      <>
                        <Button type="button" variant="ghost" onClick={resetProfileForm} disabled={isSaving}>
                          Batalkan
                        </Button>
                        <span className="nt-profile-form__dirty">Perubahan belum disimpan.</span>
                      </>
                    ) : null}
                  </div>
                </form>
              </ProfileCard>

              <ProfileCard
                title="Keamanan"
                description="Ganti password secara berkala untuk menjaga akun."
              >
                <form className="nt-profile-form" onSubmit={handleChangePassword} noValidate>
                  <input
                    type="email"
                    name="username"
                    autoComplete="username"
                    className="nt-sr-only"
                    tabIndex={-1}
                    aria-label="Email akun"
                    value={displayUser?.email ?? ''}
                    readOnly
                  />

                  {passwordAlert ? (
                    <div className="nt-alert nt-alert--error" role="alert">
                      <i className="bi bi-exclamation-circle" aria-hidden="true" />
                      <span>{passwordAlert}</span>
                    </div>
                  ) : null}

                  <TextField
                    label="Password lama"
                    id="nt-profile-current-password"
                    type="password"
                    passwordToggle
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    error={passwordErrors.currentPassword}
                    autoComplete="current-password"
                    placeholder="Password saat ini"
                  />

                  <div className="nt-profile-form__row">
                    <TextField
                      label="Password baru"
                      id="nt-profile-new-password"
                      type="password"
                      passwordToggle
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      error={passwordErrors.newPassword}
                      hint="Minimal 8 karakter."
                      autoComplete="new-password"
                      placeholder="Password baru"
                    />

                    <TextField
                      label="Konfirmasi password"
                      id="nt-profile-confirm-password"
                      type="password"
                      passwordToggle
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      error={passwordErrors.confirmPassword}
                      autoComplete="new-password"
                      placeholder="Ulangi password baru"
                    />
                  </div>

                  <div className="nt-profile-form__actions">
                    <Button
                      type="submit"
                      variant="secondary"
                      loading={isChangingPassword}
                      loadingText="Mengubah…"
                    >
                      Ubah password
                    </Button>
                  </div>
                </form>
              </ProfileCard>

              <ProfileCard
                title="Informasi akun"
                description="Detail akun dan kapan terakhir diperbarui."
              >
                <dl className="nt-profile-account">
                  <div className="nt-profile-account__row">
                    <dt>Bergabung</dt>
                    <dd>{formatLongDate(displayUser?.created_at) || '—'}</dd>
                  </div>
                  <div className="nt-profile-account__row">
                    <dt>Terakhir diperbarui</dt>
                    <dd>{formatLongDate(displayUser?.updated_at) || '—'}</dd>
                  </div>
                  <div className="nt-profile-account__row">
                    <dt>Status email</dt>
                    <dd>{displayUser?.email_verified_at ? 'Terverifikasi' : 'Belum terverifikasi'}</dd>
                  </div>
                  <div className="nt-profile-account__row">
                    <dt>Metode masuk</dt>
                    <dd>{displayUser?.google_id ? 'Google' : 'Email dan password'}</dd>
                  </div>
                </dl>
              </ProfileCard>

              <ProfileCard
                title="Zona berbahaya"
                description="Tindakan permanen pada akun kamu."
                tone="danger"
              >
                <div className="nt-profile-danger">
                  <div>
                    <p className="nt-profile-danger__title">Hapus akun</p>
                    <p className="nt-profile-danger__text">
                      Menghapus akun akan menghilangkan seluruh target, tugas, dan catatan.
                    </p>
                  </div>
                  <Button variant="danger" disabled>
                    Hapus akun
                  </Button>
                </div>
                <p className="nt-profile-danger__note">Hapus akun belum tersedia.</p>
              </ProfileCard>
            </div>
          </>
        )}
      </div>

      <Dialog
        open={photoOpen}
        onClose={closePhotoDialog}
        title="Ganti foto profil"
        description="Foto ini tampil di topbar, sidebar, dan halaman profil."
        size="sm"
        closeOnBackdrop={!isUploading}
        footer={
          <>
            <Button variant="ghost" onClick={closePhotoDialog} disabled={isUploading}>
              Batal
            </Button>
            <Button
              onClick={handleUploadPhoto}
              loading={isUploading}
              loadingText="Mengunggah…"
              disabled={!selectedFile}
              icon="bi-upload"
            >
              Unggah foto
            </Button>
          </>
        }
      >
        <div className="nt-profile-photo">
          <Avatar src={previewUrl || displayUser?.photo} name={displayUser?.name} size="xl" />

          <input
            ref={fileInputRef}
            id="nt-profile-photo-input"
            type="file"
            accept="image/*"
            className="nt-sr-only"
            onChange={handleFileChange}
            tabIndex={-1}
          />

          <Button
            type="button"
            variant="secondary"
            icon="bi-image"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            Pilih foto
          </Button>

          <p className="nt-profile-photo__filename">
            {selectedFile
              ? `${selectedFile.name} · ${formatFileSize(selectedFile.size)}`
              : 'Belum ada file dipilih.'}
          </p>
          <p className="nt-field-hint">JPG atau PNG. Maksimal 5 MB.</p>

          {photoError ? (
            <div className="nt-alert nt-alert--error" role="alert">
              <i className="bi bi-exclamation-circle" aria-hidden="true" />
              <span>{photoError}</span>
            </div>
          ) : null}
        </div>
      </Dialog>
    </MainLayout>
  )
}
