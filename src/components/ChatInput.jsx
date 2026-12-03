import { motion } from 'framer-motion'
import { ArrowUp, Bot, Globe, Layers, Mic, Paperclip, Sparkles, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useChat, usePreferences, useToast } from '../context/hooks'

export default function ChatInput() {
  const { sendMessage, isGenerating, stopGeneration } = useChat()
  const { preferences, updatePreference } = usePreferences()
  const { showToast } = useToast()
  const [value, setValue] = useState('')
  const [isListening, setIsListening] = useState(false)
  const textareaRef = useRef(null)
  const fileRef = useRef(null)
  const recognitionRef = useRef(null)

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`
  }, [value])

  useEffect(() => () => {
    recognitionRef.current?.stop?.()
  }, [])

  function submit() {
    if (!value.trim() || isGenerating) return
    if (sendMessage(value)) setValue('')
  }

  function handleKeyDown(event) {
    const shouldSend = preferences.sendOnEnter
      ? event.key === 'Enter' && !event.shiftKey
      : event.key === 'Enter' && (event.ctrlKey || event.metaKey)

    if (shouldSend) {
      event.preventDefault()
      submit()
    }

    if (event.key === 'Escape' && isGenerating) {
      stopGeneration()
    }
  }

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        textareaRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  function toggleVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      showToast('Voice input is not supported by this browser.', 'info')
      return
    }

    if (isListening) {
      recognitionRef.current?.stop()
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    recognition.continuous = false
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript)
        .filter(Boolean)
        .join(' ')
      if (transcript) {
        setValue((current) => `${current} ${transcript}`.trim())
      }
    }
    recognition.onend = () => setIsListening(false)
    recognition.onerror = () => {
      setIsListening(false)
      showToast('Voice input was interrupted.', 'info')
    }

    recognitionRef.current = recognition
    setIsListening(true)
    recognition.start()
  }

  function handleFiles(event) {
    const files = Array.from(event.target.files ?? [])
    if (!files.length) return
    const names = files.map((file) => `[Attached: ${file.name}]`).join(' ')
    setValue((current) => `${current} ${names}`.trim())
    showToast(`${files.length} file${files.length === 1 ? '' : 's'} attached to your draft.`, 'info')
    event.target.value = ''
  }

  return (
    <div className="glass-strong neon-border mx-auto w-full max-w-4xl rounded-[1.75rem] p-2 shadow-[0_25px_90px_rgba(76,29,149,0.28)]">
      <div className="flex items-end gap-2">
        <input
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFiles}
        />
        <div className="nice-scrollbar flex max-w-[54%] shrink-0 items-center gap-1 self-center overflow-x-auto rounded-2xl border border-white/10 bg-black/15 p-1 sm:max-w-none">
          {[
            { value: 'normal', label: 'Normal', icon: Sparkles },
            { value: 'web', label: 'Web', icon: Globe },
            { value: 'deep', label: 'Deep', icon: Layers },
            { value: 'research', label: 'Agent', icon: Bot },
          ].map((mode) => {
            const Icon = mode.icon
            const active = (preferences.searchMode || 'normal') === mode.value
            return (
              <button
                key={mode.value}
                type="button"
                onClick={() => updatePreference('searchMode', mode.value)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition sm:px-2.5 ${active ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow' : 'text-slate-400 hover:bg-white/10 hover:text-white'}`}
                aria-pressed={active}
                title={`${mode.label} mode`}
              >
                <Icon size={13} /> <span className="hidden sm:inline">{mode.label}</span>
              </button>
            )
          })}
        </div>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="mb-1 grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-cyan-200"
          aria-label="Attach files"
          title="Attach files"
        >
          <Paperclip size={19} />
        </button>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Ask anything..."
          aria-label="Ask Nexus AI anything"
          className="nice-scrollbar max-h-[180px] min-h-[48px] min-w-0 flex-1 resize-none bg-transparent px-2 py-3 text-[0.95rem] text-slate-100 outline-none placeholder:text-slate-500"
        />

        <button
          type="button"
          onClick={toggleVoice}
          className={`mb-1 grid h-10 w-10 shrink-0 place-items-center rounded-xl transition ${isListening ? 'bg-rose-500/20 text-rose-300 shadow-[0_0_24px_rgba(244,63,94,0.35)]' : 'text-slate-400 hover:bg-white/10 hover:text-violet-200'}`}
          aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
          aria-pressed={isListening}
          title={isListening ? 'Stop listening' : 'Voice input'}
        >
          <Mic size={19} className={isListening ? 'animate-pulse' : ''} />
        </button>

        {isGenerating ? (
          <motion.button
            type="button"
            onClick={stopGeneration}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.94 }}
            className="glow-button mb-1 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-rose-500 to-orange-500 text-white"
            aria-label="Stop generating"
            title="Stop generating"
          >
            <Square size={17} fill="currentColor" />
          </motion.button>
        ) : (
          <motion.button
            type="button"
            onClick={submit}
            disabled={!value.trim()}
            whileHover={{ scale: value.trim() ? 1.05 : 1 }}
            whileTap={{ scale: value.trim() ? 0.92 : 1 }}
            className="glow-button mb-1 grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
            aria-label="Send message"
            title="Send message"
          >
            <ArrowUp size={19} strokeWidth={2.5} />
          </motion.button>
        )}
      </div>

      <div className="flex items-center justify-between px-3 pb-1 pt-1 text-[11px] text-slate-500">
        <span>{preferences.sendOnEnter ? 'Enter to send · Shift + Enter for a new line' : 'Ctrl/⌘ + Enter to send'} · Ctrl/⌘ K to focus</span>
        <span className="hidden sm:block">Nexus can make mistakes — verify important information.</span>
      </div>
    </div>
  )
}
