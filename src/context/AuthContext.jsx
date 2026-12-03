import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, clearSession, getAccessToken, getStoredUser, storeSession } from '../lib/api'
import { AuthContext } from './contexts'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function restoreSession() {
      if (!getAccessToken()) {
        if (!cancelled) setLoading(false)
        return
      }

      const storedUser = getStoredUser()
      if (storedUser) setUser(storedUser)

      try {
        const currentUser = await api.me()
        if (!cancelled) setUser(currentUser)
      } catch {
        if (!cancelled) setUser(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    restoreSession()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    function handleLogout() {
      setUser(null)
    }
    window.addEventListener('nexus-auth-logout', handleLogout)
    return () => window.removeEventListener('nexus-auth-logout', handleLogout)
  }, [])

  const login = useCallback(async ({ email, password }) => {
    const data = await api.login({ email: email.trim().toLowerCase(), password })
    storeSession(data)
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async ({ full_name, email, password }) => {
    const data = await api.register({ full_name: full_name.trim(), email: email.trim().toLowerCase(), password })
    storeSession(data)
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.logout()
    } catch {
      // Local session is cleared even if the backend logout request fails.
    }
    clearSession()
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const currentUser = await api.me()
    setUser(currentUser)
    return currentUser
  }, [])

  const updateUser = useCallback(async (payload) => {
    const updatedUser = await api.updateMe(payload)
    setUser(updatedUser)
    storeSession({ user: updatedUser })
    return updatedUser
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    refreshUser,
    updateUser,
  }), [user, loading, login, register, logout, refreshUser, updateUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
