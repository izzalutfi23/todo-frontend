import { ReactNode } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import BottomNav from './BottomNav'
import '../../assets/css/layout.css'

interface MainLayoutProps {
  children: ReactNode
  title: string
}

export default function MainLayout({ children, title }: MainLayoutProps) {
  return (
    <div className="app-layout">
      {/* Sidebar - Desktop only */}
      <Sidebar />

      {/* Main Content */}
      <main className="main-content">
        <Topbar title={title} />

        <div className="container-fluid px-3 px-md-4">
          {children}
        </div>
      </main>

      {/* Bottom Nav - Mobile only */}
      <BottomNav />
    </div>
  )
}
