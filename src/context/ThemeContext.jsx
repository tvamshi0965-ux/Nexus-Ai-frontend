import { useEffect, useMemo, useState } from 'react'
import { ThemeContext } from './contexts'

export function ThemeProvider({ children }) {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('nexus-ai-theme')
    if (saved) return saved === 'dark'
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    localStorage.setItem('nexus-ai-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  const value = useMemo(() => ({
    darkMode,
    toggleTheme: () => setDarkMode((current) => !current),
    setDarkMode,
  }), [darkMode])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
