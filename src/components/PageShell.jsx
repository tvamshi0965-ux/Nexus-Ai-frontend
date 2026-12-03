import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'

export default function PageShell({ eyebrow, title, description, children }) {
  return (
    <div className="nice-scrollbar flex-1 overflow-y-auto px-4 py-7 md:px-8 md:py-10">
      <div className="mx-auto max-w-6xl">
        <motion.header
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8"
        >
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-700 dark:text-violet-200">
            <Sparkles size={13} /> {eyebrow}
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white md:text-5xl">{title}</h1>
          {description && <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400 md:text-base">{description}</p>}
        </motion.header>
        {children}
      </div>
    </div>
  )
}
