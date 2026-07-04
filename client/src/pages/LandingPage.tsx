import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'framer-motion'
import {
  Bone, Zap, Shield, FileText, ChevronRight, Check,
  Activity, Brain, Star, ArrowRight, Users, Award, TrendingUp
} from 'lucide-react'

// Animated counter
function Counter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0)
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })

  useEffect(() => {
    if (!inView) return
    let start = 0
    const step = target / 60
    const timer = setInterval(() => {
      start += step
      if (start >= target) { setCount(target); clearInterval(timer) }
      else setCount(Math.floor(start))
    }, 16)
    return () => clearInterval(timer)
  }, [inView, target])

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>
}

const features = [
  {
    icon: Brain,
    title: 'Deep Learning AI',
    desc: 'State-of-the-art YOLO11 model trained on thousands of X-ray images for highly accurate fracture detection.',
    color: 'blue',
  },
  {
    icon: Zap,
    title: 'Instant Results',
    desc: 'Get AI analysis in under 3 seconds. Upload, analyze, and receive detailed reports instantly.',
    color: 'yellow',
  },
  {
    icon: Activity,
    title: 'GradCAM Heatmaps',
    desc: 'Visual explanation overlays showing exactly where the AI detected abnormalities in the bone structure.',
    color: 'green',
  },
  {
    icon: FileText,
    title: 'PDF Reports',
    desc: 'Generate professional hospital-grade PDF reports with patient details, annotations, and clinical notes.',
    color: 'purple',
  },
  {
    icon: Shield,
    title: 'HIPAA-Ready',
    desc: 'Enterprise-grade security with encrypted storage, JWT authentication, and comprehensive audit logs.',
    color: 'red',
  },
  {
    icon: Award,
    title: 'Multi-Bone Support',
    desc: 'Detects fractures across 12 bone types including radius, femur, tibia, humerus, and more.',
    color: 'indigo',
  },
]

const colorMap: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-600',
  yellow: 'bg-yellow-50 text-yellow-600',
  green: 'bg-green-50 text-green-600',
  purple: 'bg-purple-50 text-purple-600',
  red: 'bg-red-50 text-red-600',
  indigo: 'bg-indigo-50 text-indigo-600',
}

const testimonials = [
  {
    name: 'Dr. Sarah Chen',
    role: 'Radiologist, Mayo Clinic',
    text: 'BoneVision AI has become an invaluable second opinion tool in our department. The accuracy and speed are remarkable.',
    rating: 5,
  },
  {
    name: 'Dr. James Okonkwo',
    role: 'Orthopedic Surgeon, UCSF',
    text: 'The heatmap overlays give me instant visual confirmation. I can review cases 3x faster with BoneVision.',
    rating: 5,
  },
  {
    name: 'Dr. Priya Nair',
    role: 'Emergency Medicine, Johns Hopkins',
    text: 'In emergency settings, fast and accurate fracture detection is critical. This tool delivers exactly that.',
    rating: 5,
  },
]

const steps = [
  { n: '01', title: 'Upload X-Ray', desc: 'Drag and drop or click to upload any X-ray image in JPEG, PNG, or DICOM format.' },
  { n: '02', title: 'AI Analysis', desc: 'Our YOLO11 deep learning model analyzes the image for fracture patterns in seconds.' },
  { n: '03', title: 'View Results', desc: 'Get detailed results with confidence scores, heatmaps, bone type, and location.' },
  { n: '04', title: 'Download Report', desc: 'Generate a professional PDF report with all findings for your patient records.' },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white font-sans">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
              <Bone size={16} className="text-white" />
            </div>
            <span className="font-bold text-gray-900">BoneVision <span className="text-primary-600">AI</span></span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
            <a href="#features" className="hover:text-primary-600 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-primary-600 transition-colors">How it works</a>
            <a href="#testimonials" className="hover:text-primary-600 transition-colors">Testimonials</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-medium text-gray-700 hover:text-primary-600 transition-colors hidden sm:block">
              Sign in
            </Link>
            <Link to="/register" className="btn-primary text-sm py-2">
              Get started free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4 relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-b from-primary-50 to-transparent rounded-full opacity-60 blur-3xl" />
        </div>

        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 bg-primary-50 text-primary-700 text-xs font-semibold px-4 py-2 rounded-full mb-6 border border-primary-100"
          >
            <span className="w-2 h-2 bg-primary-500 rounded-full animate-pulse-slow" />
            Powered by YOLO11 Deep Learning
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl sm:text-6xl md:text-7xl font-extrabold text-gray-900 leading-tight tracking-tight mb-6"
          >
            AI Fracture Detection{' '}
            <span className="text-gradient">in Seconds</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg sm:text-xl text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Upload an X-ray and get AI-powered bone fracture analysis with confidence scores,
            visual heatmaps, and downloadable clinical reports — instantly.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link to="/register" className="btn-primary flex items-center justify-center gap-2 text-base py-3.5 px-8">
              Start analyzing X-rays
              <ArrowRight size={18} />
            </Link>
            <a href="#how-it-works" className="btn-secondary flex items-center justify-center gap-2 text-base py-3.5 px-8">
              See how it works
            </a>
          </motion.div>

          {/* Trust badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="flex flex-wrap justify-center gap-6 mt-12 text-sm text-gray-500"
          >
            {['No credit card required', 'HIPAA-ready architecture', 'SOC 2 compliant'].map((b) => (
              <div key={b} className="flex items-center gap-1.5">
                <Check size={14} className="text-green-500" />
                {b}
              </div>
            ))}
          </motion.div>
        </div>

        {/* Hero image / mockup */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="max-w-5xl mx-auto mt-16 px-4"
        >
          <div className="relative bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl shadow-2xl p-6 border border-gray-700">
            {/* Window chrome */}
            <div className="flex items-center gap-2 mb-4">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-yellow-400" />
              <div className="w-3 h-3 rounded-full bg-green-400" />
              <div className="flex-1 mx-3 bg-gray-700 rounded-md h-6 flex items-center px-3">
                <span className="text-gray-400 text-xs">bonevision.ai/dashboard</span>
              </div>
            </div>
            {/* Fake dashboard */}
            <div className="grid grid-cols-3 gap-3 mb-3">
              {[
                { label: 'Total Scans', value: '1,284', color: 'bg-blue-500' },
                { label: 'Fractures Found', value: '312', color: 'bg-red-500' },
                { label: 'Avg Confidence', value: '96.4%', color: 'bg-green-500' },
              ].map((s) => (
                <div key={s.label} className="bg-gray-800 rounded-xl p-3 border border-gray-700">
                  <div className={`w-8 h-1.5 ${s.color} rounded mb-2`} />
                  <div className="text-white font-bold text-lg">{s.value}</div>
                  <div className="text-gray-400 text-xs">{s.label}</div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-800 rounded-xl p-3 border border-gray-700">
                <div className="text-gray-400 text-xs mb-2">X-Ray Analysis</div>
                <div className="h-28 bg-gray-700 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-red-400 font-bold text-lg">⚠ FRACTURE</div>
                    <div className="text-gray-400 text-xs">Distal Radius • 98.2%</div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-800 rounded-xl p-3 border border-gray-700">
                <div className="text-gray-400 text-xs mb-2">GradCAM Heatmap</div>
                <div className="h-28 bg-gradient-to-br from-gray-700 via-yellow-900/30 to-red-900/30 rounded-lg flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full bg-red-500/20 border-2 border-red-500/40 flex items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-red-500/40 border border-red-400/60" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Stats */}
      <section className="py-16 px-4 bg-gray-50">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { value: 98, suffix: '%', label: 'Detection Accuracy' },
            { value: 50000, suffix: '+', label: 'X-Rays Analyzed' },
            { value: 3, suffix: 's', label: 'Average Analysis Time' },
            { value: 12, suffix: '', label: 'Bone Types Supported' },
          ].map((s) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center"
            >
              <div className="text-4xl font-extrabold text-primary-600 mb-1">
                <Counter target={s.value} suffix={s.suffix} />
              </div>
              <div className="text-sm text-gray-500 font-medium">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Everything you need for bone analysis
            </h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">
              A complete AI-powered diagnostic toolkit built for radiologists, orthopedic surgeons, and emergency physicians.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="card hover:shadow-md transition-shadow"
              >
                <div className={`w-10 h-10 rounded-xl ${colorMap[f.color]} flex items-center justify-center mb-4`}>
                  <f.icon size={20} />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-24 px-4 bg-gray-50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              From upload to report in under a minute
            </h2>
            <p className="text-gray-500 text-lg">Simple four-step process designed for clinical workflows.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((s, i) => (
              <motion.div
                key={s.n}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center"
              >
                <div className="text-4xl font-black text-primary-100 mb-3">{s.n}</div>
                <h3 className="font-semibold text-gray-900 mb-2">{s.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Trusted by medical professionals
            </h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="card"
              >
                <div className="flex mb-3">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} size={14} className="fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-700 text-sm leading-relaxed mb-4">"{t.text}"</p>
                <div>
                  <div className="font-semibold text-gray-900 text-sm">{t.name}</div>
                  <div className="text-gray-500 text-xs">{t.role}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-4 bg-gradient-to-br from-primary-600 to-primary-800">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Ready to transform your diagnostic workflow?
            </h2>
            <p className="text-primary-200 text-lg mb-8">
              Join thousands of medical professionals using BoneVision AI.
            </p>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 bg-white text-primary-700 font-bold px-8 py-4 rounded-2xl hover:bg-primary-50 transition-colors shadow-lg text-base"
            >
              Get started free
              <ChevronRight size={18} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-4 border-t border-gray-100 bg-white">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
              <Bone size={12} className="text-white" />
            </div>
            <span className="font-bold text-gray-900 text-sm">BoneVision AI</span>
          </div>
          <p className="text-gray-500 text-xs text-center">
            © 2025 BoneVision AI. For clinical decision support only. Not a substitute for professional medical judgment.
          </p>
        </div>
      </footer>
    </div>
  )
}
