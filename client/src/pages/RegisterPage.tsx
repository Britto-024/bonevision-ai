import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import { Bone, Eye, EyeOff, AlertCircle, Check } from 'lucide-react'
import { useAuthStore } from '../store/auth'
import toast from 'react-hot-toast'

interface FormData {
  full_name: string
  email: string
  password: string
  confirmPassword: string
}

const requirements = [
  { test: (p: string) => p.length >= 8, label: 'At least 8 characters' },
  { test: (p: string) => /[A-Z]/.test(p), label: 'One uppercase letter' },
  { test: (p: string) => /[0-9]/.test(p), label: 'One number' },
]

export default function RegisterPage() {
  const { register: authRegister, isLoading } = useAuthStore()
  const navigate = useNavigate()
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [password, setPassword] = useState('')

  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormData>()

  const watchPassword = watch('password', '')

  const onSubmit = async (data: FormData) => {
    setError('')
    try {
      await authRegister(data.email, data.full_name, data.password)
      toast.success('Account created! Welcome to BoneVision AI.')
      navigate('/dashboard')
    } catch (e: any) {
      const msg = e.response?.data?.detail || 'Registration failed. Please try again.'
      setError(typeof msg === 'string' ? msg : 'Registration failed.')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-blue-50 flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl flex items-center justify-center shadow-lg">
              <Bone size={20} className="text-white" />
            </div>
            <span className="font-bold text-xl text-gray-900">BoneVision <span className="text-primary-600">AI</span></span>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Create your account</h1>
          <p className="text-gray-500 text-sm mt-1">Start analyzing X-rays in minutes</p>
        </div>

        <div className="card shadow-xl border-0">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3 rounded-xl mb-5">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">Full name</label>
              <input
                type="text"
                placeholder="Dr. Jane Smith"
                className={`input ${errors.full_name ? 'border-red-300' : ''}`}
                {...register('full_name', { required: 'Full name is required', minLength: { value: 2, message: 'Too short' } })}
              />
              {errors.full_name && <p className="text-red-500 text-xs mt-1">{errors.full_name.message}</p>}
            </div>

            <div>
              <label className="label">Email address</label>
              <input
                type="email"
                placeholder="dr.smith@hospital.com"
                className={`input ${errors.email ? 'border-red-300' : ''}`}
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /\S+@\S+\.\S+/, message: 'Invalid email' },
                })}
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  className={`input pr-10 ${errors.password ? 'border-red-300' : ''}`}
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 8, message: 'Min 8 characters' },
                    onChange: (e) => setPassword(e.target.value),
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Password requirements */}
              {watchPassword && (
                <div className="mt-2 space-y-1">
                  {requirements.map((r) => {
                    const ok = r.test(watchPassword)
                    return (
                      <div key={r.label} className={`flex items-center gap-1.5 text-xs ${ok ? 'text-green-600' : 'text-gray-400'}`}>
                        <Check size={12} className={ok ? 'opacity-100' : 'opacity-30'} />
                        {r.label}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="label">Confirm password</label>
              <input
                type="password"
                placeholder="••••••••"
                className={`input ${errors.confirmPassword ? 'border-red-300' : ''}`}
                {...register('confirmPassword', {
                  required: 'Please confirm your password',
                  validate: (v) => v === watchPassword || 'Passwords do not match',
                })}
              />
              {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword.message}</p>}
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full py-3 mt-2">
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Creating account…
                </span>
              ) : 'Create account'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-600 font-semibold hover:text-primary-700">
              Sign in
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          By creating an account you agree to our Terms of Service and Privacy Policy.
        </p>
      </motion.div>
    </div>
  )
}
