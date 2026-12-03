import { Bell, LogOut, Menu, Moon, Sun } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth, useTheme } from '../context/hooks'
import { getInitials } from '../lib/utils'

export default function Header({ onMenuClick, title }) {
  const { darkMode, toggleTheme } = useTheme()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const displayName = user?.full_name || 'User'
  const initials = getInitials(displayName)

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/10 bg-white/60 px-4 py-3 backdrop-blur-2xl dark:bg-[#050816]/55 md:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-600 transition hover:bg-white/10 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={19} />
        </button>
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold text-slate-900 dark:text-white md:text-base">{title}</p>
          <p className="hidden text-xs text-slate-500 sm:block">{user?.email || 'Ambient intelligence, beautifully focused.'}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="hidden rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1.5 text-[11px] font-medium text-cyan-200 md:block">
          Secured
        </span>
        <button
          type="button"
          onClick={() => navigate('/notifications')}
          className="relative grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-600 transition hover:bg-white/10 hover:text-cyan-600 dark:text-slate-300 dark:hover:text-cyan-200"
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell size={18} />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-cyan-400" />
        </button>
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-gradient-to-br from-violet-500 to-cyan-400 text-sm font-bold text-white shadow-[0_0_20px_rgba(124,58,237,0.3)] transition hover:scale-105"
          aria-label="Open profile"
          title={displayName}
        >
          {initials}
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-600 transition hover:bg-rose-500/15 hover:text-rose-300 dark:text-slate-300"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut size={18} />
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-600 transition hover:bg-white/10 hover:text-cyan-600 dark:text-slate-300 dark:hover:text-cyan-200"
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Light mode' : 'Dark mode'}
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
  )
}
