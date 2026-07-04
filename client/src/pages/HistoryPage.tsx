import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Search, Filter, Trash2, Eye, Calendar, Bone, ChevronRight,
  AlertTriangle, CheckCircle, Clock, ScanLine
} from 'lucide-react'
import api from '../utils/api'
import { Scan } from '../types'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

export default function HistoryPage() {
  const [scans, setScans] = useState<Scan[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'fracture' | 'normal' | 'pending'>('all')
  const [deleting, setDeleting] = useState<number | null>(null)

  useEffect(() => {
    api.get('/history?limit=100').then(r => setScans(r.data)).finally(() => setLoading(false))
  }, [])

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this scan? This cannot be undone.')) return
    setDeleting(id)
    try {
      await api.delete(`/history/${id}`)
      setScans(s => s.filter(x => x.id !== id))
      toast.success('Scan deleted')
    } catch {
      toast.error('Delete failed')
    } finally {
      setDeleting(null)
    }
  }

  const filtered = scans.filter(s => {
    const matchSearch = !search ||
      s.patient?.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.prediction?.result?.toLowerCase().includes(search.toLowerCase()) ||
      s.prediction?.bone_type?.toLowerCase().includes(search.toLowerCase())

    const matchFilter = filter === 'all' ||
      (filter === 'fracture' && s.prediction?.result === 'Fracture') ||
      (filter === 'normal' && s.prediction?.result === 'No Fracture') ||
      (filter === 'pending' && s.status === 'pending')

    return matchSearch && matchFilter
  })

  const ScanStatusBadge = ({ status }: { status: Scan['status'] }) => {
    const map = {
      pending: 'bg-yellow-100 text-yellow-700',
      processing: 'bg-blue-100 text-blue-700',
      done: 'bg-green-100 text-green-700',
      failed: 'bg-red-100 text-red-700',
    }
    return (
      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${map[status]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    )
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Scan History</h1>
        <p className="text-gray-500 text-sm mt-1">All your X-ray analyses</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by patient, result, or bone…"
            className="input pl-9"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'fracture', 'normal', 'pending'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition-all capitalize
                ${filter === f
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:bg-gray-50'
                }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Count */}
      <div className="text-sm text-gray-500 mb-4">
        {filtered.length} result{filtered.length !== 1 ? 's' : ''}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="skeleton h-20 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <ScanLine size={48} className="text-gray-200 dark:text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No scans found</p>
          <Link to="/upload" className="btn-primary mt-4 inline-flex items-center gap-2 text-sm">
            Upload new X-ray <ChevronRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((scan, i) => (
            <motion.div
              key={scan.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="card flex items-center gap-4 p-4 hover:shadow-md transition-shadow"
            >
              {/* Thumbnail */}
              <div className="w-14 h-14 bg-gray-100 dark:bg-gray-700 rounded-xl overflow-hidden flex-shrink-0">
                <img
                  src={`/${scan.image_path}`}
                  alt=""
                  className="w-full h-full object-cover"
                  onError={e => { (e.target as HTMLImageElement).src = '' }}
                />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-gray-900 dark:text-white text-sm">
                    {scan.patient?.name ?? 'Anonymous Patient'}
                  </span>
                  {scan.patient?.age && (
                    <span className="text-xs text-gray-400">{scan.patient.age}y</span>
                  )}
                  {scan.patient?.gender && (
                    <span className="text-xs text-gray-400">{scan.patient.gender}</span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-1 flex-wrap">
                  <span className="flex items-center gap-1 text-xs text-gray-400">
                    <Clock size={11} /> {format(new Date(scan.created_at), 'MMM d, yyyy HH:mm')}
                  </span>
                  {scan.prediction?.bone_type && (
                    <span className="flex items-center gap-1 text-xs text-gray-400">
                      <Bone size={11} /> {scan.prediction.bone_type}
                    </span>
                  )}
                </div>
              </div>

              {/* Result */}
              <div className="flex items-center gap-3 flex-shrink-0">
                {scan.prediction ? (
                  <span className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full
                    ${scan.prediction.result === 'Fracture'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-green-100 text-green-700'
                    }`}
                  >
                    {scan.prediction.result === 'Fracture'
                      ? <AlertTriangle size={12} />
                      : <CheckCircle size={12} />
                    }
                    {scan.prediction.result}
                  </span>
                ) : (
                  <ScanStatusBadge status={scan.status} />
                )}

                {scan.prediction && (
                  <span className="text-xs text-gray-400 hidden sm:inline">
                    {scan.prediction.confidence.toFixed(1)}%
                  </span>
                )}

                <Link
                  to={`/result/${scan.id}`}
                  className="p-2 rounded-xl hover:bg-primary-50 dark:hover:bg-primary-900/20 text-primary-600 transition-colors"
                >
                  <Eye size={16} />
                </Link>

                <button
                  onClick={() => handleDelete(scan.id)}
                  disabled={deleting === scan.id}
                  className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 text-red-400 hover:text-red-600 transition-colors"
                >
                  {deleting === scan.id ? (
                    <span className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin block" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
