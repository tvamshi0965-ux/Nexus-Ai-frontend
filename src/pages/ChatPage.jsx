import { motion } from 'framer-motion'
import { Eraser, Sparkles, Wand2, Zap } from 'lucide-react'
import { useEffect, useRef } from 'react'
import ChatInput from '../components/ChatInput'
import MessageBubble from '../components/MessageBubble'
import Orb from '../components/Orb'
import { useChat, usePreferences, useToast } from '../context/hooks'

const suggestions = [
  'Explain quantum computing in simple terms',
  'Create a React pricing card component',
  'Plan a product launch strategy',
  'Design a futuristic dashboard interface',
]

export default function ChatPage() {
  const {
    activeConversation,
    isGenerating,
    sendMessage,
    regenerateResponse,
    setMessageFeedback,
    clearConversation,
  } = useChat()
  const { showToast } = useToast()
  const { preferences } = usePreferences()
  const scrollRef = useRef(null)
  const messages = activeConversation?.messages ?? []
  const lastMessage = messages.at(-1)
  const canRegenerate = lastMessage?.role === 'assistant'

  useEffect(() => {
    const container = scrollRef.current
    if (!container) return
    const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 140
    if (nearBottom) {
      container.scrollTo({ top: container.scrollHeight, behavior: messages.length > 1 ? 'smooth' : 'auto' })
    }
  }, [messages.length, lastMessage?.content, isGenerating])

  function handleClear() {
    clearConversation()
    showToast('Conversation cleared.', 'info')
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {messages.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 md:px-8">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-white">{activeConversation?.title}</h2>
            <p className="text-xs text-slate-500">{messages.length} messages · {activeConversation?.remoteId ? 'Backend synced' : 'Local draft'}</p>
          </div>
          <button
            type="button"
            onClick={handleClear}
            disabled={isGenerating}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-rose-500/15 hover:text-rose-600 disabled:opacity-40 dark:text-slate-300 dark:hover:text-rose-200"
          >
            <Eraser size={14} />
            <span className="hidden sm:inline">Clear chat</span>
          </button>
        </div>
      )}

      <div ref={scrollRef} className="nice-scrollbar flex-1 overflow-y-auto px-4 py-6 md:px-8">
        {messages.length === 0 ? (
          <motion.section
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto flex min-h-full w-full max-w-4xl flex-col items-center justify-center text-center"
          >
            <div className="relative mb-8">
              <div className="pulse-ring absolute inset-0 rounded-full" />
              <Orb size={112} className="relative" />
            </div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white md:text-5xl"
            >
              What can I <span className="glow-text">help you with</span> today?
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-4 max-w-xl text-sm leading-6 text-slate-400 md:text-base"
            >
              Ask questions, generate code, explore ideas, and shape your next project with a conversational AI workspace.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28 }}
              className="mt-9 grid w-full grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {suggestions.map((suggestion, index) => (
                <motion.button
                  key={suggestion}
                  type="button"
                  onClick={() => sendMessage(suggestion)}
                  whileHover={{ y: -3, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ delay: index * 0.05 }}
                  className="glass group flex items-start gap-3 rounded-2xl p-4 text-left transition hover:border-cyan-300/30"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500/25 to-cyan-400/20 text-cyan-200 transition group-hover:from-violet-500/40 group-hover:to-cyan-400/30">
                    {index % 2 === 0 ? <Sparkles size={16} /> : <Wand2 size={16} />}
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-slate-100">{suggestion}</span>
                    <span className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <Zap size={12} className="text-amber-300" /> Quick start
                    </span>
                  </span>
                </motion.button>
              ))}
            </motion.div>
          </motion.section>
        ) : (
          <div className={`mx-auto flex w-full max-w-4xl flex-col ${preferences.compactMode ? 'gap-4' : 'gap-7'}`}>
            {messages.map((message, index) => (
              <MessageBubble
                key={message.id}
                message={message}
                canRegenerate={canRegenerate && index === messages.length - 1}
                onRegenerate={regenerateResponse}
                onFeedback={setMessageFeedback}
              />
            ))}
          </div>
        )}
      </div>

      <div className="shrink-0 px-4 pb-4 pt-2 md:px-8 md:pb-6">
        <ChatInput />
      </div>
    </div>
  )
}
