import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  Compass,
  FileText,
  History,
  LayoutDashboard,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  Star,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, useChat, useProfile } from '../context/hooks'
import { getInitials } from '../lib/utils'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/', label: 'AI Chat', icon: Sparkles, end: true },
  { to: '/history', label: 'History', icon: History },
  { to: '/documents', label: 'Documents', icon: FileText },
  { to: '/notifications', label: 'Alerts', icon: Bell },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/profile', label: 'Profile', icon: UserRound },
]

function ConversationItem({ conversation, isActive, onNavigate }) {
  const { selectConversation, deleteConversation, toggleFavorite } = useChat()

  function openConversation() {
    selectConversation(conversation.id)
    onNavigate()
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={{ duration: 0.22 }}
      className="group relative flex items-center"
    >
      <button
        type="button"
        onClick={openConversation}
        className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl py-2.5 pl-3 pr-16 text-left text-sm transition ${isActive ? 'bg-violet-600/15 text-slate-900 shadow-[inset_0_0_0_1px_rgba(99,102,241,0.22)] dark:text-white' : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'}`}
      >
        <MessageSquarePlus size={15} className="shrink-0 text-slate-500" />
        <span className="min-w-0 flex-1">
          <span className="block truncate">{conversation.title || 'New conversation'}</span>
          <span className="mt-0.5 block text-[11px] text-slate-500">
            {Math.max(conversation.remoteMessageCount ?? 0, conversation.messages.length)} message{Math.max(conversation.remoteMessageCount ?? 0, conversation.messages.length) === 1 ? '' : 's'}
          </span>
        </span>
      </button>
      <div className="absolute right-1 flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => toggleFavorite(conversation.id)}
          className={`rounded-md p-1.5 transition ${conversation.favorite ? 'text-amber-300' : 'text-slate-500 opacity-0 hover:text-amber-200 group-hover:opacity-100 group-focus-within:opacity-100'}`}
          aria-label={conversation.favorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Star size={14} fill={conversation.favorite ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          onClick={() => deleteConversation(conversation.id)}
          className="rounded-md p-1.5 text-slate-500 opacity-0 transition hover:bg-rose-500/15 hover:text-rose-300 group-hover:opacity-100 group-focus-within:opacity-100"
          aria-label="Delete conversation"
          title="Delete conversation"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </motion.div>
  )
}

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, onClose }) {
  const { conversations, favoriteConversations, activeConversationId, createNewChat } = useChat()
  const { profile } = useProfile()
  const { user } = useAuth()
  const displayName = user?.full_name || profile.name
  const displayInitials = getInitials(displayName)
  const navigate = useNavigate()
  const location = useLocation()
  const [search, setSearch] = useState('')

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase()
    const list = query
      ? conversations.filter((conversation) => conversation.title.toLowerCase().includes(query))
      : conversations
    return list.slice(0, 30)
  }, [conversations, search])

  function goHome() {
    createNewChat()
    navigate('/')
    onClose?.()
  }

  return (
    <aside
      className={`glass fixed inset-y-0 left-0 z-50 flex h-full w-[290px] flex-col border-r border-white/10 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:static lg:z-auto lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} ${collapsed ? 'lg:w-[86px]' : 'lg:w-[290px]'}`}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
        <button type="button" onClick={goHome} className="flex min-w-0 items-center gap-3 text-left">
          <img
            src="/logo.png"
            alt="Nexus AI logo"
            className="h-11 w-11 shrink-0 rounded-2xl object-cover shadow-[0_0_24px_rgba(34,211,238,0.25)] ring-1 ring-cyan-300/30"
          />
          <span className={`${collapsed ? 'lg:hidden' : ''} min-w-0`}>
            <span className="block truncate font-display text-lg font-bold text-white">Nexus AI</span>
            <span className="block text-[11px] uppercase tracking-[0.2em] text-cyan-700/80 dark:text-cyan-300/80">Copilot</span>
          </span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X size={18} />
        </button>
        <button
          type="button"
          onClick={() => setCollapsed((current) => !current)}
          className="hidden h-9 w-9 place-items-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white lg:grid"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <div className="space-y-4 overflow-y-auto p-4 nice-scrollbar">
        <motion.button
          type="button"
          onClick={goHome}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          className="glow-button flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 px-4 py-3 text-sm font-semibold text-white"
        >
          <MessageSquarePlus size={17} />
          <span className={collapsed ? 'lg:hidden' : ''}>New Chat</span>
        </motion.button>

        <div className={collapsed ? 'lg:hidden' : ''}>
          <label className="relative block">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search conversations"
              className="w-full rounded-xl border border-white/10 bg-black/15 py-2.5 pl-9 pr-3 text-sm text-slate-200 outline-none transition placeholder:text-slate-500 focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/15"
            />
          </label>
        </div>

        <nav className="space-y-1">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => onClose?.()}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${isActive ? 'bg-violet-600/15 text-slate-900 shadow-[inset_0_0_0_1px_rgba(99,102,241,0.22)] dark:text-white' : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'}`}
            >
              <Icon size={17} className={location.pathname === to ? 'text-cyan-300' : ''} />
              <span className={collapsed ? 'lg:hidden' : ''}>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className={collapsed ? 'lg:hidden' : ''}>
          {favoriteConversations.length > 0 && (
            <div className="mb-5">
              <div className="mb-2 flex items-center gap-2 px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-700/80 dark:text-amber-200/80">
                <Star size={13} /> Favorites
              </div>
              <div className="space-y-1">
                <AnimatePresence initial={false}>
                  {favoriteConversations.slice(0, 8).map((conversation) => (
                    <ConversationItem
                      key={conversation.id}
                      conversation={conversation}
                      isActive={conversation.id === activeConversationId}
                      onNavigate={() => {
                        selectConversation(conversation.id)
                        navigate('/')
                        onClose?.()
                      }}
                    />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}

          <div className="mb-2 flex items-center justify-between px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            <span>Recent chats</span>
            <NavLink to="/history" className="normal-case tracking-normal text-cyan-700 hover:text-cyan-600 dark:text-cyan-300/80 dark:hover:text-cyan-200" onClick={() => onClose?.()}>
              View all
            </NavLink>
          </div>

          <div className="space-y-1">
            <AnimatePresence initial={false}>
              {filteredConversations.length ? filteredConversations.map((conversation) => (
                <ConversationItem
                  key={conversation.id}
                  conversation={conversation}
                  isActive={conversation.id === activeConversationId}
                  onNavigate={() => {
                    selectConversation(conversation.id)
                    navigate('/')
                    onClose?.()
                  }}
                />
              )) : (
                <motion.p
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-xs text-slate-500"
                >
                  {search ? 'No conversations match your search.' : 'No conversations yet. Start a new chat.'}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 p-3">
        <NavLink
          to="/profile"
          onClick={() => onClose?.()}
          className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-white/[0.07]"
        >
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-400 text-sm font-bold text-white shadow-[0_0_24px_rgba(124,58,237,0.35)]">
            {displayInitials}
          </span>
          <span className={collapsed ? 'lg:hidden' : ''}>
            <span className="block text-sm font-semibold text-white">{displayName}</span>
            <span className="block text-xs text-slate-500">{profile.plan}</span>
          </span>
        </NavLink>
      </div>
    </aside>
  )
}
