import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AuthLoading from './components/AuthLoading'
import Layout from './components/Layout'
import { AuthProvider } from './context/AuthContext'
import { ChatProvider } from './context/ChatContext'
import { PreferencesProvider } from './context/PreferencesContext'
import { ProfileProvider } from './context/ProfileContext'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'
import { useAuth } from './context/hooks'
import AboutPage from './pages/AboutPage'
import ChatHistoryPage from './pages/ChatHistoryPage'
import ChatPage from './pages/ChatPage'
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
import DocumentsPage from './pages/DocumentsPage'
import ExplorePage from './pages/ExplorePage'
import LoginPage from './pages/LoginPage'
import NotificationsPage from './pages/NotificationsPage'
import PrivacyPage from './pages/PrivacyPage'
import ProfilePage from './pages/ProfilePage'
import SettingsPage from './pages/SettingsPage'
import SignupPage from './pages/SignupPage'
import TermsPage from './pages/TermsPage'

function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <AuthLoading />
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  return children
}

export default function App() {
  return (
    <ThemeProvider>
      <PreferencesProvider>
        <ProfileProvider>
          <ToastProvider>
            <AuthProvider>
              <BrowserRouter>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route
                    element={(
                      <RequireAuth>
                        <ChatProvider>
                          <Layout />
                        </ChatProvider>
                      </RequireAuth>
                    )}
                  >
                    <Route path="/" element={<ChatPage />} />
                    <Route path="/dashboard" element={<Suspense fallback={<div className="p-10 text-sm text-slate-400">Loading dashboard…</div>}><DashboardPage /></Suspense>} />
                    <Route path="/chat" element={<ChatPage />} />
                    <Route path="/history" element={<ChatHistoryPage />} />
                    <Route path="/documents" element={<DocumentsPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                    <Route path="/explore" element={<ExplorePage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/privacy" element={<PrivacyPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
            </AuthProvider>
          </ToastProvider>
        </ProfileProvider>
      </PreferencesProvider>
    </ThemeProvider>
  )
}
