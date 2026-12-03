import { motion } from 'framer-motion'
import {
  Activity,
  ArrowRight,
  BarChart3,
  FileText,
  MessageSquare,
  Plus,
  Sparkles,
  UploadCloud,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import PageShell from '../components/PageShell'
import { api } from '../lib/api'
import { formatRelativeTime, getInitials } from '../lib/utils'
import { useAuth, useChat } from '../context/hooks'

const tooltipStyle = {
  backgroundColor: 'rgba(10,10,20,0.92)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '12px',
  color: '#e2e8f0',
  fontSize: '12px',
}

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5">
      <div className="flex items-center justify-between">
        <span className={`grid h-11 w-11 place-items-center rounded-2xl ${accent}`}><Icon size={19} /></span>
        <span className="font-display text-3xl font-bold text-white">{value}</span>
      </div>
      <p className="mt-3 text-xs font-medium uppercase tracking-[0.18em] text-slate-500">{label}</p>
    </motion.div>
  )
}

function ChartCard({ title, children, delay = 0 }) {
  return (
    <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} className="glass rounded-[1.75rem] p-5">
      <h3 className="mb-4 font-display text-base font-semibold text-white">{title}</h3>
      <div className="h-64">{children}</div>
    </motion.section>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { conversations, selectConversation } = useChat()
  const navigate = useNavigate()
  const [overview, setOverview] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [overviewData, analyticsData, activityData] = await Promise.all([
          api.dashboardOverview(),
          api.dashboardAnalytics(),
          api.dashboardActivity(12),
        ])
        if (cancelled) return
        setOverview(overviewData)
        setAnalytics(analyticsData)
        setActivity(activityData.activity ?? [])
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load dashboard.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const profile = overview?.user ?? user
  const stats = overview?.stats ?? {}
  const firstName = (profile?.full_name || 'there').split(' ')[0]

  function openConversation(remoteId) {
    const local = conversations.find((conversation) => conversation.id === remoteId || conversation.remoteId === remoteId)
    if (local) selectConversation(local.id)
    navigate('/')
  }

  if (loading) {
    return (
      <PageShell eyebrow="Dashboard" title="Loading your workspace" description="Fetching conversations, documents, and usage analytics.">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => <div key={index} className="h-28 animate-pulse rounded-3xl bg-white/[0.05]" />)}
        </div>
      </PageShell>
    )
  }

  if (error) {
    return (
      <PageShell eyebrow="Dashboard" title="Dashboard unavailable" description={error}>
        <button type="button" onClick={() => window.location.reload()} className="glow-button rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-3 text-sm font-semibold text-white">Retry</button>
      </PageShell>
    )
  }

  return (
    <PageShell
      eyebrow="Dashboard"
      title={`Welcome back, ${firstName}`}
      description="Your conversations, documents, and AI usage at a glance."
    >
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            {profile?.profile_image ? (
              <img src={`${import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000'}${profile.profile_image}`} alt="" className="h-16 w-16 rounded-3xl border border-white/15 object-cover" />
            ) : (
              <div className="grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-violet-500 to-cyan-400 font-display text-xl font-bold text-white">{getInitials(profile?.full_name || 'Nexus')}</div>
            )}
            <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border border-slate-950 bg-emerald-400 text-slate-950"><Sparkles size={12} /></span>
          </div>
          <div>
            <p className="text-xs text-slate-500">Member since {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : '—'}</p>
            <p className="text-sm text-slate-400">{profile?.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => { selectConversation(null); navigate('/') }} className="glow-button flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> New chat</button>
          <button type="button" onClick={() => navigate('/documents')} className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"><UploadCloud size={16} /> Upload PDF</button>
          <button type="button" onClick={() => navigate('/documents')} className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"><FileText size={16} /> Documents</button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={MessageSquare} label="Conversations" value={stats.total_conversations ?? 0} accent="bg-violet-500/15 text-violet-200" />
        <StatCard icon={Activity} label="Messages" value={stats.total_messages ?? 0} accent="bg-cyan-400/15 text-cyan-200" />
        <StatCard icon={Sparkles} label="AI responses" value={stats.ai_responses ?? 0} accent="bg-emerald-400/15 text-emerald-200" />
        <StatCard icon={FileText} label="Documents" value={stats.total_documents ?? 0} accent="bg-amber-400/15 text-amber-200" />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <ChartCard title="Daily activity (last 30 days)" delay={0.05}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.daily ?? []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 10 }} tickFormatter={(value) => value.slice(5)} interval={4} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="messages" name="Messages" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                <Bar dataKey="responses" name="AI responses" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Weekly conversations" delay={0.1}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics?.weekly ?? []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="week" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="conversations" name="Conversations" stroke="#22d3ee" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        <div className="space-y-5">
          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="glass rounded-[1.75rem] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">Recent conversations</h3>
              <button type="button" onClick={() => navigate('/history')} className="flex items-center gap-1 text-xs text-cyan-300 hover:text-cyan-200">View all <ArrowRight size={12} /></button>
            </div>
            <div className="space-y-2">
              {(overview?.recent_conversations ?? []).length === 0 ? (
                <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs text-slate-500">No conversations yet. Start a new chat to build history.</p>
              ) : overview.recent_conversations.map((conversation) => (
                <button key={conversation.id} type="button" onClick={() => openConversation(conversation.id)} className="w-full rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-left transition hover:border-cyan-300/30 hover:bg-cyan-400/[0.06]">
                  <p className="truncate text-sm font-semibold text-white">{conversation.title || 'Untitled chat'}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{conversation.message_count} messages • {formatRelativeTime(Date.parse(conversation.updated_at))}</p>
                </button>
              ))}
            </div>
          </motion.section>

          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="glass rounded-[1.75rem] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">Recent documents</h3>
              <button type="button" onClick={() => navigate('/documents')} className="flex items-center gap-1 text-xs text-cyan-300 hover:text-cyan-200">Manage <ArrowRight size={12} /></button>
            </div>
            <div className="space-y-2">
              {(overview?.recent_documents ?? []).length === 0 ? (
                <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs text-slate-500">No documents uploaded yet.</p>
              ) : overview.recent_documents.map((document) => (
                <button key={document.id} type="button" onClick={() => navigate('/documents')} className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-left transition hover:border-cyan-300/30 hover:bg-cyan-400/[0.06]">
                  <FileText size={16} className="shrink-0 text-cyan-300" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">{document.filename}</span>
                    <span className="block text-[11px] text-slate-500">{document.status} • {document.page_count} pages</span>
                  </span>
                </button>
              ))}
            </div>
          </motion.section>

          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="glass rounded-[1.75rem] p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">Recent activity</h3>
              <Users size={16} className="text-slate-500" />
            </div>
            <div className="nice-scrollbar max-h-64 space-y-2 overflow-y-auto pr-1">
              {activity.length === 0 ? (
                <p className="text-xs text-slate-500">No recent activity yet.</p>
              ) : activity.map((event, index) => (
                <div key={index} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <p className="truncate text-xs font-medium text-white">{event.type === 'document' ? event.text : `${event.actor === 'user' ? 'You' : 'Nexus'} • ${event.conversation_title || 'Chat'}`}</p>
                  {event.type === 'message' && <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{event.text}</p>}
                  <p className="mt-1 text-[10px] text-slate-600">{event.created_at ? formatRelativeTime(Date.parse(event.created_at)) : ''}</p>
                </div>
              ))}
            </div>
          </motion.section>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <button type="button" onClick={() => navigate('/documents')} className="glass rounded-3xl p-5 text-left transition hover:border-cyan-300/30"><BarChart3 className="text-cyan-300" size={20} /><p className="mt-3 text-sm font-semibold text-white">Document intelligence</p><p className="mt-1 text-xs text-slate-500">Upload PDFs and ask grounded questions.</p></button>
        <button type="button" onClick={() => navigate('/settings')} className="glass rounded-3xl p-5 text-left transition hover:border-violet-300/30"><Sparkles className="text-violet-300" size={20} /><p className="mt-3 text-sm font-semibold text-white">Preferences</p><p className="mt-1 text-xs text-slate-500">Tune theme, response style, and privacy.</p></button>
        <button type="button" onClick={() => navigate('/notifications')} className="glass rounded-3xl p-5 text-left transition hover:border-emerald-300/30"><Activity className="text-emerald-300" size={20} /><p className="mt-3 text-sm font-semibold text-white">Notifications</p><p className="mt-1 text-xs text-slate-500">{stats.unread_notifications ?? 0} unread updates.</p></button>
      </div>
    </PageShell>
  )
}
