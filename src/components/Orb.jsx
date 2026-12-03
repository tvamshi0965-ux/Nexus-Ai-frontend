import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'

export default function Orb({ size = 64, className = '', showIcon = true }) {
  return (
    <motion.div
      className={`orb shrink-0 ${className}`}
      style={{ width: size, height: size }}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 18 }}
      aria-hidden="true"
    >
      {showIcon && (
        <Sparkles
          size={Math.max(16, size * 0.32)}
          className="relative z-10 text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.8)]"
        />
      )}
    </motion.div>
  )
}
