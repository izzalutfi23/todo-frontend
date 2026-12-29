import { useEffect } from 'react'
import { Link } from 'react-router-dom'

const CONTACT_EMAIL = 'arfaytpremium@gmail.com'
const LAST_UPDATED = '29 Desember 2026'

export default function PrivacyPolicyPage() {
  useEffect(() => {
    document.title = 'NextTask | Kebijakan Privasi'
  }, [])

  return (
    <div className="nt-public">
      <header className="nt-public-header">
        <Link to="/" className="nt-public-brand" aria-label="NextTask">
          <img src="/img/todo-logo.png" alt="NextTask" width={480} height={151} />
        </Link>

        <nav className="nt-public-nav" aria-label="Navigasi utama">
          <Link to="/" className="nt-btn nt-btn--secondary">
            Kembali ke beranda
          </Link>
        </nav>
      </header>

      <main className="nt-public-main">
        <article className="nt-policy">
          <p className="nt-public-eyebrow">Legal</p>
          <h1 className="nt-policy__title">Kebijakan Privasi NextTask</h1>
          <p className="nt-policy__updated">Terakhir diperbarui: {LAST_UPDATED}</p>

          <p>
            Kebijakan Privasi ini menjelaskan bagaimana NextTask (&quot;kami&quot;) mengelola
            informasi saat kamu menggunakan aplikasi web NextTask di{' '}
            <a href="https://todo2412.vercel.app">https://todo2412.vercel.app</a>.
          </p>

          <h2>1. Informasi yang kami kumpulkan</h2>
          <ul>
            <li>
              <strong>Data akun:</strong> nama, alamat email, kata sandi yang disimpan dalam bentuk
              terenkripsi (hash), dan foto profil jika kamu mengunggahnya atau masuk dengan Google.
            </li>
            <li>
              <strong>Konten aplikasi:</strong> target, tugas, catatan, dan data lain yang kamu buat
              di dalam NextTask.
            </li>
            <li>
              <strong>Data teknis:</strong> informasi yang diperlukan untuk menjaga keamanan dan
              operasional layanan, seperti log kesalahan dan alamat IP.
            </li>
          </ul>

          <h2>2. Penggunaan informasi</h2>
          <p>Kami menggunakan informasi tersebut untuk:</p>
          <ul>
            <li>menyediakan, memelihara, dan meningkatkan fitur NextTask;</li>
            <li>autentikasi akun, termasuk masuk dengan Google;</li>
            <li>mengirim email verifikasi, reset kata sandi, dan pemberitahuan penting terkait layanan;</li>
            <li>menjaga keamanan layanan dan mencegah penyalahgunaan.</li>
          </ul>

          <h2>3. Penggunaan Google Drive API</h2>
          <p>
            NextTask menggunakan Google Drive API untuk fungsi pencadangan (backup) database
            aplikasi. Akses ini memakai scope <code>drive.file</code> dan hanya digunakan oleh
            server aplikasi untuk membuat serta mengelola file backup database di folder Google
            Drive milik pemilik aplikasi.
          </p>
          <ul>
            <li>
              NextTask tidak membaca, mengubah, menghapus, atau membagikan file Google Drive milik
              pengguna di luar file yang dibuat oleh aplikasi.
            </li>
            <li>
              Data pengguna Google tidak digunakan untuk iklan dan tidak dijual atau dibagikan kepada
              pihak ketiga.
            </li>
            <li>
              Penggunaan dan pemrosesan informasi yang diterima dari Google API mematuhi{' '}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noreferrer"
              >
                Google API Services User Data Policy
              </a>
              , termasuk ketentuan Limited Use.
            </li>
          </ul>

          <h2>4. Berbagi informasi</h2>
          <p>
            Kami tidak menjual data pribadimu. Informasi hanya dibagikan kepada penyedia layanan
            infrastruktur yang diperlukan agar aplikasi berjalan (misalnya hosting, penyimpanan
            media, dan pengiriman email), atau jika diwajibkan oleh hukum.
          </p>

          <h2>5. Keamanan data</h2>
          <p>
            Kami menerapkan langkah teknis yang wajar untuk melindungi data, seperti koneksi HTTPS,
            hashing kata sandi, dan pembatasan akses ke data produksi. Namun, tidak ada sistem yang
            sepenuhnya bebas risiko.
          </p>

          <h2>6. Retensi dan penghapusan data</h2>
          <p>
            Data akun dan konten disimpan selama akunmu aktif. Kamu dapat meminta penghapusan akun
            beserta datanya dengan menghubungi kami di alamat email di bawah. Kami akan memproses
            permintaan tersebut dalam waktu yang wajar.
          </p>

          <h2>7. Hak pengguna</h2>
          <p>
            Kamu berhak mengakses, memperbarui, atau meminta penghapusan data pribadimu, serta
            menarik kembali izin akses Google yang pernah diberikan melalui pengaturan akun Google.
          </p>

          <h2>8. Perubahan kebijakan</h2>
          <p>
            Kebijakan ini dapat diperbarui dari waktu ke waktu. Perubahan penting akan dicantumkan
            pada halaman ini dengan tanggal pembaruan terbaru.
          </p>

          <h2>9. Hubungi kami</h2>
          <p>
            Jika ada pertanyaan tentang Kebijakan Privasi ini, hubungi:{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
        </article>
      </main>

      <footer className="nt-public-footer">
        <span>&copy; {new Date().getFullYear()} NextTask</span>
        <nav aria-label="Tautan legal">
          <Link to="/">Beranda</Link>
        </nav>
      </footer>
    </div>
  )
}
