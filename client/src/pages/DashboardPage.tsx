import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ScanLine, Bone, TrendingUp, AlertTriangle, CheckCircle, Plus, ArrowRight, Clock } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import api from '../utils/api'
import { DashboardStats, Scan } from '../types'
import { useAuthStore } from '../store/auth'
import { format } from 'date-fns'

function SkeletonCard() {
  return (
    <div className="card">
      <div className="skeleton h-4 w-24 mb-3" />
      <div className="skeleton h-8 w-16 mb-1" />
      <div className="skeleton h-3 w-32" />
    </div>
  )
}

const COLORS = ['#3B82F6', '#EF4444', '#10B981']

function ScanStatus({ status }: { status: Scan['status'] }) {
  const map = {
    pending: { color: 'bg-yellow-100 text-yellow-700', label: 'Pending' },
    processing: { color: 'bg-blue-100 text-blue-700', label: 'Processing' },
    done: { color: 'bg-green-100 text-green-700', label: 'Done' },
    failed: { color: 'bg-red-100 text-red-700', label: 'Failed' },
  }
  const { color, label } = map[status] || map.pending
  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${color}`}>{label}</span>
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard').then((r) => {
      setStats(r.data)
    }).finally(() => setLoading(false))
  }, [])

  // Mock weekly chart data
  const weeklyData = [
    { day: 'Mon', scans: 4 },
    { day: 'Tue', scans: 7 },
    { day: 'Wed', scans: 5 },
    { day: 'Thu', scans: 9 },
    { day: 'Fri', scans: 6 },
    { day: 'Sat', scans: 3 },
    { day: 'Sun', scans: 2 },
  ]

  const pieData = stats ? [
    { name: 'No Fracture', value: stats.no_fracture },
    { name: 'Fracture', value: stats.fractures_detected },
  ] : []

  const statCards = stats ? [
    {
      label: 'Total Scans',
      value: stats.total_scans,
      icon: ScanLine,
      color: 'text-blue-600 bg-blue-50',
      change: '+12% this month',
    },
    {
      label: 'Fractures Detected',
      value: stats.fractures_detected,
      icon: AlertTriangle,
      color: 'text-red-600 bg-red-50',
      change: `${stats.total_scans ? ((stats.fractures_detected / stats.total_scans) * 100).toFixed(1) : 0}% detection rate`,
    },
    {
      label: 'Clear Scans',
      value: stats.no_fracture,
      icon: CheckCircle,
      color: 'text-green-600 bg-green-50',
      change: 'No fracture found',
    },
    {
      label: 'Avg. Confidence',
      value: `${stats.accuracy_rate.toFixed(1)}%`,
      icon: TrendingUp,
      color: 'text-primary-600 bg-primary-50',
      change: 'AI certainty score',
    },
  ] : []

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Good morning, {user?.full_name?.split(' ')[0] ?? 'Doctor'} 👋
          </h1>
          <p className="text-gray-500 text-sm mt-1">Here's your diagnostic overview</p>
        </div>
        <Link to="/upload" className="btn-primary flex items-center gap-2">
          <Plus size={16} />
          New Scan
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {loading ? (
          <>
            <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
          </>
        ) : (
          statCards.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="stat-card"
            >
              <div className={`w-9 h-9 rounded-xl ${s.color} flex items-center justify-center mb-3`}>
                <s.icon size={18} />
              </div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{s.value}</div>
              <div className="text-xs font-medium text-gray-500">{s.label}</div>
              <div className="text-xs text-gray-400 mt-0.5">{s.change}</div>
            </motion.div>
          ))
        )}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-6 mb-8">
        {/* Bar chart */}
        <div className="card lg:col-span-2">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Weekly Scans</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weeklyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
              />
              <Bar dataKey="scans" fill="#3B82F6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Results Distribution</h2>
          {!loading && pieData.length > 0 ? (
            <div>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" stroke="none">
                    {pieData.map((_, index) => (
                      <Cell key={index} fill={index === 0 ? '#10B981' : '#EF4444'} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {pieData.map((d, i) => (
                  <div key={d.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className={`w-2.5 h-2.5 rounded-full ${i === 0 ? 'bg-green-500' : 'bg-red-500'}`} />
                      <span className="text-gray-600 dark:text-gray-400">{d.name}</span>
                    </div>
                    <span className="font-semibold text-gray-900 dark:text-white">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">
              No data yet
            </div>
          )}
        </div>
      </div>

      {/* Recent scans */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-gray-900 dark:text-white">Recent Scans</h2>
          <Link to="/history" className="text-sm text-primary-600 font-medium flex items-center gap-1 hover:gap-2 transition-all">
            View all <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map((i) => (
              <div key={i} className="skeleton h-14 rounded-xl" />
            ))}
          </div>
        ) : stats?.recent_scans.length === 0 ? (
          <div className="text-center py-12">
            <Bone size={40} className="text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">No scans yet</p>
            <Link to="/upload" className="btn-primary mt-4 inline-flex items-center gap-2 text-sm">
              Upload your first X-ray <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {stats?.recent_scans.map((scan) => (
              <Link
                key={scan.id}
                to={`/result/${scan.id}`}
                className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden flex-shrink-0">
                    {scan.image_path && (
                      <img
                        src={`/${scan.image_path}`}
                        alt="scan"
                        className="w-full h-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                      />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {scan.patient?.name ?? 'Anonymous Patient'}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-gray-400">
                      <Clock size={11} />
                      {format(new Date(scan.created_at), 'MMM d, yyyy HH:mm')}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {scan.prediction && (
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                      scan.prediction.result === 'Fracture'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {scan.prediction.result}
                    </span>
                  )}
                  <ScanStatus status={scan.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
