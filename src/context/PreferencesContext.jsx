import { useCallback, useEffect, useMemo, useState } from 'react'
import { PreferencesContext } from './contexts'

const STORAGE_KEY = 'nexus-ai-preferences'

const defaults = {
  sendOnEnter: true,
  showTimestamps: true,
  compactMode: false,
  responseStyle: 'balanced',
  searchMode: 'normal',
}

function loadPreferences() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') }
  } catch {
    return defaults
  }
}

export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(loadPreferences)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
    document.documentElement.dataset.compact = String(preferences.compactMode)
  }, [preferences])

  const updatePreference = useCallback((key, value) => {
    setPreferences((current) => ({ ...current, [key]: value }))
  }, [])

  const value = useMemo(() => ({ preferences, updatePreference }), [preferences, updatePreference])

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}
