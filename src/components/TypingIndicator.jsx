export default function TypingIndicator({ label = 'Nexus is thinking' }) {
  return (
    <div className="flex items-center gap-3" role="status" aria-label={label}>
      <div className="flex gap-1.5 rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur-xl">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
      <span className="text-xs text-slate-400">{label}</span>
    </div>
  )
}
