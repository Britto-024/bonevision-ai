import { useEffect, useState, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, LineChart, Line
} from 'recharts'
import {
  Brain, Zap, Star, Clock, Upload, Loader2, ChevronDown,
  ChevronUp, Network, GitBranch, TrendingUp, AlertTriangle
} from 'lucide-react'
import api from '../utils/api'
import toast from 'react-hot-toast'

type ComparisonData = {
  comparison: any[]
  best_model: string
  visualization: any
  dataset_info: any
  clustering: any
  apriori_rules: any[]
  metadata_transactions: number
}

const METRIC_COLORS: Record<string, string> = {
  accuracy: '#3B82F6',
  precision: '#10B981',
  recall: '#F59E0B',
  f1_score: '#8B5CF6',
}

export default function MLAnalysisPage() {
  const [data, setData] = useState<ComparisonData | null>(null)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<'comparison' | 'preprocess' | 'apriori' | 'clustering'>('comparison')
  const [preprocessSteps, setPreprocessSteps] = useState<any[]>([])
  const [preprocessLoading, setPreprocessLoading] = useState(false)
  const [expandedModel, setExpandedModel] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => { loadComparison() }, [])

  const loadComparison = async () => {
    setLoading(true)
    try {
      const res = await api.get('/ml/comparison')
      setData(res.data)
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to load ML comparison')
    } finally {
      setLoading(false)
    }
  }

  const handlePreprocessUpload = async (file: File) => {
    setPreprocessLoading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await api.post('/ml/preprocess', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setPreprocessSteps(res.data.steps)
      setTab('preprocess')
    } catch {
      toast.error('Preprocessing failed')
    } finally {
      setPreprocessLoading(false)
    }
  }

  const barData = data?.comparison?.map(r => ({
    model: r.model.replace(' ', '\n'),
    Accuracy: r.accuracy,
    F1: r.f1_score,
    AUC: r.roc_auc,
  })) ?? []

  const radarData = data?.comparison?.slice(0, 6).flatMap(r => [
    { metric: 'Accuracy', value: r.accuracy, model: r.model },
  ]) ?? []

  // Radar: pick top 4 models
  const top4 = data?.comparison?.slice(0, 4) ?? []
  const radarMetrics = ['accuracy', 'precision', 'recall', 'f1_score', 'sensitivity', 'specificity']
  const radarChartData = radarMetrics.map(m => {
    const row: any = { metric: m.replace('_', ' ').toUpperCase() }
    top4.forEach(r => { row[r.model] = r[m] })
    return row
  })

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444']

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">ML Analysis</h1>
          <p className="text-gray-500 text-sm mt-1">Model comparison, preprocessing, and association rules</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => fileRef.current?.click()} disabled={preprocessLoading} className="btn-secondary flex items-center gap-2 text-sm">
            {preprocessLoading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            Preprocess X-ray
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden"
            onChange={e => e.target.files?.[0] && handlePreprocessUpload(e.target.files[0])} />
          <button onClick={loadComparison} disabled={loading} className="btn-primary flex items-center gap-2 text-sm">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Brain size={14} />}
            {loading ? 'Training…' : 'Run ML Pipeline'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl mb-6 overflow-x-auto">
        {[
          { id: 'comparison', label: 'Model Comparison', icon: TrendingUp },
          { id: 'preprocess', label: 'Preprocessing', icon: Zap },
          { id: 'apriori', label: 'Apriori Rules', icon: Network },
          { id: 'clustering', label: 'Clustering', icon: GitBranch },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id as any)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium flex-shrink-0 transition-all
              ${tab === id ? 'bg-white dark:bg-gray-700 text-primary-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="text-center py-20">
          <Loader2 size={40} className="text-primary-500 animate-spin mx-auto mb-3" />
          <p className="text-gray-500">Training {6} ML algorithms on synthetic dataset…</p>
          <p className="text-xs text-gray-400 mt-1">This may take 10–30 seconds</p>
        </div>
      )}

      {!loading && data && tab === 'comparison' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {/* Best model badge */}
          <div className="mb-6 p-4 bg-gradient-to-r from-primary-50 to-blue-50 dark:from-primary-900/20 dark:to-blue-900/20 border border-primary-100 dark:border-primary-800 rounded-2xl flex items-center gap-3">
            <Star size={20} className="text-yellow-500" />
            <div>
              <span className="font-semibold text-gray-900 dark:text-white">Best Performing Model: </span>
              <span className="text-primary-700 dark:text-primary-400 font-bold">{data.best_model}</span>
            </div>
            <div className="ml-auto text-xs text-gray-500">
              {data.dataset_info?.total_samples} samples • {data.dataset_info?.n_classes} classes • {data.dataset_info?.n_features} features
            </div>
          </div>

          {/* Comparison Table */}
          <div className="card overflow-hidden p-0 mb-6">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700">
              <h2 className="font-semibold text-gray-900 dark:text-white">Algorithm Comparison Table</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    {['Model', 'Accuracy', 'Precision', 'Recall', 'F1 Score', 'Sensitivity', 'Specificity', 'ROC AUC', 'Train (ms)', 'Pred (ms)'].map(h => (
                      <th key={h} className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {data.comparison.map((row, i) => (
                    <>
                      <tr
                        key={row.model}
                        onClick={() => setExpandedModel(expandedModel === row.model ? null : row.model)}
                        className={`cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/30 ${i === 0 ? 'bg-primary-50/50 dark:bg-primary-900/10' : ''}`}
                      >
                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-white flex items-center gap-2">
                          {i === 0 && <Star size={12} className="text-yellow-500" />}
                          {row.model}
                          {expandedModel === row.model ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
                        </td>
                        {['accuracy', 'precision', 'recall', 'f1_score', 'sensitivity', 'specificity', 'roc_auc'].map(m => (
                          <td key={m} className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-12 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full">
                                <div className="h-full bg-primary-500 rounded-full" style={{ width: `${row[m]}%` }} />
                              </div>
                              <span className={`font-mono text-xs ${row[m] >= 80 ? 'text-green-600' : row[m] >= 60 ? 'text-yellow-600' : 'text-red-500'}`}>
                                {row[m].toFixed(1)}%
                              </span>
                            </div>
                          </td>
                        ))}
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">{row.train_time_ms}ms</td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">{row.pred_time_ms}ms</td>
                      </tr>
                      {expandedModel === row.model && row.confusion_matrix && (
                        <tr key={`${row.model}-cm`}>
                          <td colSpan={10} className="px-6 py-4 bg-gray-50 dark:bg-gray-800/50">
                            <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Confusion Matrix (first 5 classes)</div>
                            <div className="overflow-x-auto">
                              <table className="text-xs border-collapse">
                                <tbody>
                                  {row.confusion_matrix.slice(0, 5).map((rowData: number[], ri: number) => (
                                    <tr key={ri}>
                                      {rowData.slice(0, 5).map((cell: number, ci: number) => (
                                        <td key={ci} className={`w-10 h-10 text-center border border-gray-200 dark:border-gray-600 font-mono
                                          ${ri === ci ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 font-bold' : cell > 0 ? 'bg-red-50 dark:bg-red-900/20 text-red-600' : 'text-gray-400'}`}>
                                          {cell}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Accuracy / F1 / AUC Comparison</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={barData} margin={{ left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="model" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                  <Tooltip formatter={(v: any) => `${v.toFixed(1)}%`} />
                  <Legend />
                  <Bar dataKey="Accuracy" fill="#3B82F6" radius={[3,3,0,0]} />
                  <Bar dataKey="F1" fill="#8B5CF6" radius={[3,3,0,0]} />
                  <Bar dataKey="AUC" fill="#10B981" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Multi-Metric Radar (Top 4 Models)</h3>
              <ResponsiveContainer width="100%" height={280}>
                <RadarChart data={radarChartData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                  {top4.map((m, i) => (
                    <Radar key={m.model} name={m.model} dataKey={m.model}
                      stroke={COLORS[i]} fill={COLORS[i]} fillOpacity={0.15} />
                  ))}
                  <Legend />
                  <Tooltip formatter={(v: any) => `${v.toFixed(1)}%`} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>
      )}

      {!loading && tab === 'preprocess' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {preprocessSteps.length === 0 ? (
            <div className="text-center py-20">
              <Zap size={48} className="text-gray-200 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">Upload an X-ray to see the preprocessing pipeline</p>
              <button onClick={() => fileRef.current?.click()} className="btn-primary">Upload X-ray</button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {preprocessSteps.map((step, i) => (
                <motion.div
                  key={step.key}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className="card p-3"
                >
                  <div className="bg-gray-900 rounded-lg overflow-hidden mb-2 aspect-square">
                    <img src={step.image} alt={step.label} className="w-full h-full object-cover" />
                  </div>
                  <div className="text-xs font-medium text-gray-900 dark:text-white">{step.label}</div>
                  <div className="text-xs text-gray-400 font-mono">{step.key}</div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {!loading && data && tab === 'apriori' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="card mb-6">
            <div className="flex items-center gap-3 mb-2">
              <Network size={20} className="text-purple-500" />
              <h2 className="font-semibold text-gray-900 dark:text-white">Apriori Association Rules</h2>
            </div>
            <p className="text-sm text-gray-500">
              Discovered from {data.metadata_transactions} patient metadata transactions
              (age group, gender, accident type, bone, fracture type, treatment, recovery).
              Used for clinical pattern discovery — NOT for image classification.
            </p>
          </div>

          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-gray-500">Antecedent (IF)</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-500">Consequent (THEN)</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-500">Support</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-500">Confidence</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-500">Lift</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {data.apriori_rules.map((rule: any, i: number) => (
                    <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {rule.antecedent.map((a: string) => (
                            <span key={a} className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded">{a}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {rule.consequent.map((c: string) => (
                            <span key={c} className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2 py-0.5 rounded">{c}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{(rule.support * 100).toFixed(1)}%</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full">
                            <div className="h-full bg-primary-500 rounded-full" style={{ width: `${rule.confidence * 100}%` }} />
                          </div>
                          <span className="font-mono text-xs">{(rule.confidence * 100).toFixed(1)}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-mono text-xs font-bold ${rule.lift > 1.5 ? 'text-green-600' : rule.lift > 1 ? 'text-yellow-600' : 'text-gray-500'}`}>
                          {rule.lift.toFixed(3)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {!loading && data && tab === 'clustering' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="grid sm:grid-cols-2 gap-6">
            {Object.entries(data.clustering).map(([method, info]: [string, any]) => (
              <div key={method} className="card">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-4 capitalize">
                  {method === 'kmeans' ? 'K-Means Clustering' : 'Hierarchical Clustering'}
                </h3>
                <dl className="space-y-3">
                  <div className="flex justify-between">
                    <dt className="text-sm text-gray-500">Clusters</dt>
                    <dd className="text-sm font-semibold text-gray-900 dark:text-white">{info.n_clusters}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-sm text-gray-500">Silhouette Score</dt>
                    <dd className={`text-sm font-semibold ${info.silhouette_score > 0.3 ? 'text-green-600' : 'text-yellow-600'}`}>
                      {info.silhouette_score.toFixed(4)}
                    </dd>
                  </div>
                  {info.inertia !== undefined && (
                    <div className="flex justify-between">
                      <dt className="text-sm text-gray-500">Inertia (WCSS)</dt>
                      <dd className="text-sm font-semibold text-gray-900 dark:text-white">{info.inertia.toLocaleString()}</dd>
                    </div>
                  )}
                  {info.linkage && (
                    <div className="flex justify-between">
                      <dt className="text-sm text-gray-500">Linkage</dt>
                      <dd className="text-sm font-semibold text-gray-900 dark:text-white capitalize">{info.linkage}</dd>
                    </div>
                  )}
                </dl>
                <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                  <p className="text-xs text-gray-500">
                    Silhouette score ranges from -1 to 1.
                    Score &gt; 0.5 indicates well-separated clusters.
                    Score &gt; 0.3 is acceptable for complex medical data.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}
