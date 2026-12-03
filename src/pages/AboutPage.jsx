import { motion } from 'framer-motion'
import { HeartHandshake, Rocket, ShieldCheck, Sparkles } from 'lucide-react'
import PageShell from '../components/PageShell'

const values = [
  { icon: Sparkles, title: 'Human-centered AI', description: 'Technology should clarify thinking, not replace judgment. Nexus is designed to augment focus and accelerate decisions.' },
  { icon: ShieldCheck, title: 'Privacy by default', description: 'The current experience keeps conversations and preferences in your browser, with transparent controls over local data.' },
  { icon: HeartHandshake, title: 'Craft over noise', description: 'Every interaction is shaped with intentional motion, readable typography, and interfaces that feel calm under pressure.' },
  { icon: Rocket, title: 'Built for momentum', description: 'From first prompt to polished output, the workspace removes friction so ideas can move quickly from thought to action.' },
]

export default function AboutPage() {
  return (
    <PageShell
      eyebrow="Our story"
      title="About Nexus AI"
      description="Nexus is a concept workspace for conversational intelligence: a place where ambitious ideas become structured plans, polished writing, and working software patterns."
    >
      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-[2rem] p-7 md:p-9"
        >
          <p className="text-lg leading-8 text-slate-200">
            We believe the best AI products feel less like tools and more like a quiet, capable collaborator. Nexus combines a cinematic glass interface with practical workflows for coding, research, writing, and strategy.
          </p>
          <p className="mt-5 text-sm leading-7 text-slate-400">
            This frontend demonstration showcases how a modern assistant can make complex work feel effortless: streaming responses, syntax-aware code rendering, persistent local history, thoughtful settings, and interactions that reward attention to detail.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[['100%', 'Local-first demo'], ['8', 'Explore workflows'], ['24/7', 'Always available']].map(([value, label]) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-center">
                <p className="font-display text-2xl font-bold text-gradient">{value}</p>
                <p className="mt-1 text-[11px] text-slate-500">{label}</p>
              </div>
            ))}
          </div>
        </motion.section>

        <div className="grid gap-4">
          {values.map(({ icon: Icon, title, description }, index) => (
            <motion.article
              key={title}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.08 + index * 0.06 }}
              className="glass flex gap-4 rounded-[1.5rem] p-5"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-cyan-400/15 text-cyan-200">
                <Icon size={19} />
              </span>
              <div>
                <h2 className="font-display font-semibold text-white">{title}</h2>
                <p className="mt-1 text-sm leading-6 text-slate-400">{description}</p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </PageShell>
  )
}
