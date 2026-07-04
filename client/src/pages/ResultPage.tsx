import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AlertTriangle, CheckCircle, Download, FileText, Brain, MapPin,
  Bone, Activity, ChevronDown, ChevronUp, ArrowLeft, Loader2,
  Info, Thermometer, Pill, Clock, ShieldAlert, Star
} from 'lucide-react'
import api from '../utils/api'
import { Scan, Report } from '../types'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { FRACTURE_KNOWLEDGE_BASE } from '../utils/knowledgeBase'

export default function ResultPage() {
  const { scanId } = useParams<{ scanId: string }>()
  const navigate = useNavigate()
  const [scan, setScan] = useState<Scan | null>(null)
  const [loading, setLoading] = useState(true)
  const [report, setReport] = useState<Report | null>(null)
  const [generatingReport, setGeneratingReport] = useState(false)
  const [doctorNotes, setDoctorNotes] = useState('')
  const [activeTab, setActiveTab] = useState<'results' | 'heatmap' | 'knowledge' | 'treatment'>('results')
  const [showRawJson, setShowRawJson] = useState(false)

  useEffect(() => {
    if (!scanId) return
    setLoading(true)
    api.get(`/scan/${scanId}`).then((r) => {
      setScan(r.data)
      // Also check if report exists
    }).catch(() => {
      toast.error('Scan not found')
      navigate('/history')
    }).finally(() => setLoading(false))
  }, [scanId])

  const handleGenerateReport = async () => {
    if (!scan) return
    setGeneratingReport(true)
    try {
      const res = await api.post('/report', {
        scan_id: scan.id,
        doctor_notes: doctorNotes || null,
      })
      setReport(res.data)
      toast.success('PDF report generated!')
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Failed to generate report')
    } finally {
      setGeneratingReport(false)
    }
  }

  const handleDownloadReport = async () => {
    if (!report) return
    const token = localStorage.getItem('token')
    const res = await fetch(`/api/report/${report.id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bonevision_report_${report.id}.pdf`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <Loader2 size={40} className="text-primary-500 animate-spin mx-auto mb-3" />
          <p className="text-gray-500">Loading results…</p>
        </div>
      </div>
    )
  }

  if (!scan || !scan.prediction) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-500">No prediction found for this scan.</p>
        <Link to="/upload" className="btn-primary mt-4 inline-block">New Scan</Link>
      </div>
    )
  }

  const pred = scan.prediction
  const isFracture = pred.result !== 'No Fracture'
  const knowledge = FRACTURE_KNOWLEDGE_BASE[pred.result] ?? FRACTURE_KNOWLEDGE_BASE['Normal']

  const severityColor = {
    mild: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    moderate: 'bg-orange-50 text-orange-700 border-orange-200',
    severe: 'bg-red-50 text-red-700 border-red-200',
  }[pred.severity ?? 'mild'] ?? 'bg-gray-50 text-gray-700'

  const tabs = [
    { id: 'results', label: 'Results', icon: Activity },
    { id: 'heatmap', label: 'Heatmap', icon: Brain },
    { id: 'knowledge', label: 'Knowledge Base', icon: Info },
    { id: 'treatment', label: 'Treatment', icon: Pill },
  ] as const

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
          <ArrowLeft size={20} className="text-gray-600 dark:text-gray-400" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Scan Results</h1>
          <p className="text-gray-500 text-sm">
            {scan.patient?.name ?? 'Anonymous'} •{' '}
            {format(new Date(scan.created_at), 'MMMM d, yyyy HH:mm')}
          </p>
        </div>
      </div>

      {/* Result Banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-2xl p-5 mb-6 flex items-center justify-between ${
          isFracture ? 'bg-red-50 border border-red-200' : 'bg-green-50 border border-green-200'
        }`}
      >
        <div className="flex items-center gap-4">
          {isFracture
            ? <AlertTriangle size={36} className="text-red-500" />
            : <CheckCircle size={36} className="text-green-500" />
          }
          <div>
            <div className={`text-xl font-extrabold ${isFracture ? 'text-red-700' : 'text-green-700'}`}>
              {pred.result}
            </div>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              <span className="text-sm text-gray-600">
                <strong>{pred.confidence.toFixed(1)}%</strong> confidence
              </span>
              {pred.bone_type && (
                <span className="flex items-center gap-1 text-sm text-gray-600">
                  <Bone size={14} /> {pred.bone_type}
                </span>
              )}
              {pred.location && (
                <span className="flex items-center gap-1 text-sm text-gray-600">
                  <MapPin size={14} /> {pred.location}
                </span>
              )}
              {pred.severity && (
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${severityColor}`}>
                  {pred.severity.charAt(0).toUpperCase() + pred.severity.slice(1)} severity
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Confidence ring */}
        <div className="relative w-20 h-20 flex-shrink-0">
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="32" fill="none" stroke="#e5e7eb" strokeWidth="8" />
            <circle
              cx="40" cy="40" r="32" fill="none"
              stroke={isFracture ? '#EF4444' : '#10B981'} strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 32}`}
              strokeDashoffset={`${2 * Math.PI * 32 * (1 - pred.confidence / 100)}`}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-sm font-bold ${isFracture ? 'text-red-600' : 'text-green-600'}`}>
              {pred.confidence.toFixed(0)}%
            </span>
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl mb-6 overflow-x-auto">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium flex-1 justify-center transition-all whitespace-nowrap
              ${activeTab === id
                ? 'bg-white dark:bg-gray-700 text-primary-700 dark:text-primary-400 shadow-sm'
                : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
          >
            <Icon size={15} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Results Tab */}
        {activeTab === 'results' && (
          <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Original Image */}
              <div className="card">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Original X-Ray</h3>
                <div className="bg-gray-900 rounded-xl overflow-hidden aspect-square flex items-center justify-center">
                  <img
                    src={`/${scan.image_path}`}
                    alt="Original X-ray"
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
              </div>

              {/* Annotated Image */}
              <div className="card">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">AI Annotated</h3>
                <div className="bg-gray-900 rounded-xl overflow-hidden aspect-square flex items-center justify-center">
                  {scan.annotated_image_path ? (
                    <img
                      src={`/${scan.annotated_image_path}`}
                      alt="Annotated X-ray"
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <p className="text-gray-500 text-sm">Not available</p>
                  )}
                </div>
              </div>
            </div>

            {/* AI Explanation */}
            <div className="card mt-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <Brain size={18} className="text-primary-500" />
                AI Analysis
              </h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">{pred.ai_explanation}</p>

              {pred.bbox && (
                <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                  <p className="text-xs text-gray-500 font-medium mb-1">Bounding Box Coordinates</p>
                  <code className="text-xs text-primary-600 dark:text-primary-400 font-mono">
                    [{pred.bbox.join(', ')}]
                  </code>
                </div>
              )}
            </div>

            {/* Recommendations */}
            <div className="card mt-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <ShieldAlert size={18} className="text-orange-500" />
                Clinical Recommendations
              </h3>
              <div className="space-y-2">
                {(pred.recommendations ?? '').split('\n').filter(Boolean).map((line, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <span className="text-primary-500 font-bold mt-0.5 flex-shrink-0">{i + 1}.</span>
                    <span>{line.replace(/^\d+\.\s*/, '')}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Report Generation */}
            <div className="card mt-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <FileText size={18} className="text-purple-500" />
                PDF Report
              </h3>
              <textarea
                placeholder="Add physician notes (optional)…"
                className="input h-28 resize-none mb-4"
                value={doctorNotes}
                onChange={(e) => setDoctorNotes(e.target.value)}
              />
              <div className="flex gap-3">
                {!report ? (
                  <button
                    onClick={handleGenerateReport}
                    disabled={generatingReport}
                    className="btn-primary flex items-center gap-2"
                  >
                    {generatingReport ? (
                      <><Loader2 size={16} className="animate-spin" /> Generating…</>
                    ) : (
                      <><FileText size={16} /> Generate PDF Report</>
                    )}
                  </button>
                ) : (
                  <button onClick={handleDownloadReport} className="btn-primary flex items-center gap-2">
                    <Download size={16} /> Download Report
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Heatmap Tab */}
        {activeTab === 'heatmap' && (
          <motion.div key="heatmap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">GradCAM Heatmap</h3>
                <p className="text-xs text-gray-400 mb-3">Gradient-weighted Class Activation Map — shows regions the AI focused on</p>
                <div className="bg-gray-900 rounded-xl overflow-hidden aspect-square flex items-center justify-center">
                  {scan.heatmap_path ? (
                    <img src={`/${scan.heatmap_path}`} alt="Heatmap" className="max-w-full max-h-full object-contain" />
                  ) : (
                    <p className="text-gray-500 text-sm">Heatmap not available</p>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div className="card">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Heatmap Legend</h3>
                  <div className="space-y-2">
                    {[
                      { color: 'bg-red-500', label: 'High activation — primary fracture region' },
                      { color: 'bg-yellow-400', label: 'Moderate activation — secondary region' },
                      { color: 'bg-green-400', label: 'Low activation — normal bone' },
                      { color: 'bg-blue-500', label: 'No activation — background' },
                    ].map((l) => (
                      <div key={l.label} className="flex items-center gap-3 text-sm">
                        <div className={`w-4 h-4 rounded ${l.color} flex-shrink-0`} />
                        <span className="text-gray-600 dark:text-gray-300">{l.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Detection Details</h3>
                  <dl className="space-y-3">
                    {[
                      { label: 'Fracture Type', value: pred.result },
                      { label: 'Affected Bone', value: pred.bone_type ?? 'Unknown' },
                      { label: 'Region', value: pred.location ?? 'Not specified' },
                      { label: 'Severity', value: pred.severity ? pred.severity.charAt(0).toUpperCase() + pred.severity.slice(1) : 'N/A' },
                      { label: 'Confidence', value: `${pred.confidence.toFixed(2)}%` },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex justify-between">
                        <dt className="text-sm text-gray-500">{label}</dt>
                        <dd className="text-sm font-semibold text-gray-900 dark:text-white">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Knowledge Base Tab */}
        {activeTab === 'knowledge' && knowledge && (
          <motion.div key="knowledge" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="card mb-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                  <Info size={20} className="text-blue-600" />
                </div>
                <div>
                  <h2 className="font-bold text-gray-900 dark:text-white">{pred.result}</h2>
                  <p className="text-xs text-gray-500">Clinical Knowledge Base</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{knowledge.description}</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { title: 'Causes', items: knowledge.causes, icon: '🔍', color: 'bg-orange-50 border-orange-100' },
                { title: 'Symptoms', items: knowledge.symptoms, icon: '⚠️', color: 'bg-yellow-50 border-yellow-100' },
                { title: 'Risk Factors', items: knowledge.riskFactors, icon: '🎯', color: 'bg-red-50 border-red-100' },
                { title: 'Complications', items: knowledge.complications, icon: '🚨', color: 'bg-pink-50 border-pink-100' },
                { title: 'Diagnostic Tests', items: knowledge.diagnosticTests, icon: '🔬', color: 'bg-purple-50 border-purple-100' },
                { title: 'Treatment Options', items: knowledge.treatment, icon: '💊', color: 'bg-green-50 border-green-100' },
                { title: "Do's", items: knowledge.dos, icon: '✅', color: 'bg-emerald-50 border-emerald-100' },
                { title: "Don'ts", items: knowledge.donts, icon: '❌', color: 'bg-red-50 border-red-100' },
              ].map(({ title, items, icon, color }) => (
                <div key={title} className={`card border ${color}`}>
                  <h3 className="font-semibold text-gray-900 mb-3">{icon} {title}</h3>
                  <ul className="space-y-1">
                    {items.map((item, i) => (
                      <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                        <span className="text-gray-300 mt-1">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="card mt-4 border border-blue-100 bg-blue-50">
              <h3 className="font-semibold text-blue-900 mb-2">⏱ Recovery Timeline</h3>
              <p className="text-sm text-blue-700">{knowledge.recoveryDuration}</p>
              <div className="mt-3 space-y-2">
                {knowledge.recoveryStages.map((stage, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-blue-800">
                    <span className="font-bold flex-shrink-0">{i + 1}.</span>
                    <span>{stage}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card mt-4 border border-orange-100 bg-orange-50">
              <h3 className="font-semibold text-orange-900 mb-2">🚑 First Aid</h3>
              <p className="text-sm text-orange-800 leading-relaxed">{knowledge.firstAid}</p>
            </div>
          </motion.div>
        )}

        {/* Treatment Tab */}
        {activeTab === 'treatment' && knowledge && (
          <motion.div key="treatment" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {/* Disclaimer */}
            <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-2xl">
              <p className="text-xs text-amber-700 font-medium">
                ⚠️ <strong>Medical Disclaimer:</strong> This information is for educational purposes only and does not
                constitute medical advice. Always consult a qualified healthcare professional for diagnosis and treatment.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="card">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Pill size={16} className="text-green-500" /> Medications (Educational)
                </h3>
                <ul className="space-y-2">
                  {knowledge.medicines.map((m, i) => (
                    <li key={i} className="text-sm text-gray-600 dark:text-gray-300 flex items-start gap-2">
                      <span className="w-5 h-5 bg-green-100 text-green-700 text-xs rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 font-bold">{i + 1}</span>
                      {m}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Clock size={16} className="text-blue-500" /> Recovery Timeline
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">{knowledge.recoveryDuration}</p>
                <div className="space-y-2">
                  {knowledge.recoveryStages.map((s, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
                      <span className="w-5 h-5 bg-blue-100 text-blue-700 text-xs rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 font-bold">{i + 1}</span>
                      {s}
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Activity size={16} className="text-orange-500" /> Physiotherapy
                </h3>
                <ul className="space-y-1">
                  {knowledge.physiotherapy.map((p, i) => (
                    <li key={i} className="text-sm text-gray-600 dark:text-gray-300 flex items-start gap-2">
                      <span className="text-orange-400 mt-0.5">•</span> {p}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <ShieldAlert size={16} className="text-red-500" /> Prevention Tips
                </h3>
                <ul className="space-y-1">
                  {knowledge.preventionTips.map((p, i) => (
                    <li key={i} className="text-sm text-gray-600 dark:text-gray-300 flex items-start gap-2">
                      <span className="text-red-400 mt-0.5">•</span> {p}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card sm:col-span-2">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Star size={16} className="text-purple-500" /> When to See a Specialist
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{knowledge.whenToSeeSpecialist}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
