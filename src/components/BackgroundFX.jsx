import { useMemo } from 'react'

const PARTICLE_COUNT = 28

export default function BackgroundFX() {
  const particles = useMemo(() => Array.from({ length: PARTICLE_COUNT }, (_, index) => ({
    id: index,
    left: `${(index * 37 + 11) % 100}%`,
    size: 2 + ((index * 7) % 5),
    duration: 14 + ((index * 5) % 18),
    delay: -((index * 3.7) % 20),
    x: `${((index * 29) % 120) - 60}px`,
  })), [])

  return (
    <div className="background-scene" aria-hidden="true">
      <div className="aurora aurora-one" />
      <div className="aurora aurora-two" />
      <div className="aurora aurora-three" />
      <div className="grid-overlay" />
      {particles.map((particle) => (
        <span
          key={particle.id}
          className="particle"
          style={{
            left: particle.left,
            width: particle.size,
            height: particle.size,
            animationDuration: `${particle.duration}s`,
            animationDelay: `${particle.delay}s`,
            '--x': particle.x,
          }}
        />
      ))}
    </div>
  )
}
