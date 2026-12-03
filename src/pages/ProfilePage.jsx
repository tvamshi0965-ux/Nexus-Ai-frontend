import { motion } from 'framer-motion'
import { BadgeCheck, Camera, KeyRound, Mail, RotateCcw, Save, ShieldCheck, Trash2, UserRound } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageShell from '../components/PageShell'
import { useAuth, useChat, useProfile, useToast } from '../context/hooks'
import { api, clearSession, storeSession } from '../lib/api'
import { getInitials } from '../lib/utils'

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000').replace(/\/$/, '')

export default function ProfilePage() {
  const { user, updateUser, refreshUser } = useAuth()
  const { profile, updateProfile, resetProfile } = useProfile()
  const { conversations } = useChat()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const avatarInputRef = useRef(null)
  const [form, setForm] = useState({
    name: user?.full_name || '',
    email: user?.email || '',
    role: profile.role,
    plan: profile.plan,
  })
  const [saving, setSaving] = useState(false)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' })
  const [changingPassword, setChangingPassword] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)

  const displayName = form.name || user?.full_name || 'Your name'
  const messageCount = conversations.reduce((sum, conversation) => sum + Math.max(conversation.remoteMessageCount ?? 0, conversation.messages.length), 0)

  async function saveProfile() {
    setSaving(true)
    try {
      const cleanName = form.name.trim()
      if (cleanName && cleanName !== user?.full_name) {
        await updateUser({ full_name: cleanName })
      }
      updateProfile({
        role: form.role.trim() || profile.role,
        plan: form.plan.trim() || profile.plan,
      })
      showToast('Profile updated.', 'success')
    } catch (error) {
      showToast(error.message || 'Could not update profile.', 'error')
    } finally {
      setSaving(false)
    }
  }

  function reset() {
    resetProfile()
    setForm({
      name: user?.full_name || '',
      email: user?.email || '',
      role: 'Product Designer',
      plan: 'Pro workspace',
    })
    showToast('Local workspace preferences reset.', 'info')
  }

  async function uploadAvatar(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setAvatarUploading(true)
    try {
      await api.uploadAvatar(file)
      await refreshUser()
      showToast('Profile photo updated.', 'success')
    } catch (error) {
      showToast(error.message || 'Could not upload avatar.', 'error')
    } finally {
      setAvatarUploading(false)
    }
  }

  async function changePassword(event) {
    event.preventDefault()
    if (passwordForm.next !== passwordForm.confirm) {
      showToast('New passwords do not match.', 'error')
      return
    }
    setChangingPassword(true)
    try {
      const data = await api.changePassword({ current_password: passwordForm.current, new_password: passwordForm.next })
      storeSession(data)
      await refreshUser()
      setPasswordForm({ current: '', next: '', confirm: '' })
      showToast('Password changed. Other sessions were signed out.', 'success')
    } catch (error) {
      showToast(error.message || 'Could not change password.', 'error')
    } finally {
      setChangingPassword(false)
    }
  }

  async function deleteAccount() {
    if (!window.confirm('Permanently delete your account, conversations, documents, and settings? This cannot be undone.')) return
    if (!deletePassword) {
      showToast('Enter your password to delete the account.', 'error')
      return
    }
    setDeleting(true)
    try {
      await api.deleteMe({ password: deletePassword })
      clearSession()
      navigate('/login', { replace: true })
      showToast('Account deleted.', 'info')
    } catch (error) {
      showToast(error.message || 'Could not delete account.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <PageShell
      eyebrow="Identity"
      title="User profile"
      description="Manage your avatar, account security, and workspace identity."
    >
      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <motion.aside
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass flex flex-col items-center rounded-[2rem] p-7 text-center"
        >
          <div className="relative">
            <div className="pulse-ring absolute inset-0 rounded-full" />
            {user?.profile_image ? (
              <img src={`${API_BASE_URL}${user.profile_image}`} alt="" className="h-28 w-28 rounded-full border border-white/15 object-cover shadow-[0_0_60px_rgba(124,58,237,0.35)]" />
            ) : (
              <span className="grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-violet-600 via-indigo-600 to-cyan-400 font-display text-3xl font-bold text-white shadow-[0_0_60px_rgba(124,58,237,0.45)]">
                {getInitials(displayName)}
              </span>
            )}
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={avatarUploading}
              className="absolute bottom-0 right-0 grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-slate-900/80 text-white transition hover:bg-slate-800 disabled:opacity-60"
              aria-label="Upload avatar"
            >
              <Camera size={15} />
            </button>
            <input ref={avatarInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={uploadAvatar} />
          </div>
          <h2 className="mt-6 font-display text-2xl font-bold text-white">{displayName}</h2>
          <p className="mt-1 text-sm text-slate-400">{form.role || 'Workspace member'}</p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1.5 text-xs font-medium text-cyan-100">
            <BadgeCheck size={14} /> {form.plan || 'Free plan'}
          </div>
          <div className="mt-8 grid w-full grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3"><p className="font-display text-xl font-bold text-white">{conversations.length}</p><p className="mt-1 text-[11px] text-slate-500">Chats</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3"><p className="font-display text-xl font-bold text-white">{messageCount}</p><p className="mt-1 text-[11px] text-slate-500">Messages</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3"><p className="font-display text-xl font-bold text-white">{conversations.filter((item) => item.favorite).length}</p><p className="mt-1 text-[11px] text-slate-500">Favorites</p></div>
          </div>
        </motion.aside>

        <div className="space-y-5">
          <motion.section
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.08 }}
            className="glass rounded-[2rem] p-6 md:p-8"
          >
            <div className="mb-7 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-cyan-400/15 text-violet-100"><UserRound size={20} /></span>
              <div>
                <h2 className="font-display text-xl font-bold text-white">Profile details</h2>
                <p className="text-sm text-slate-500">Account identity is synced with the secure backend.</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Full name</span>
                <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10" />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Email</span>
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input type="email" value={form.email} readOnly className="w-full rounded-2xl border border-white/10 bg-black/20 py-3 pl-11 pr-4 text-sm text-slate-400 outline-none" />
                </div>
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Role</span>
                <input value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10" />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Plan</span>
                <input value={form.plan} onChange={(event) => setForm({ ...form, plan: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10" />
              </label>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={saveProfile} disabled={saving} className="glow-button flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-3.5 text-sm font-semibold text-white disabled:opacity-60">
                <Save size={16} /> {saving ? 'Saving…' : 'Save profile'}
              </button>
              <button type="button" onClick={reset} className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-5 py-3.5 text-sm font-semibold text-slate-300 transition hover:bg-white/10">
                <RotateCcw size={16} /> Reset
              </button>
            </div>
          </motion.section>

          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="glass rounded-[2rem] p-6 md:p-8">
            <div className="mb-6 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-cyan-400/25 to-blue-500/15 text-cyan-100"><KeyRound size={20} /></span>
              <div>
                <h2 className="font-display text-xl font-bold text-white">Change password</h2>
                <p className="text-sm text-slate-500">Changing your password signs out other sessions.</p>
              </div>
            </div>
            <form onSubmit={changePassword} className="grid gap-4 sm:grid-cols-3">
              <input type="password" required placeholder="Current password" value={passwordForm.current} onChange={(event) => setPasswordForm({ ...passwordForm, current: event.target.value })} className="rounded-2xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/50" />
              <input type="password" required minLength={8} placeholder="New password" value={passwordForm.next} onChange={(event) => setPasswordForm({ ...passwordForm, next: event.target.value })} className="rounded-2xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/50" />
              <input type="password" required minLength={8} placeholder="Confirm new password" value={passwordForm.confirm} onChange={(event) => setPasswordForm({ ...passwordForm, confirm: event.target.value })} className="rounded-2xl border border-white/10 bg-black/15 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/50" />
              <button type="submit" disabled={changingPassword} className="glow-button rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-3 sm:w-fit">
                {changingPassword ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </motion.section>

          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="glass rounded-[2rem] border-rose-300/15 p-6 md:p-8">
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-500/15 text-rose-200"><Trash2 size={20} /></span>
              <div>
                <h2 className="font-display text-xl font-bold text-white">Delete account</h2>
                <p className="text-sm text-slate-500">Permanently remove your account, conversations, documents, and settings.</p>
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input type="password" placeholder="Enter password to confirm" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} className="flex-1 rounded-2xl border border-rose-300/20 bg-black/15 px-4 py-3 text-sm text-white outline-none transition focus:border-rose-300/50" />
              <button type="button" onClick={deleteAccount} disabled={deleting || !deletePassword} className="rounded-2xl bg-rose-500/15 px-5 py-3 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50">
                {deleting ? 'Deleting…' : 'Delete account'}
              </button>
            </div>
          </motion.section>

          <div className="rounded-2xl border border-emerald-300/15 bg-emerald-400/10 p-4 text-sm leading-6 text-emerald-100/80">
            <ShieldCheck className="mb-2 text-emerald-300" size={18} />
            Passwords are hashed with bcrypt, sessions use JWT access and refresh tokens, and conversation/document ownership is enforced by the API.
          </div>
        </div>
      </div>
    </PageShell>
  )
}
