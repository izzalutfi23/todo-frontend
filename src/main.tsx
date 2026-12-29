import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AuthProvider } from './context/AuthContext'
import App from './App.tsx'

// Bootstrap CSS + icons (dipertahankan selama transisi)
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'

// NextTask design system — urutan penting
import './assets/css/tokens.css'
import './assets/css/base.css'
import './assets/css/components.css'
import './assets/css/layout.css'
import './assets/css/auth.css'
import './assets/css/dashboard.css'
import './assets/css/target.css'
import './assets/css/tasks.css'
import './assets/css/notes.css'
import './assets/css/profile.css'
import './assets/css/not-found.css'
import './assets/css/public-pages.css'

// Bootstrap JS (dropdown/modal legacy)
import 'bootstrap/dist/js/bootstrap.bundle.min.js'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)
