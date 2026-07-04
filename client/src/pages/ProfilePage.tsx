import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import { User, Lock, Save, Eye, EyeOff, CheckCircle } from 'lucide-react'
import { useAuthStore } from '../store/auth'
import api from '../utils/api'
import toast from 'react-hot-toast'

export default function ProfilePage() {
  const { user, updateUser, toggleDarkMode, darkMode } = useAuthStore()
  const [tab, setTab] = useState<'profile' | 'password'>('profile')
  const [saving, setSaving] = useState(false)
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)

  const profileForm = useForm({
    defaultValues: { full_name: user?.full_name ?? '' }
  })
  const passForm = useForm<{ current_password: string; new_password: string; confirm: string }>()

  const onSaveProfile = async (data: { full_name: string }) => {
    setSaving(true)
    try {
      const res = await api.put('/profile', data)
      updateUser(res.data)
      toast.success('Profile updated!')
    } catch {
      toast.error('Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const onChangePassword = async (data: { current_password: string; new_password: string; confirm: string }) => {
    if (data.new_password !== data.confirm) {
      toast.error('Passwords do not match')
      return
    }
    setSaving(true)
    try {
      await api.post('/profile/change-password', {
        current_password: data.current_password,
        new_password: data.new_password,
      })
      toast.success('Password changed!')
      passForm.reset()
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to change password')
    } finally {
      setSaving(false)
    }
  }

  const initials = user?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? '??'

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Profile Settings</h1>

      {/* Avatar */}
      <div className="card mb-6 flex items-center gap-5">
        <div className="w-20 h-20 bg-gradient-to-br from-primary-400 to-primary-700 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-lg">
          {initials}
        </div>
        <div>
          <div className="font-bold text-lg text-gray-900 dark:text-white">{user?.full_name}</div>
          <div className="text-gray-500 text-sm">{user?.email}</div>
          <div className="flex items-center gap-2 mt-1">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium
              ${user?.role === 'admin' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
              {user?.role?.charAt(0).toUpperCase() + (user?.role?.slice(1) ?? '')}
            </span>
            {user?.is_active && (
              <span className="flex items-center gap-1 text-xs text-green-600">
                <CheckCircle size={12} /> Active
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl mb-6">
        {[
          { id: 'profile', label: 'Profile', icon: User },
          { id: 'password', label: 'Security', icon: Lock },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id as any)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium flex-1 justify-center transition-all
              ${tab === id
                ? 'bg-white dark:bg-gray-700 text-primary-700 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <motion.div key="profile" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="card">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Personal Information</h2>
            <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4">
              <div>
                <label className="label">Full Name</label>
                <input type="text" className="input" {...profileForm.register('full_name', { required: true })} />
              </div>
              <div>
                <label className="label">Email Address</label>
                <input type="email" className="input bg-gray-50 dark:bg-gray-700/50" value={user?.email ?? ''} disabled />
                <p className="text-xs text-gray-400 mt-1">Email cannot be changed.</p>
              </div>
              <div>
                <label className="label">Account Role</label>
                <input type="text" className="input bg-gray-50 dark:bg-gray-700/50 capitalize" value={user?.role ?? ''} disabled />
              </div>
              <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
                {saving ? <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Saving…</> : <><Save size={16} /> Save Changes</>}
              </button>
            </form>
          </div>

          {/* Preferences */}
          <div className="card mt-4">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Preferences</h2>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-gray-900 dark:text-white text-sm">Dark Mode</div>
                <div className="text-xs text-gray-500">Switch between light and dark interface</div>
              </div>
              <button
                onClick={toggleDarkMode}
                className={`w-12 h-6 rounded-full transition-colors ${darkMode ? 'bg-primary-600' : 'bg-gray-200'} relative`}
              >
                <span className={`w-5 h-5 bg-white rounded-full shadow absolute top-0.5 transition-all ${darkMode ? 'left-6' : 'left-0.5'}`} />
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {tab === 'password' && (
        <motion.div key="password" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="card">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Change Password</h2>
            <form onSubmit={passForm.handleSubmit(onChangePassword)} className="space-y-4">
              <div>
                <label className="label">Current Password</label>
                <div className="relative">
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    className="input pr-10"
                    placeholder="••••••••"
                    {...passForm.register('current_password', { required: true })}
                  />
                  <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="label">New Password</label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    className="input pr-10"
                    placeholder="Min 8 characters"
                    {...passForm.register('new_password', { required: true, minLength: 8 })}
                  />
                  <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="label">Confirm New Password</label>
                <input
                  type="password"
                  className="input"
                  placeholder="••••••••"
                  {...passForm.register('confirm', { required: true })}
                />
              </div>
              <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
                {saving ? <><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Saving…</> : <><Lock size={16} /> Change Password</>}
              </button>
            </form>
          </div>
        </motion.div>
      )}
    </div>
  )
}
