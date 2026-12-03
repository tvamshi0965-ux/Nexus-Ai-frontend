import { motion } from 'framer-motion'
import { Cookie, Database, Eye, LockKeyhole, UserCheck } from 'lucide-react'
import PageShell from '../components/PageShell'

const sections = [
  { icon: Database, title: 'Local and backend storage', body: 'Preferences, favorites, and conversation shells are stored in your browser. Chat messages are also stored by the FastAPI backend so conversations can continue with context.' },
  { icon: Eye, title: 'What we can see', body: 'The backend receives chat prompts and conversation IDs to generate responses through the configured AI provider. Do not submit sensitive personal or confidential information.' },
  { icon: Cookie, title: 'Cookies and storage', body: 'Nexus uses browser storage for theme, history, and settings. No advertising or cross-site tracking cookies are used.' },
  { icon: LockKeyhole, title: 'Security practices', body: 'The interface avoids exposing secrets, uses local-only persistence, and provides controls to export or reset local data.' },
  { icon: UserCheck, title: 'Your controls', body: 'You can delete individual conversations, clear chats, reset your workspace, or export your data at any time from Settings.' },
]

export default function PrivacyPage() {
  return (
    <PageShell
      eyebrow="Legal"
      title="Privacy Policy"
      description="This policy explains how Nexus AI handles prompts, conversation history, and locally stored preferences. It is intended for transparency and should be reviewed before production deployment."
    >
      <div className="grid gap-4 md:grid-cols-2">
        {sections.map(({ icon: Icon, title, body }, index) => (
          <motion.article
            key={title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="glass rounded-[1.5rem] p-6"
          >
            <span className="mb-4 grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400/20 to-violet-500/15 text-cyan-200">
              <Icon size={19} />
            </span>
            <h2 className="font-display text-lg font-semibold text-white">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">{body}</p>
          </motion.article>
        ))}
      </div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-sm leading-6 text-slate-400"
      >
        Last updated: December 2, 2026. For production use, replace this demonstration policy with counsel-approved terms that match your authentication, hosting, analytics, and model-provider practices.
      </motion.p>
    </PageShell>
  )
}
