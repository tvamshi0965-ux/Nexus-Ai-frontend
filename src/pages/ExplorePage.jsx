import { motion } from 'framer-motion'
import {
  Bot,
  BrainCircuit,
  Code2,
  Compass,
  Database,
  FileText,
  Mic,
  Palette,
  PenLine,
  Search,
  WandSparkles,
  Zap,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import PageShell from '../components/PageShell'
import { useChat, useToast } from '../context/hooks'

const features = [
  {
    icon: Code2,
    title: 'Code generation',
    description: 'Turn natural language into React, JavaScript, Python, SQL, and structured implementation plans.',
    prompt: 'Create a React component for a responsive pricing card',
    accent: 'from-violet-500/30 to-indigo-500/10 text-violet-200',
  },
  {
    icon: Search,
    title: 'Research synthesis',
    description: 'Summarize complex topics into clear sections, comparisons, and practical takeaways.',
    prompt: 'Explain the tradeoffs between REST and GraphQL',
    accent: 'from-cyan-400/30 to-blue-500/10 text-cyan-200',
  },
  {
    icon: PenLine,
    title: 'Writing studio',
    description: 'Draft emails, product copy, documentation, and polished narratives with adjustable tone.',
    prompt: 'Write a concise product launch announcement',
    accent: 'from-fuchsia-500/25 to-violet-500/10 text-fuchsia-200',
  },
  {
    icon: Palette,
    title: 'Design systems',
    description: 'Explore glassmorphism, color tokens, typography, spacing, and motion guidelines.',
    prompt: 'Design a futuristic dashboard interface',
    accent: 'from-emerald-400/25 to-cyan-500/10 text-emerald-200',
  },
  {
    icon: BrainCircuit,
    title: 'Strategic planning',
    description: 'Break ambiguous goals into milestones, risks, decisions, and next actions.',
    prompt: 'Plan a product launch strategy',
    accent: 'from-amber-400/25 to-orange-500/10 text-amber-200',
  },
  {
    icon: Database,
    title: 'Data reasoning',
    description: 'Interpret metrics, identify patterns, and translate findings into recommendations.',
    prompt: 'Help me analyze customer retention metrics',
    accent: 'from-blue-500/25 to-cyan-400/10 text-blue-200',
  },
  {
    icon: Mic,
    title: 'Voice-ready input',
    description: 'Use browser speech recognition to dictate prompts directly into the composer.',
    prompt: 'Brainstorm five names for an AI productivity app',
    accent: 'from-rose-400/25 to-fuchsia-500/10 text-rose-200',
  },
  {
    icon: FileText,
    title: 'Document workflows',
    description: 'Structure notes into outlines, FAQs, meeting briefs, and reusable templates.',
    prompt: 'Turn these notes into a professional project brief',
    accent: 'from-indigo-400/25 to-violet-500/10 text-indigo-200',
  },
]

export default function ExplorePage() {
  const { sendMessage } = useChat()
  const { showToast } = useToast()
  const navigate = useNavigate()

  function tryFeature(feature) {
    const sent = sendMessage(feature.prompt)
    if (sent) {
      showToast('Feature prompt sent to Nexus.', 'info')
      navigate('/')
    } else {
      showToast('Wait for the current response to finish first.', 'info')
    }
  }

  return (
    <PageShell
      eyebrow="Capability map"
      title="Explore what Nexus can do"
      description="A curated set of workflows for building, thinking, writing, and shipping faster. Select a card to launch a live prompt in the chat workspace."
    >
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        {[
          { icon: Zap, label: 'Instant ideation', value: '8 workflows' },
          { icon: Bot, label: 'Conversational AI', value: 'Markdown + code' },
          { icon: WandSparkles, label: 'Prompt-to-action', value: 'One click' },
        ].map(({ icon: Icon, label, value }, index) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06 }}
            className="glass flex items-center gap-4 rounded-3xl p-5"
          >
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-cyan-400/20 text-cyan-200">
              <Icon size={20} />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">{label}</p>
              <p className="text-xs text-slate-500">{value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {features.map((feature, index) => {
          const Icon = feature.icon
          return (
            <motion.button
              key={feature.title}
              type="button"
              onClick={() => tryFeature(feature)}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 + index * 0.05, duration: 0.35 }}
              whileHover={{ y: -5, scale: 1.015 }}
              whileTap={{ scale: 0.98 }}
              className="glass group flex min-h-56 flex-col rounded-[1.75rem] p-5 text-left transition hover:border-cyan-300/25"
            >
              <span className={`mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${feature.accent}`}>
                <Icon size={21} />
              </span>
              <h2 className="font-display text-lg font-semibold text-white">{feature.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-6 text-slate-400">{feature.description}</p>
              <span className="mt-5 flex items-center gap-2 text-xs font-semibold text-cyan-200 opacity-0 transition group-hover:opacity-100">
                <Compass size={14} /> Try this workflow
              </span>
            </motion.button>
          )
        })}
      </div>
    </PageShell>
  )
}
