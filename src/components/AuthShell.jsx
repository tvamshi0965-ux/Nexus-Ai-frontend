import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import BackgroundFX from './BackgroundFX'

export default function AuthShell({ title, description, children, footer }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <BackgroundFX />
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="glass relative z-10 w-full max-w-md rounded-[2rem] p-7 md:p-9"
      >
        <Link to="/" className="mb-7 flex items-center gap-3">
          <img src="/logo.png" alt="Nexus AI logo" className="h-12 w-12 rounded-2xl object-cover ring-1 ring-cyan-300/30" />
          <span>
            <span className="block font-display text-lg font-bold text-white">Nexus AI</span>
            <span className="block text-[11px] uppercase tracking-[0.2em] text-cyan-300/80">Secure workspace</span>
          </span>
        </Link>
        <h1 className="font-display text-2xl font-bold text-white md:text-3xl">{title}</h1>
        {description && <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>}
        <div className="mt-6">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-slate-400">{footer}</div>}
      </motion.div>
    </div>
  )
}
