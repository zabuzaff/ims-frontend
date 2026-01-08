// Utilities
import { defineStore } from 'pinia'
import { apiRequest, getStoredToken, setStoredToken } from '@/services/api'

type User = {
  id: number
  name: string
  email: string
  role?: string
}

type LoginPayload = {
  email: string
  password: string
  remember?: boolean
}

type ApiError = {
  message?: string
  errors?: Record<string, string[]>
}

type ApiEnvelope<T> = {
  success: boolean
  message: string
  data: T
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    initialized: false,
    loading: false,
    errorMessage: '' as string,
    token: getStoredToken() || null,
  }),
  actions: {
    async fetchMe () {
      const response = await apiRequest<ApiEnvelope<{ user: User }>>('/me')
      this.user = response?.data?.user ?? null
      return this.user
    },
    async ensureUser () {
      if (this.user) {
        this.initialized = true
        return this.user
      }
      if (!this.token) {
        this.initialized = true
        return null
      }
      if (this.initialized) {
        try {
          await this.fetchMe()
        } catch {
          this.user = null
        }
        return this.user
      }
      this.initialized = true
      try {
        await this.fetchMe()
      } catch {
        this.user = null
      }
      return this.user
    },
    async login (payload: LoginPayload) {
      this.loading = true
      this.errorMessage = ''
      try {
        const response = await apiRequest<ApiEnvelope<{ user: User; token?: string }>>('/login', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        this.user = response?.data?.user ?? null
        this.token = response?.data?.token ?? null
        setStoredToken(this.token || '')
        this.initialized = true
        return this.user
      } catch (error: unknown) {
        const apiError = (error as { error?: ApiError })?.error
        const message = apiError?.message
        const fieldErrors = apiError?.errors?.email?.[0] ?? apiError?.errors?.password?.[0]
        this.errorMessage = fieldErrors || message || 'Login failed'
        this.user = null
        this.token = null
        setStoredToken('')
        return null
      } finally {
        this.loading = false
      }
    },
    async logout () {
      this.loading = true
      try {
        await apiRequest('/logout', { method: 'POST' })
      } catch {
        // ignore logout failures
      } finally {
        this.user = null
        this.loading = false
        this.initialized = false
        this.token = null
        setStoredToken('')
      }
    },
  },
})
