import { motion } from 'framer-motion'
import { Bell, CheckCheck, FileText, ShieldCheck, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageShell from '../components/PageShell'
import { api } from '../lib/api'
import { useToast } from '../context/hooks'
import { formatRelativeTime } from '../lib/utils'

const typeStyles = {
  success: 'border-emerald-300/20 bg-emerald-400/10 text-emerald-200',
  warning: 'border-amber-300/20 bg-amber-400/10 text-amber-200',
  security: 'border-violet-300/20 bg-violet-400/10 text-violet-200',
  document: 'border-cyan-300/20 bg-cyan-400/10 text-cyan-200',
  info: 'border-slate-300/20 bg-slate-400/10 text-slate-200',
}

function iconFor(type) {
  if (type === 'security') return ShieldCheck
  if (type === 'document') return FileText
  return Bell
}

export default function NotificationsPage() {
  const { showToast } = useToast()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const data = await api.listNotifications()
        if (!cancelled) setNotifications(data)
      } catch (error) {
        if (!cancelled) showToast(error.message || 'Could not load notifications.', 'error')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [showToast])

  async function markRead(notification) {
    if (notification.is_read) return
    try {
      await api.markNotification(notification.id, true)
      setNotifications((current) => current.map((item) => (item.id === notification.id ? { ...item, is_read: true } : item)))
    } catch (error) {
      showToast(error.message || 'Could not update notification.', 'error')
    }
  }

  async function markAll() {
    const unread = notifications.filter((item) => !item.is_read)
    await Promise.all(unread.map((item) => api.markNotification(item.id, true).catch(() => null)))
    setNotifications((current) => current.map((item) => ({ ...item, is_read: true })))
    showToast('All notifications marked as read.', 'success')
  }

  async function remove(notification) {
    try {
      await api.deleteNotification(notification.id)
      setNotifications((current) => current.filter((item) => item.id !== notification.id))
    } catch (error) {
      showToast(error.message || 'Could not delete notification.', 'error')
    }
  }

  const unread = notifications.filter((item) => !item.is_read).length

  return (
    <PageShell eyebrow="Notifications" title="Updates & alerts" description="Profile changes, document processing, and account security events.">
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-slate-400">{unread} unread notification{unread === 1 ? '' : 's'}</p>
        <button type="button" onClick={markAll} disabled={!unread} className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50">
          <CheckCheck size={15} /> Mark all read
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-20 animate-pulse rounded-3xl bg-white/[0.05]" />)}</div>
      ) : notifications.length === 0 ? (
        <div className="glass rounded-[2rem] p-12 text-center">
          <Bell className="mx-auto text-slate-600" size={40} />
          <p className="mt-4 text-sm font-semibold text-white">No notifications yet</p>
          <p className="mt-1 text-xs text-slate-500">Document uploads, profile changes, and security events will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification, index) => {
            const Icon = iconFor(notification.type)
            return (
              <motion.article key={notification.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }} className={`glass flex items-start gap-4 rounded-3xl p-4 ${notification.is_read ? 'opacity-70' : ''}`}>
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl border ${typeStyles[notification.type] ?? typeStyles.info}`}><Icon size={18} /></span>
                <button type="button" onClick={() => markRead(notification)} className="min-w-0 flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-white">{notification.title}</p>
                    {!notification.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-300" />}
                  </div>
                  {notification.body && <p className="mt-1 text-xs leading-5 text-slate-400">{notification.body}</p>}
                  <p className="mt-2 text-[11px] text-slate-600">{formatRelativeTime(Date.parse(notification.created_at))}</p>
                </button>
                <button type="button" onClick={() => remove(notification)} className="rounded-xl p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-200" aria-label="Delete notification">
                  <Trash2 size={15} />
                </button>
              </motion.article>
            )
          })}
        </div>
      )}
    </PageShell>
  )
}
