import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import BackgroundFX from './BackgroundFX'
import Header from './Header'
import Sidebar from './Sidebar'

const titles = {
  '/': 'AI Chat',
  '/dashboard': 'Dashboard',
  '/chat': 'AI Chat',
  '/history': 'Chat History',
  '/documents': 'Documents & RAG',
  '/notifications': 'Notifications',
  '/explore': 'Explore AI Features',
  '/settings': 'Settings',
  '/profile': 'User Profile',
  '/about': 'About Us',
  '/privacy': 'Privacy Policy',
  '/terms': 'Terms & Conditions',
}

export default function Layout() {
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('nexus-ai-sidebar-collapsed') === 'true')
  const [mobileOpen, setMobileOpen] = useState(false)
  const title = titles[location.pathname] ?? 'Nexus AI'

  useEffect(() => {
    localStorage.setItem('nexus-ai-sidebar-collapsed', String(collapsed))
  }, [collapsed])

  return (
    <div className="relative z-10 flex h-screen overflow-hidden">
      <BackgroundFX />

      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation overlay"
        />
      )}

      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header title={title} onMenuClick={() => setMobileOpen(true)} />
        <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex min-h-0 flex-1 flex-col"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
