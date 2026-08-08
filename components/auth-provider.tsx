'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'

type User = { name: string; email: string; org?: string }
type StoredUser = User & { password: string }
type AuthResult = { ok: boolean; error?: string }
type AuthContextValue = {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => AuthResult
  register: (data: StoredUser) => AuthResult
  logout: () => void
}

const USERS_KEY = 'sigizi-local-users-v1'
const SESSION_KEY = 'sigizi-local-session-v1'
export const DEMO_ACCOUNT: StoredUser = { name: 'Admin SIGIZI', email: 'admin@sigizi.id', password: 'Admin123!', org: 'SIGIZI Demo' }
const AuthContext = createContext<AuthContextValue | null>(null)

function normalizeEmail(email: string) { return email.trim().toLowerCase() }
function readUsers(): StoredUser[] {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]') as StoredUser[] } catch { return [] }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    try { setUser(JSON.parse(localStorage.getItem(SESSION_KEY) || 'null') as User | null) } catch { setUser(null) }
    setLoading(false)
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    login(email, password) {
      const normalized = normalizeEmail(email)
      const account = [DEMO_ACCOUNT, ...readUsers()].find(item => normalizeEmail(item.email) === normalized)
      if (!account || account.password !== password) return { ok: false, error: 'Email atau password tidak sesuai.' }
      const session = { name: account.name, email: account.email, org: account.org }
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
      setUser(session)
      return { ok: true }
    },
    register(data) {
      const email = normalizeEmail(data.email)
      const users = readUsers()
      if (email === DEMO_ACCOUNT.email || users.some(item => normalizeEmail(item.email) === email)) return { ok: false, error: 'Email sudah terdaftar. Silakan masuk.' }
      const account = { ...data, email, name: data.name.trim(), org: data.org?.trim() }
      localStorage.setItem(USERS_KEY, JSON.stringify([...users, account]))
      const session = { name: account.name, email: account.email, org: account.org }
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
      setUser(session)
      return { ok: true }
    },
    logout() {
      localStorage.removeItem(SESSION_KEY)
      setUser(null)
    },
  }), [loading, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth harus digunakan di dalam AuthProvider')
  return context
}
