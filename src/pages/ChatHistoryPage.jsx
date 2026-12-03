import { motion } from 'framer-motion'
import { MessageSquareText, Pencil, Search, Star, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Orb from '../components/Orb'
import { useChat, useToast } from '../context/hooks'
import { formatRelativeTime } from '../lib/utils'

function HistorySkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="glass h-36 animate-pulse rounded-3xl p-5">
          <div className="h-4 w-2/3 rounded bg-white/10" />
          <div className="mt-4 h-3 w-full rounded bg-white/10" />
          <div className="mt-2 h-3 w-4/5 rounded bg-white/10" />
          <div className="mt-6 h-8 w-24 rounded-xl bg-white/10" />
        </div>
      ))}
    </div>
  )
}

export default function ChatHistoryPage() {
  const {
    conversations,
    favoriteConversations,
    selectConversation,
    deleteConversation,
    toggleFavorite,
    clearConversation,
    renameConversation,
  } = useChat()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const timeout = window.setTimeout(() => setLoading(false), 450)
    return () => window.clearTimeout(timeout)
  }, [])

  const filtered = useMemo(() => {
    const source = filter === 'favorites' ? favoriteConversations : conversations
    const normalized = query.trim().toLowerCase()
    if (!normalized) return source
    return source.filter((conversation) => conversation.title.toLowerCase().includes(normalized))
  }, [conversations, favoriteConversations, filter, query])

  function openConversation(conversation) {
    selectConversation(conversation.id)
    navigate('/')
  }

  return (
    <div className="nice-scrollbar flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"
        >
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-200">
              <MessageSquareText size={14} /> Persistent workspace
            </div>
            <h1 className="font-display text-3xl font-bold text-white md:text-4xl">Conversation archive</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Search, revisit, favorite, rename, or remove conversations. Synced chats are stored permanently in the backend database.
            </p>
          </div>
          <div className="glass flex items-center gap-5 rounded-2xl px-5 py-4 text-center">
            <div><p className="font-display text-2xl font-bold text-white">{conversations.length}</p><p className="text-xs text-slate-500">Total chats</p></div>
            <div className="h-10 w-px bg-white/10" />
            <div><p className="font-display text-2xl font-bold text-amber-300">{favoriteConversations.length}</p><p className="text-xs text-slate-500">Favorites</p></div>
            <div className="h-10 w-px bg-white/10" />
            <div><p className="font-display text-2xl font-bold text-cyan-300">{conversations.reduce((sum, item) => sum + Math.max(item.remoteMessageCount ?? 0, item.messages.length), 0)}</p><p className="text-xs text-slate-500">Messages</p></div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
        >
          <label className="glass relative block w-full max-w-md">
            <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search chat titles..."
              className="w-full rounded-2xl border border-transparent bg-transparent py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-300/40"
            />
          </label>
          <div className="flex rounded-2xl border border-white/10 bg-white/[0.04] p-1">
            {['all', 'favorites'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`rounded-xl px-4 py-2 text-sm font-medium capitalize transition ${filter === item ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-[0_0_24px_rgba(124,58,237,0.3)]' : 'text-slate-400 hover:text-white'}`}
              >
                {item}
              </button>
            ))}
          </div>
        </motion.div>

        {loading ? <HistorySkeleton /> : filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass mx-auto flex max-w-xl flex-col items-center rounded-[2rem] px-8 py-14 text-center"
          >
            <Orb size={86} />
            <h2 className="mt-6 font-display text-2xl font-bold text-white">Nothing archived here</h2>
            <p className="mt-2 text-sm text-slate-400">Start a conversation from the dashboard and it will appear in your history.</p>
          </motion.div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((conversation, index) => (
              <motion.article
                key={conversation.id}
                layout
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ delay: Math.min(index * 0.04, 0.3), duration: 0.32 }}
                className="glass group flex min-h-44 flex-col rounded-[1.75rem] p-5 transition hover:-translate-y-1 hover:border-cyan-300/25"
              >
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => openConversation(conversation)} className="min-w-0 flex-1 text-left">
                    <h3 className="truncate font-display text-lg font-semibold text-white transition group-hover:text-cyan-100">
                      {conversation.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">Updated {formatRelativeTime(conversation.updatedAt)}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(conversation.id)}
                    className={`rounded-xl p-2 transition ${conversation.favorite ? 'bg-amber-400/15 text-amber-300' : 'text-slate-500 hover:bg-white/10 hover:text-amber-200'}`}
                    aria-label={conversation.favorite ? 'Remove favorite' : 'Add favorite'}
                  >
                    <Star size={16} fill={conversation.favorite ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <button type="button" onClick={() => openConversation(conversation)} className="mt-4 flex-1 text-left">
                  <p className="line-clamp-3 text-sm leading-6 text-slate-400">
                    {conversation.messages.find((message) => message.role === 'user')?.content || (conversation.remoteMessageCount ? 'Synced conversation' : 'Empty conversation')}
                  </p>
                </button>

                <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                  <span className="text-xs text-slate-500">{Math.max(conversation.remoteMessageCount ?? 0, conversation.messages.length)} messages</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nextTitle = window.prompt('Rename conversation', conversation.title)
                        if (nextTitle?.trim()) {
                          renameConversation(conversation.id, nextTitle)
                          showToast('Conversation renamed.', 'success')
                        }
                      }}
                      className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-white/10 hover:text-white"
                    >
                      <Pencil size={13} /> Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearConversation(conversation.id)
                        showToast('Conversation cleared.', 'info')
                      }}
                      className="rounded-xl px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-white/10 hover:text-white"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteConversation(conversation.id)
                        showToast('Conversation deleted.', 'info')
                      }}
                      className="flex items-center gap-1.5 rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
