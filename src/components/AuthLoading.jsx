import { motion } from 'framer-motion'

export default function AuthLoading() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden">
      <motion.img
        src="/logo.png"
        alt="Nexus AI"
        className="h-20 w-20 rounded-[1.5rem] object-cover shadow-[0_0_60px_rgba(34,211,238,0.3)]"
        animate={{ scale: [1, 1.06, 1], opacity: [0.75, 1, 0.75] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
      />
      <p className="absolute mt-28 text-sm text-slate-400">Restoring your session…</p>
    </div>
  )
}
