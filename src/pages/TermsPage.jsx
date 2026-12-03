import { motion } from 'framer-motion'
import { AlertTriangle, FileCheck2, Scale, ShieldAlert } from 'lucide-react'
import PageShell from '../components/PageShell'

const terms = [
  { icon: FileCheck2, title: 'Acceptance', body: 'By using Nexus AI, you agree to use the workspace responsibly and in accordance with applicable laws and platform policies.' },
  { icon: Scale, title: 'Acceptable use', body: 'Do not use the assistant to generate unlawful, harmful, deceptive, or infringing content. You are responsible for reviewing generated output before relying on it.' },
  { icon: ShieldAlert, title: 'No warranty', body: 'The demo is provided as-is for evaluation and design purposes. AI responses may be incomplete or inaccurate and should be independently verified.' },
  { icon: AlertTriangle, title: 'Limitation of liability', body: 'To the maximum extent permitted by law, the workspace is not liable for indirect, incidental, or consequential damages arising from use of the demo.' },
]

export default function TermsPage() {
  return (
    <PageShell
      eyebrow="Legal"
      title="Terms & Conditions"
      description="These terms govern use of the Nexus AI frontend demonstration and outline acceptable use, intellectual property expectations, and liability limits."
    >
      <div className="grid gap-4 md:grid-cols-2">
        {terms.map(({ icon: Icon, title, body }, index) => (
          <motion.article
            key={title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06 }}
            className="glass rounded-[1.5rem] p-6"
          >
            <span className="mb-4 grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-rose-500/10 text-violet-100">
              <Icon size={19} />
            </span>
            <h2 className="font-display text-lg font-semibold text-white">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">{body}</p>
          </motion.article>
        ))}
      </div>
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.24 }}
        className="glass mt-5 rounded-[1.5rem] p-6"
      >
        <h2 className="font-display text-lg font-semibold text-white">Intellectual property</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          The Nexus AI name, visual design, and original interface code are part of this demonstration project. Generated content may be used subject to the policies of the underlying AI provider once connected to a production model.
        </p>
      </motion.section>
    </PageShell>
  )
}
