import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../utils/api'
import { User } from '../types'

interface AuthState {
  user: User | null
  token: string | null
  isLoading: boolean
  darkMode: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, fullName: string, password: string) => Promise<void>
  logout: () => void
  fetchMe: () => Promise<void>
  updateUser: (user: User) => void
  toggleDarkMode: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,
      darkMode: false,

      login: async (email, password) => {
        set({ isLoading: true })
        try {
          const res = await api.post('/auth/login', { email, password })
          const { access_token } = res.data
          localStorage.setItem('token', access_token)
          set({ token: access_token })
          await get().fetchMe()
        } finally {
          set({ isLoading: false })
        }
      },

      register: async (email, fullName, password) => {
        set({ isLoading: true })
        try {
          const res = await api.post('/auth/register', {
            email,
            full_name: fullName,
            password,
          })
          const { access_token } = res.data
          localStorage.setItem('token', access_token)
          set({ token: access_token })
          await get().fetchMe()
        } finally {
          set({ isLoading: false })
        }
      },

      logout: () => {
        localStorage.removeItem('token')
        set({ user: null, token: null })
      },

      fetchMe: async () => {
        try {
          const res = await api.get('/auth/me')
          set({ user: res.data })
        } catch {
          set({ user: null, token: null })
          localStorage.removeItem('token')
        }
      },

      updateUser: (user) => set({ user }),

      toggleDarkMode: () => {
        const next = !get().darkMode
        set({ darkMode: next })
        document.documentElement.classList.toggle('dark', next)
      },
    }),
    { name: 'bonevision-auth', partialize: (s) => ({ token: s.token, darkMode: s.darkMode }) }
  )
)
