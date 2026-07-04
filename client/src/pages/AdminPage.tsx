import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Users, ScanLine, Activity, Shield, Trash2, UserCheck } from 'lucide-react'
import api from '../utils/api'
import { User } from '../types'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { useAuthStore } from '../store/auth'
import { Navigate } from 'react-router-dom'

export default function AdminPage() {
  const { user } = useAuthStore()
  const [tab, setTab] = useState<'analytics' | 'users' | 'logs'>('analytics')
  const [analytics, setAnalytics] = useState<any>(null)
  const [users, setUsers] = useState<User[]>([])
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />

  useEffect(() => {
    Promise.all([
      api.get('/admin/analytics'),
      api.get('/admin/users'),
      api.get('/admin/logs'),
    ]).then(([a, u, l]) => {
      setAnalytics(a.data)
      setUsers(u.data)
      setLogs(l.data)
    }).finally(() => setLoading(false))
  }, [])

  const handleDeactivate = async (id: number) => {
    if (!confirm('Deactivate this user?')) return
    try {
      await api.delete(`/admin/users/${id}`)
      setUsers(u => u.map(x => x.id === id ? { ...x, is_active: false } : x))
      toast.success('User deactivated')
    } catch {
      toast.error('Failed')
    }
  }

  const handleRoleChange = async (id: number, role: string) => {
    try {
      await api.put(`/admin/users/${id}/role?role=${role}`)
      setUsers(u => u.map(x => x.id === id ? { ...x, role: role as any } : x))
      toast.success('Role updated')
    } catch {
      toast.error('Failed')
    }
  }

  const statCards = analytics ? [
    { label: 'Total Users', value: analytics.total_users, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: 'Total Scans', value: analytics.total_scans, icon: ScanLine, color: 'text-purple-600 bg-purple-50' },
    { label: 'Fractures Detected', value: analytics.fractures_detected, icon: Activity, color: 'text-red-600 bg-red-50' },
    { label: 'Avg Confidence', value: `${analytics.average_confidence}%`, icon: Shield, color: 'text-green-600 bg-green-50' },
  ] : []

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Panel</h1>
        <p className="text-gray-500 text-sm mt-1">System management and analytics</p>
      </div>

      {/* Analytics cards */}
      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {statCards.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="card"
            >
              <div className={`w-9 h-9 rounded-xl ${s.color} flex items-center justify-center mb-3`}>
                <s.icon size={18} />
              </div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{s.value}</div>
              <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl mb-6">
        {(['analytics', 'users', 'logs'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all capitalize
              ${tab === t ? 'bg-white dark:bg-gray-700 text-primary-700 shadow-sm' : 'text-gray-500'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">User</th>
                  <th className="text-left px-4 py-3 font-medium">Email</th>
                  <th className="text-left px-4 py-3 font-medium">Role</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Joined</th>
                  <th className="text-left px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{u.full_name}</td>
                    <td className="px-4 py-3 text-gray-500">{u.email}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={e => handleRoleChange(u.id, e.target.value)}
                        className="text-xs border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1 bg-white dark:bg-gray-700"
                      >
                        <option value="user">User</option>
                        <option value="doctor">Doctor</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{format(new Date(u.created_at), 'MMM d, yyyy')}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleDeactivate(u.id)}
                        disabled={!u.is_active}
                        className="text-red-400 hover:text-red-600 disabled:opacity-30 transition-colors"
                        title="Deactivate"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-500">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Action</th>
                  <th className="text-left px-4 py-3 font-medium">Resource</th>
                  <th className="text-left px-4 py-3 font-medium">IP</th>
                  <th className="text-left px-4 py-3 font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {logs.map((l: any) => (
                  <tr key={l.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="px-4 py-3">
                      <span className="text-xs font-mono bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">{l.action}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{l.resource} #{l.resource_id}</td>
                    <td className="px-4 py-3 text-gray-400 font-mono text-xs">{l.ip_address}</td>
                    <td className="px-4 py-3 text-gray-400">{format(new Date(l.created_at), 'MMM d HH:mm:ss')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">System Overview</h3>
          <div className="grid sm:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-3">Detection Rate</h4>
              {analytics && (
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600 dark:text-gray-400">Fractures</span>
                      <span className="font-medium">{analytics.fractures_detected}</span>
                    </div>
                    <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full">
                      <div
                        className="h-full bg-red-500 rounded-full"
                        style={{ width: `${analytics.total_scans ? (analytics.fractures_detected / analytics.total_scans * 100) : 0}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600 dark:text-gray-400">Clear Scans</span>
                      <span className="font-medium">{analytics.total_scans - analytics.fractures_detected}</span>
                    </div>
                    <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full">
                      <div
                        className="h-full bg-green-500 rounded-full"
                        style={{ width: `${analytics.total_scans ? ((analytics.total_scans - analytics.fractures_detected) / analytics.total_scans * 100) : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-3">Model Version</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Model</span>
                  <span className="font-mono text-xs bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">YOLO11 / Demo</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Version</span>
                  <span className="font-medium">v1.0.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Avg Confidence</span>
                  <span className="font-medium">{analytics?.average_confidence}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Backend</span>
                  <span className="font-mono text-xs bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">FastAPI + PyTorch</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
