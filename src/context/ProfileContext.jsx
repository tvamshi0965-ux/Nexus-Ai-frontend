import { useEffect, useMemo, useState } from 'react'
import { getInitials } from '../lib/utils'
import { ProfileContext } from './contexts'

const STORAGE_KEY = 'nexus-ai-profile'

const defaults = {
  name: 'Nexus User',
  email: 'user@nexus.ai',
  role: 'Product Designer',
  plan: 'Pro workspace',
}

function loadProfile() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') }
  } catch {
    return defaults
  }
}

export function ProfileProvider({ children }) {
  const [profile, setProfile] = useState(loadProfile)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
  }, [profile])

  const value = useMemo(() => ({
    profile,
    initials: getInitials(profile.name),
    updateProfile: (updates) => setProfile((current) => ({ ...current, ...updates })),
    resetProfile: () => setProfile(defaults),
  }), [profile])

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}
