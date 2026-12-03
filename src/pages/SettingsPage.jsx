import { motion } from 'framer-motion'
import { Download, Keyboard, MessageSquareText, Moon, RotateCcw, Sun, Type } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { usePreferences, useTheme, useToast } from '../context/hooks'
import PageShell from '../components/PageShell'

function Toggle({ checked, onChange, title, description }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-2xl p-4 text-left transition hover:bg-white/[0.05]"
    >
      <span>
        <span className="block text-sm font-semibold text-white">{title}</span>
        <span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span>
      </span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-gradient-to-r from-violet-500 to-cyan-400' : 'bg-slate-700'}`}>
        <motion.span
          layout
          className="absolute top-1 h-5 w-5 rounded-full bg-white shadow"
          animate={{ left: checked ? 26 : 4 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        />
      </span>
    </button>
  )
}

export default function SettingsPage() {
  const { darkMode, setDarkMode } = useTheme()
  const { preferences, updatePreference } = usePreferences()
  const { showToast } = useToast()
  const [extra, setExtra] = useState({
    fontSize: 'medium',
    animations: 'full',
    reducedMotion: false,
    autoScroll: true,
    language: 'en',
    responseLength: 'balanced',
    tone: 'friendly',
    systemInstructions: '',
  })
  const saveTimer = useRef(null)
  const hydrated = useRef(false)

  useEffect(() => {
    let cancelled = false
    api.getSettings()
      .then((response) => {
        if (cancelled || !response?.data) return
        const data = response.data
        hydrated.current = true
        if (data.theme) setDarkMode(data.theme === 'light' ? false : true)
        if (data.sendOnEnter !== undefined) updatePreference('sendOnEnter', Boolean(data.sendOnEnter))
        if (data.showTimestamps !== undefined) updatePreference('showTimestamps', Boolean(data.showTimestamps))
        if (data.compactMode !== undefined) updatePreference('compactMode', Boolean(data.compactMode))
        if (data.responseStyle) updatePreference('responseStyle', data.responseStyle)
        setExtra((current) => ({
          ...current,
          fontSize: data.fontSize ?? current.fontSize,
          animations: data.animations ?? current.animations,
          reducedMotion: Boolean(data.reducedMotion ?? current.reducedMotion),
          autoScroll: Boolean(data.autoScroll ?? current.autoScroll),
          language: data.language ?? current.language,
          responseLength: data.responseLength ?? current.responseLength,
          tone: data.tone ?? current.tone,
          systemInstructions: data.systemInstructions ?? current.systemInstructions,
        }))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [setDarkMode, updatePreference])

  useEffect(() => {
    document.documentElement.style.fontSize = { small: '14px', medium: '16px', large: '18px' }[extra.fontSize] ?? '16px'
    document.documentElement.dataset.animations = extra.animations
    document.documentElement.dataset.reducedMotion = String(extra.reducedMotion)
  }, [extra.fontSize, extra.animations, extra.reducedMotion])

  useEffect(() => {
    if (!hydrated.current) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      api.updateSettings({ ...extra, ...preferences, theme: darkMode ? 'dark' : 'light' }).catch(() => {})
    }, 800)
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current) }
  }, [extra, preferences, darkMode])

  function exportData() {
    const payload = {
      conversations: JSON.parse(localStorage.getItem('nexus-ai-conversations') ?? '[]'),
      preferences,
      exportedAt: new Date().toISOString(),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'nexus-ai-export.json'
    link.click()
    URL.revokeObjectURL(url)
    showToast('Workspace data exported.', 'success')
  }

  function resetData() {
    if (!window.confirm('Reset all local Nexus AI data? This cannot be undone.')) return
    Object.keys(localStorage)
      .filter((key) => key.startsWith('nexus-ai-'))
      .forEach((key) => localStorage.removeItem(key))
    window.location.reload()
  }

  return (
    <PageShell
      eyebrow="Workspace controls"
      title="Settings"
      description="Tune the interface, composer behavior, and response style. Preferences are saved locally and applied instantly."
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-[1.75rem] p-5"
        >
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-amber-400/25 to-orange-500/15 text-amber-200"><Sun size={18} /></span>
            <div><h2 className="font-display text-lg font-semibold text-white">Appearance</h2><p className="text-xs text-slate-500">Theme and visual density</p></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setDarkMode(true)} className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium transition ${darkMode ? 'border-cyan-300/40 bg-cyan-400/10 text-cyan-100' : 'border-white/10 bg-white/[0.04] text-slate-400 hover:text-white'}`}>
              <Moon size={16} /> Dark
            </button>
            <button type="button" onClick={() => setDarkMode(false)} className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium transition ${!darkMode ? 'border-amber-300/40 bg-amber-300/10 text-amber-100' : 'border-white/10 bg-white/[0.04] text-slate-400 hover:text-white'}`}>
              <Sun size={16} /> Light
            </button>
          </div>
          <div className="mt-3">
            <Toggle checked={preferences.compactMode} onChange={(value) => updatePreference('compactMode', value)} title="Compact chat" description="Reduce spacing in conversation lists and message actions." />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { value: 'small', label: 'Small' },
              { value: 'medium', label: 'Medium' },
              { value: 'large', label: 'Large' },
            ].map((option) => (
              <button key={option.value} type="button" onClick={() => setExtra((current) => ({ ...current, fontSize: option.value }))} className={`rounded-2xl border px-3 py-2 text-xs font-semibold transition ${extra.fontSize === option.value ? 'border-cyan-300/50 bg-cyan-400/10 text-cyan-100' : 'border-white/10 bg-white/[0.04] text-slate-400 hover:text-white'}`}>{option.label}</button>
            ))}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Animations</span>
              <select value={extra.animations} onChange={(event) => setExtra((current) => ({ ...current, animations: event.target.value }))} className="w-full rounded-2xl border border-white/10 bg-black/15 px-3 py-2.5 text-sm text-white outline-none">
                <option value="full">Full</option>
                <option value="reduced">Reduced</option>
                <option value="off">Off</option>
              </select>
            </label>
            <div className="flex items-end">
              <Toggle checked={extra.reducedMotion} onChange={(value) => setExtra((current) => ({ ...current, reducedMotion: value }))} title="Reduced motion" description="Minimize animations and transitions." />
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className="glass rounded-[1.75rem] p-5"
        >
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500/25 to-cyan-400/15 text-violet-200"><Keyboard size={18} /></span>
            <div><h2 className="font-display text-lg font-semibold text-white">Composer</h2><p className="text-xs text-slate-500">Input and keyboard behavior</p></div>
          </div>
          <Toggle checked={preferences.sendOnEnter} onChange={(value) => updatePreference('sendOnEnter', value)} title="Send with Enter" description="When disabled, press Ctrl or Command + Enter to send." />
          <Toggle checked={preferences.showTimestamps} onChange={(value) => updatePreference('showTimestamps', value)} title="Show timestamps" description="Display message times beneath responses." />
          <Toggle checked={extra.autoScroll} onChange={(value) => setExtra((current) => ({ ...current, autoScroll: value }))} title="Auto-scroll" description="Keep the latest message in view while streaming." />
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="glass rounded-[1.75rem] p-5"
        >
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-400/25 to-blue-500/15 text-cyan-200"><Type size={18} /></span>
            <div><h2 className="font-display text-lg font-semibold text-white">Response style</h2><p className="text-xs text-slate-500">Applied to newly generated responses</p></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { value: 'balanced', label: 'Balanced', description: 'Clear and practical' },
              { value: 'friendly', label: 'Friendly', description: 'Warm and conversational' },
              { value: 'technical', label: 'Technical', description: 'Engineering-focused' },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => updatePreference('responseStyle', option.value)}
                className={`rounded-2xl border p-4 text-left transition ${preferences.responseStyle === option.value ? 'border-violet-300/50 bg-violet-500/15 shadow-[0_0_30px_rgba(139,92,246,0.18)]' : 'border-white/10 bg-white/[0.04] hover:border-white/20'}`}
              >
                <span className="block text-sm font-semibold text-white">{option.label}</span>
                <span className="mt-1 block text-xs text-slate-500">{option.description}</span>
              </button>
            ))}
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass rounded-[1.75rem] p-5"
        >
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-400/25 to-violet-500/15 text-cyan-200"><MessageSquareText size={18} /></span>
            <div><h2 className="font-display text-lg font-semibold text-white">AI preferences</h2><p className="text-xs text-slate-500">Language, tone, length, and custom instructions</p></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Language</span>
              <select value={extra.language} onChange={(event) => setExtra((current) => ({ ...current, language: event.target.value }))} className="w-full rounded-2xl border border-white/10 bg-black/15 px-3 py-2.5 text-sm text-white outline-none">
                <option value="en">English</option>
                <option value="es">Spanish</option>
                <option value="fr">French</option>
                <option value="de">German</option>
                <option value="hi">Hindi</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Length</span>
              <select value={extra.responseLength} onChange={(event) => setExtra((current) => ({ ...current, responseLength: event.target.value }))} className="w-full rounded-2xl border border-white/10 bg-black/15 px-3 py-2.5 text-sm text-white outline-none">
                <option value="concise">Concise</option>
                <option value="balanced">Balanced</option>
                <option value="detailed">Detailed</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Tone</span>
              <select value={extra.tone} onChange={(event) => setExtra((current) => ({ ...current, tone: event.target.value }))} className="w-full rounded-2xl border border-white/10 bg-black/15 px-3 py-2.5 text-sm text-white outline-none">
                <option value="friendly">Friendly</option>
                <option value="professional">Professional</option>
                <option value="technical">Technical</option>
                <option value="creative">Creative</option>
              </select>
            </label>
          </div>
          <label className="mt-4 block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Custom system instructions</span>
            <textarea value={extra.systemInstructions} onChange={(event) => setExtra((current) => ({ ...current, systemInstructions: event.target.value }))} rows={3} placeholder="Optional instructions applied to future responses…" className="w-full resize-none rounded-2xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/50" />
          </label>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="glass rounded-[1.75rem] p-5"
        >
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-400/25 to-cyan-500/15 text-emerald-200"><MessageSquareText size={18} /></span>
            <div><h2 className="font-display text-lg font-semibold text-white">Data</h2><p className="text-xs text-slate-500">Local workspace controls</p></div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={exportData} className="glow-button flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-3 text-sm font-semibold text-white">
              <Download size={16} /> Export data
            </button>
            <button type="button" onClick={resetData} className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-rose-300/20 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/20">
              <RotateCcw size={16} /> Reset workspace
            </button>
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-500">Chat messages are sent to the configured FastAPI backend and OpenAI when you generate a response. Conversation titles, favorites, and preferences remain stored locally in your browser.</p>
        </motion.section>
      </div>
    </PageShell>
  )
}
