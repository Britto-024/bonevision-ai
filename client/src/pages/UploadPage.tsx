import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Image, X, User, Calendar, ChevronRight, AlertCircle, Loader2 } from 'lucide-react'
import api from '../utils/api'
import toast from 'react-hot-toast'

type Step = 'upload' | 'patient' | 'analyzing'

export default function UploadPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string>('')
  const [patient, setPatient] = useState({ name: '', age: '', gender: '' })
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const f = acceptedFiles[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setError('')
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.tiff'] },
    maxFiles: 1,
    maxSize: 20 * 1024 * 1024,
    onDropRejected: (files) => {
      const err = files[0]?.errors[0]
      if (err?.code === 'file-too-large') setError('File too large. Maximum 20MB.')
      else setError('Invalid file type. Please upload a JPEG, PNG, or TIFF image.')
    },
  })

  const handleAnalyze = async () => {
    if (!file) return
    setStep('analyzing')
    setProgress(0)
    setError('')

    // Simulate progress
    const progressTimer = setInterval(() => {
      setProgress((p) => Math.min(p + Math.random() * 15, 85))
    }, 300)

    try {
      const formData = new FormData()
      formData.append('file', file)
      if (patient.name) formData.append('patient_name', patient.name)
      if (patient.age) formData.append('patient_age', patient.age)
      if (patient.gender) formData.append('patient_gender', patient.gender)

      // Upload
      const uploadRes = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      const scanId = uploadRes.data.id
      setProgress(50)

      // Predict
      await api.post(`/predict/${scanId}`)
      setProgress(95)

      clearInterval(progressTimer)
      setProgress(100)

      setTimeout(() => {
        navigate(`/result/${scanId}`)
        toast.success('Analysis complete!')
      }, 500)
    } catch (e: any) {
      clearInterval(progressTimer)
      setStep('upload')
      const msg = e.response?.data?.detail || 'Analysis failed. Please try again.'
      setError(typeof msg === 'string' ? msg : 'Analysis failed.')
      toast.error('Analysis failed')
    }
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">New Scan</h1>
        <p className="text-gray-500 text-sm mt-1">Upload an X-ray image for AI fracture analysis</p>
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Upload */}
        {step === 'upload' && (
          <motion.div key="upload" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
            <div className="card">
              {!preview ? (
                <div
                  {...getRootProps()}
                  className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200
                    ${isDragActive
                      ? 'border-primary-400 bg-primary-50 scale-[1.01]'
                      : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700/30'
                    }`}
                >
                  <input {...getInputProps()} />
                  <motion.div
                    animate={isDragActive ? { scale: 1.1 } : { scale: 1 }}
                    className="w-16 h-16 bg-primary-50 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  >
                    <Upload size={28} className="text-primary-500" />
                  </motion.div>
                  <p className="font-semibold text-gray-700 dark:text-gray-300 mb-1">
                    {isDragActive ? 'Drop the X-ray here' : 'Drag & drop your X-ray'}
                  </p>
                  <p className="text-sm text-gray-400">or click to browse — JPEG, PNG, TIFF up to 20MB</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-700">
                    <img
                      src={preview}
                      alt="X-ray preview"
                      className="w-full max-h-80 object-contain mx-auto block"
                    />
                    <button
                      onClick={() => { setFile(null); setPreview(''); setError('') }}
                      className="absolute top-3 right-3 w-8 h-8 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center shadow-md hover:bg-red-50"
                    >
                      <X size={14} className="text-gray-600" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                    <Image size={16} className="text-gray-400" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">{file?.name}</p>
                      <p className="text-xs text-gray-400">{(file!.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 bg-red-50 text-red-700 text-sm px-4 py-3 rounded-xl mt-4">
                  <AlertCircle size={16} />
                  {error}
                </div>
              )}

              {file && (
                <button
                  onClick={() => setStep('patient')}
                  className="btn-primary w-full mt-4 flex items-center justify-center gap-2"
                >
                  Continue <ChevronRight size={16} />
                </button>
              )}
            </div>
          </motion.div>
        )}

        {/* Step 2: Patient info */}
        {step === 'patient' && (
          <motion.div key="patient" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <div className="card">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-9 h-9 bg-primary-50 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
                  <User size={18} className="text-primary-600" />
                </div>
                <div>
                  <h2 className="font-semibold text-gray-900 dark:text-white">Patient Information</h2>
                  <p className="text-xs text-gray-400">Optional — for your records</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="label">Patient Name</label>
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    className="input"
                    value={patient.name}
                    onChange={(e) => setPatient({ ...patient, name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Age</label>
                    <input
                      type="number"
                      placeholder="e.g. 45"
                      className="input"
                      min={0}
                      max={150}
                      value={patient.age}
                      onChange={(e) => setPatient({ ...patient, age: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label">Gender</label>
                    <select
                      className="input"
                      value={patient.gender}
                      onChange={(e) => setPatient({ ...patient, gender: e.target.value })}
                    >
                      <option value="">Not specified</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep('upload')} className="btn-secondary flex-1">
                  Back
                </button>
                <button onClick={handleAnalyze} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  Analyze X-Ray <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 3: Analyzing */}
        {step === 'analyzing' && (
          <motion.div key="analyzing" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
            <div className="card text-center py-12">
              <div className="relative w-24 h-24 mx-auto mb-6">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                  className="w-24 h-24 rounded-full border-4 border-primary-100 border-t-primary-500"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 size={32} className="text-primary-500 animate-spin" />
                </div>
              </div>

              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Analyzing X-Ray</h2>
              <p className="text-gray-500 text-sm mb-6">AI is scanning for fracture patterns…</p>

              <div className="max-w-xs mx-auto">
                <div className="flex justify-between text-xs text-gray-500 mb-2">
                  <span>Progress</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-primary-500 to-primary-400 rounded-full"
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              </div>

              <div className="mt-8 space-y-2 text-sm text-gray-400">
                {[
                  { label: 'Image preprocessing', done: progress > 20 },
                  { label: 'Running deep learning model', done: progress > 50 },
                  { label: 'Generating GradCAM heatmap', done: progress > 70 },
                  { label: 'Preparing results', done: progress > 90 },
                ].map((s) => (
                  <div key={s.label} className={`flex items-center justify-center gap-2 transition-colors ${s.done ? 'text-green-600' : ''}`}>
                    <span>{s.done ? '✓' : '○'}</span>
                    <span>{s.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tips */}
      {step === 'upload' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800"
        >
          <p className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-2">📋 Tips for best results</p>
          <ul className="text-xs text-blue-600 dark:text-blue-400 space-y-1">
            <li>• Use high-resolution X-ray images (1024×1024 or larger)</li>
            <li>• Ensure the bone of interest is clearly visible and centered</li>
            <li>• Standard AP and lateral views work best</li>
            <li>• Avoid heavily post-processed or filtered images</li>
          </ul>
        </motion.div>
      )}
    </div>
  )
}
