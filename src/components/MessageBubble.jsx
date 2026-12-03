import { motion } from 'framer-motion'
import { Check, Copy, RotateCcw, ThumbsDown, ThumbsUp } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { usePreferences, useToast } from '../context/hooks'
import { api } from '../lib/api'
import { formatTime } from '../lib/utils'
import Orb from './Orb'
import TypingIndicator from './TypingIndicator'

const MarkdownMessage = lazy(() => import('./MarkdownMessage'))

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    textarea.remove()
    return true
  }
}

export default function MessageBubble({ message, canRegenerate, onRegenerate, onFeedback }) {
  const [copied, setCopied] = useState(false)
  const { preferences } = usePreferences()
  const { showToast } = useToast()
  const isUser = message.role === 'user'
  const isStreaming = message.status === 'streaming'

  async function handleCopy() {
    await copyText(message.content)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {!isUser && <Orb size={38} className="mt-1 hidden sm:grid" />}

      <div className={`min-w-0 max-w-[min(88%,760px)] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div className={`px-4 py-3 ${isUser ? 'rounded-2xl rounded-br-md border border-violet-300/20 bg-gradient-to-br from-violet-600/85 to-indigo-600/85 text-white shadow-[0_15px_45px_rgba(124,58,237,0.25)]' : 'glass rounded-2xl rounded-bl-md'}`}>
          {isUser ? (
            <p className="whitespace-pre-wrap text-[0.95rem] leading-7">{message.content}</p>
          ) : message.content ? (
            <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-white/10" />}>
              <MarkdownMessage content={message.content} />
            </Suspense>
          ) : (
            <TypingIndicator label="Nexus is composing" />
          )}

          {isStreaming && message.content && (
            <span className="ml-1 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-cyan-300 align-middle" />
          )}
        </div>

        {!isUser && message.searchMode && message.searchMode !== 'normal' && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1">
            <span className="rounded-full border border-cyan-300/25 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-100">
              {message.searchMode === 'research' ? 'Research agent' : message.searchMode === 'deep' ? 'Deep research' : 'Web search'}
            </span>
            {message.searchStatus && message.searchStatus !== 'complete' && (
              <span className="text-[10px] text-slate-500">
                {{ analyzing: 'Analyzing', searching: 'Searching', fetching: 'Opening sources', generating: 'Generating', planning: 'Planning', comparing: 'Comparing', reporting: 'Writing report', running: 'Researching', error: 'Failed', cancelled: 'Cancelled' }[message.searchStatus] ?? message.searchStatus}
              </span>
            )}
            {(message.sources ?? []).slice(0, 5).map((source) => (
              <a
                key={source.url}
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="max-w-[180px] truncate rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] text-slate-300 transition hover:border-cyan-300/40 hover:text-cyan-100"
                title={source.published_date ? `${source.title} · ${source.published_date}` : source.title}
              >
                {source.title || source.url}
              </a>
            ))}
          </div>
        )}

        {!isUser && message.research && message.research.status !== 'completed' && (
          <div className="mt-2 w-full max-w-[520px] rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="truncate">{message.research.currentStage || message.research.status}</span>
              <span>{message.research.progress ?? 0}%{message.research.sourceCount ? ` · ${message.research.sourceCount} sources` : ''}</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all" style={{ width: `${message.research.progress ?? 0}%` }} />
            </div>
          </div>
        )}

        {!isUser && message.research?.status === 'completed' && message.research.taskId && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1">
            <span className="text-[10px] uppercase tracking-wide text-slate-500">Export</span>
            {['md', 'html', 'pdf', 'docx'].map((format) => (
              <button
                key={format}
                type="button"
                onClick={async () => {
                  try {
                    await api.researchExport(message.research.taskId, format)
                  } catch (error) {
                    showToast(error.message || 'Export failed', 'error')
                  }
                }}
                className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-300 transition hover:border-cyan-300/40 hover:text-cyan-100"
              >
                {format}
              </button>
            ))}
          </div>
        )}

        {!isUser && (
          <div className="mt-2 flex items-center gap-1 px-1 text-slate-500">
            {preferences.showTimestamps && <span className="mr-2 text-[11px]">{formatTime(message.createdAt)}</span>}
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-lg p-1.5 transition hover:bg-white/10 hover:text-cyan-200"
              aria-label="Copy response"
              title="Copy response"
            >
              {copied ? <Check size={15} className="text-emerald-300" /> : <Copy size={15} />}
            </button>
            <button
              type="button"
              onClick={() => onRegenerate?.()}
              disabled={!canRegenerate || isStreaming}
              className="rounded-lg p-1.5 transition hover:bg-white/10 hover:text-violet-200 disabled:cursor-not-allowed disabled:opacity-35"
              aria-label="Regenerate response"
              title="Regenerate response"
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              onClick={() => onFeedback?.(message.id, 'like')}
              className={`rounded-lg p-1.5 transition hover:bg-white/10 ${message.feedback === 'like' ? 'text-emerald-300' : 'hover:text-emerald-200'}`}
              aria-label="Like response"
              aria-pressed={message.feedback === 'like'}
            >
              <ThumbsUp size={15} fill={message.feedback === 'like' ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={() => onFeedback?.(message.id, 'dislike')}
              className={`rounded-lg p-1.5 transition hover:bg-white/10 ${message.feedback === 'dislike' ? 'text-rose-300' : 'hover:text-rose-200'}`}
              aria-label="Dislike response"
              aria-pressed={message.feedback === 'dislike'}
            >
              <ThumbsDown size={15} fill={message.feedback === 'dislike' ? 'currentColor' : 'none'} />
            </button>
          </div>
        )}

        {isUser && preferences.showTimestamps && <span className="mt-1 px-1 text-[11px] text-slate-500">{formatTime(message.createdAt)}</span>}
      </div>
    </motion.article>
  )
}
