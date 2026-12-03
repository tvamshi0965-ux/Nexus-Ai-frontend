import { motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  RefreshCw,
  Send,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import PageShell from '../components/PageShell'
import { api, documentChatStream } from '../lib/api'
import { useToast } from '../context/hooks'

const MarkdownMessage = lazy(() => import('../components/MarkdownMessage'))

const MAX_MB = 25

function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

function statusBadge(status) {
  const styles = {
    uploaded: 'border-slate-300/20 bg-slate-400/10 text-slate-200',
    processing: 'border-amber-300/20 bg-amber-400/10 text-amber-100',
    completed: 'border-emerald-300/20 bg-emerald-400/10 text-emerald-100',
    failed: 'border-rose-300/20 bg-rose-500/10 text-rose-100',
  }
  const icons = {
    uploaded: Clock,
    processing: Loader2,
    completed: CheckCircle2,
    failed: AlertTriangle,
  }
  const Icon = icons[status] ?? Clock
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${styles[status] ?? styles.uploaded}`}>
      <Icon size={12} className={status === 'processing' ? 'animate-spin' : ''} /> {status}
    </span>
  )
}

export default function DocumentsPage() {
  const { showToast } = useToast()
  const [documents, setDocuments] = useState([])
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(0)
  const [dragActive, setDragActive] = useState(false)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [conversationId, setConversationId] = useState(null)
  const fileInputRef = useRef(null)
  const abortRef = useRef(null)
  const scrollRef = useRef(null)

  const refreshDocuments = useCallback(async () => {
    try {
      const data = await api.listDocuments()
      setDocuments(data)
    } catch (error) {
      showToast(error.message || 'Could not load documents.', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    refreshDocuments()
  }, [refreshDocuments])

  useEffect(() => {
    const hasProcessing = documents.some((document) => !['completed', 'failed'].includes(document.status))
    if (!hasProcessing) return
    const interval = window.setInterval(refreshDocuments, 4000)
    return () => window.clearInterval(interval)
  }, [documents, refreshDocuments])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  function toggleDocument(documentId) {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(documentId)) next.delete(documentId)
      else next.add(documentId)
      return next
    })
  }

  function validateFiles(fileList) {
    const files = Array.from(fileList ?? [])
    const valid = []
    for (const file of files) {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        showToast(`${file.name} is not a PDF.`, 'error')
        continue
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        showToast(`${file.name} exceeds ${MAX_MB}MB.`, 'error')
        continue
      }
      valid.push(file)
    }
    return valid
  }

  async function uploadFiles(fileList) {
    const files = validateFiles(fileList)
    if (!files.length) return
    setUploading((count) => count + files.length)
    for (const file of files) {
      try {
        await api.uploadDocument(file)
        showToast(`${file.name} uploaded.`, 'success')
      } catch (error) {
        showToast(error.message || `Could not upload ${file.name}.`, 'error')
      } finally {
        setUploading((count) => Math.max(0, count - 1))
      }
    }
    await refreshDocuments()
  }

  async function handleDelete(document) {
    if (!window.confirm(`Delete "${document.filename}" and its indexed content?`)) return
    try {
      await api.deleteDocument(document.id)
      setSelectedIds((current) => {
        const next = new Set(current)
        next.delete(document.id)
        return next
      })
      showToast('Document deleted.', 'info')
      await refreshDocuments()
    } catch (error) {
      showToast(error.message || 'Could not delete document.', 'error')
    }
  }

  async function handleReprocess(document) {
    try {
      await api.reprocessDocument(document.id)
      showToast('Reprocessing started.', 'info')
      await refreshDocuments()
    } catch (error) {
      showToast(error.message || 'Could not reprocess document.', 'error')
    }
  }

  function patchMessage(messageId, updater) {
    setMessages((current) => current.map((message) => (message.id === messageId ? updater(message) : message)))
  }

  async function sendMessage(event) {
    event.preventDefault()
    const prompt = input.trim()
    if (!prompt || sending) return
    if (!selectedIds.size) {
      showToast('Select at least one completed document first.', 'info')
      return
    }

    const userMessage = { id: `user-${Date.now()}`, role: 'user', content: prompt, createdAt: Date.now() }
    const assistantId = `assistant-${Date.now()}`
    setMessages((current) => [...current, userMessage, { id: assistantId, role: 'assistant', content: '', sources: [], status: 'streaming', createdAt: Date.now() }])
    setInput('')
    setSending(true)

    const abortController = new AbortController()
    abortRef.current = abortController

    try {
      const done = await documentChatStream(
        {
          conversation_id: conversationId || undefined,
          document_ids: [...selectedIds],
          message: prompt,
          response_style: 'balanced',
        },
        {
          signal: abortController.signal,
          onDelta: (delta) => patchMessage(assistantId, (message) => ({ ...message, content: `${message.content}${delta}` })),
        },
      )
      if (done?.conversation_id) setConversationId(done.conversation_id)
      patchMessage(assistantId, (message) => ({
        ...message,
        status: 'complete',
        sources: done?.sources ?? [],
      }))
    } catch (error) {
      if (error?.name !== 'AbortError') {
        patchMessage(assistantId, (message) => ({
          ...message,
          content: message.content || `**Error:** ${error.message}`,
          status: 'complete',
        }))
        showToast(error.message || 'Document chat failed.', 'error')
      }
    } finally {
      abortRef.current = null
      setSending(false)
    }
  }

  function stopSending() {
    abortRef.current?.abort()
  }

  return (
    <PageShell
      eyebrow="Document intelligence"
      title="Documents & RAG"
      description="Upload PDFs, let Nexus index them, then ask grounded questions with source citations."
    >
      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-[2rem] p-5">
          <div
            onDragOver={(event) => { event.preventDefault(); setDragActive(true) }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(event) => { event.preventDefault(); setDragActive(false); uploadFiles(event.dataTransfer.files) }}
            className={`mb-5 rounded-3xl border border-dashed p-6 text-center transition ${dragActive ? 'border-cyan-300/60 bg-cyan-400/10' : 'border-white/15 bg-white/[0.03]'}`}
          >
            <UploadCloud className="mx-auto text-cyan-300" size={30} />
            <p className="mt-3 text-sm font-semibold text-white">Drag & drop PDFs</p>
            <p className="mt-1 text-xs text-slate-500">PDF only • max {MAX_MB}MB • multiple files supported</p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              {uploading ? `Uploading ${uploading}…` : 'Choose files'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              className="hidden"
              onChange={(event) => { uploadFiles(event.target.files); event.target.value = '' }}
            />
          </div>

          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">Library</h2>
            <span className="text-xs text-slate-500">{documents.length} file{documents.length === 1 ? '' : 's'}</span>
          </div>

          {loading ? (
            <div className="space-y-3">{Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-20 animate-pulse rounded-2xl bg-white/[0.05]" />)}</div>
          ) : documents.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center">
              <FileText className="mx-auto text-slate-500" size={34} />
              <p className="mt-3 text-sm text-slate-400">No documents yet. Upload a PDF to start document chat.</p>
            </div>
          ) : (
            <div className="nice-scrollbar max-h-[520px] space-y-3 overflow-y-auto pr-1">
              {documents.map((document) => {
                const selectable = document.status === 'completed'
                const checked = selectedIds.has(document.id)
                return (
                  <motion.article
                    key={document.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`rounded-3xl border p-4 transition ${checked ? 'border-cyan-300/40 bg-cyan-400/[0.07]' : 'border-white/10 bg-white/[0.03]'}`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        disabled={!selectable}
                        onClick={() => toggleDocument(document.id)}
                        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition ${checked ? 'border-cyan-300 bg-cyan-400 text-slate-950' : selectable ? 'border-white/25 text-transparent hover:border-cyan-300/60' : 'cursor-not-allowed border-white/10 text-transparent'}`}
                        aria-label={checked ? 'Deselect document' : 'Select document'}
                      >
                        <CheckCircle2 size={14} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <FileText size={16} className="shrink-0 text-cyan-300" />
                          <p className="truncate text-sm font-semibold text-white">{document.filename}</p>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500">{formatBytes(document.size_bytes)} • {document.page_count} page{document.page_count === 1 ? '' : 's'}</p>
                        <div className="mt-2 flex items-center gap-2">
                          {statusBadge(document.status)}
                          {document.error_message && <span className="truncate text-[11px] text-rose-300" title={document.error_message}>failed</span>}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      {document.status === 'failed' && (
                        <button type="button" onClick={() => handleReprocess(document)} className="flex items-center gap-1.5 rounded-xl bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10">
                          <RefreshCw size={12} /> Reprocess
                        </button>
                      )}
                      <button type="button" onClick={() => handleDelete(document)} className="ml-auto flex items-center gap-1.5 rounded-xl bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20">
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </motion.article>
                )
              })}
            </div>
          )}
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }} className="glass flex min-h-[620px] flex-col rounded-[2rem] p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Document chat</h2>
              <p className="text-xs text-slate-500">{selectedIds.size} document{selectedIds.size === 1 ? '' : 's'} selected • answers cite sources</p>
            </div>
            {conversationId && <button type="button" onClick={() => { setConversationId(null); setMessages([]) }} className="rounded-xl border border-white/10 px-3 py-1.5 text-xs text-slate-400 transition hover:bg-white/10">New doc chat</button>}
          </div>

          <div ref={scrollRef} className="nice-scrollbar flex-1 space-y-4 overflow-y-auto rounded-3xl border border-white/10 bg-black/15 p-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <FileText className="text-slate-600" size={44} />
                <p className="mt-4 text-sm font-semibold text-white">Ask about your documents</p>
                <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">Select completed PDFs, then ask questions like “Summarize this document” or “What does page 3 say about pricing?”</p>
              </div>
            ) : (
              messages.map((message) => (
                <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm ${message.role === 'user' ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white' : 'border border-white/10 bg-white/[0.05] text-slate-200'}`}>
                    {message.role === 'assistant' ? (
                      <Suspense fallback={<p className="text-slate-400">…</p>}>
                        <MarkdownMessage content={message.content || '…'} />
                      </Suspense>
                    ) : <p className="whitespace-pre-wrap">{message.content}</p>}
                    {message.sources?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {message.sources.map((source, index) => (
                          <span key={`${source.document_id}-${source.page}-${index}`} className="inline-flex items-center gap-1 rounded-full border border-cyan-300/20 bg-cyan-400/10 px-2.5 py-1 text-[11px] text-cyan-100">
                            <FileText size={11} /> {source.filename} · p. {source.page}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={sendMessage} className="mt-4 flex items-end gap-2">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(event) } }}
              placeholder={selectedIds.size ? 'Ask a question about the selected documents…' : 'Select documents to enable document chat'}
              rows={2}
              className="flex-1 resize-none rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10"
            />
            {sending ? (
              <button type="button" onClick={stopSending} className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-500/15 text-rose-200 transition hover:bg-rose-500/25" aria-label="Stop">
                <X size={18} />
              </button>
            ) : (
              <button type="submit" disabled={!input.trim() || !selectedIds.size} className="glow-button grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white transition disabled:opacity-50" aria-label="Send">
                <Send size={17} />
              </button>
            )}
          </form>
        </motion.section>
      </div>
    </PageShell>
  )
}
