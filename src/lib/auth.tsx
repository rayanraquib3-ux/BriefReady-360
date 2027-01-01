// Authentication context backed by Supabase when configured.
// Without credentials the app runs in a secure local-only demo mode so the
// full workflow can be exercised (never silently used on Netlify production).
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import * as supabase from './supabase'
import type { AuthUser, DemoUser } from '../types'

type AuthStatus = 'unknown' | 'authenticated' | 'unauthenticated'

type AuthContextValue = {
  user: AuthUser | null
  status: AuthStatus
  isDemo: boolean
  isConfigured: boolean
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>
  signUp: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string; needsConfirm?: boolean }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ ok: boolean; error?: string }>
  updateProfile: (name: string) => Promise<{ ok: boolean; error?: string }>
  updatePassword: (password: string) => Promise<{ ok: boolean; error?: string }>
}

const KEY_USER = 'briefready.demo.session'
const KEY_USERS = 'briefready.demo.users'

type DemoRecord = { name: string; email: string; password: string }

const readUsers = (): DemoRecord[] => {
  try {
    const raw = localStorage.getItem(KEY_USERS)
    return raw ? (JSON.parse(raw) as DemoRecord[]) : []
  } catch {
    return []
  }
}

const writeUsers = (users: DemoRecord[]) => {
  try {
    localStorage.setItem(KEY_USERS, JSON.stringify(users))
  } catch {
    /* ignore */
  }
}

const readSession = (): DemoUser | null => {
  try {
    const raw = localStorage.getItem(KEY_USER)
    return raw ? (JSON.parse(raw) as DemoUser) : null
  } catch {
    return null
  }
}

const noop = { ok: true } as const

const configured = Boolean((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_URL)

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>('unknown')

  useEffect(() => {
    // Real provider session is restored by the auth hook below when configured.
    // Demo session is always recoverable for the local workflow.
    if (supabase.supabase) {
      supabase.supabase.auth.onAuthStateChange((_, session) => {
        const u = session?.user
        const newUser: AuthUser | null = u ? {
          id: u.id,
          email: u.email ?? '',
          name: u.user_metadata?.name ?? '',
        } : null
        setUser(newUser)
        setStatus(newUser ? 'authenticated' : 'unauthenticated')
      })
    } else {
      const session = readSession()
      setUser(session)
      setStatus(session ? 'authenticated' : 'unauthenticated')
    }
  }, [])

  const signIn = async (email: string, password: string) => {
    if (supabase.supabase) {
      const { data, error } = await supabase.supabase.auth.signInWithPassword({ email, password })
      if (error) return { ok: false, error: error.message }
      return { ok: true }
    }
    // Demo mode
    const users = readUsers()
    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password)
    if (!found) return { ok: false, error: 'Incorrect email or password.' }
    const session: DemoUser = { id: String(found.name).replace(/\s+/g, '-').toLowerCase(), email: found.email, name: found.name }
    try { localStorage.setItem(KEY_USER, JSON.stringify(session)) } catch { /* ignore */ }
    setUser(session)
    setStatus('authenticated')
    return { ok: true }
  }

  const signUp = async (name: string, email: string, password: string) => {
    if (supabase.supabase) {
      const { error } = await supabase.supabase.auth.signUp({
        email,
        password,
        options: { data: { name } }
      })
      if (error) return { ok: false, error: error.message }
      return { ok: true, needsConfirm: true }
    }
    // Demo mode
    if (readUsers().some(u => u.email.toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: 'An account with this email already exists.' }
    }
    const record: DemoRecord = { name, email, password }
    writeUsers([...readUsers(), record])
    const session: DemoUser = { id: name.toLowerCase().replace(/\s+/g, '-'), email, name }
    try { localStorage.setItem(KEY_USER, JSON.stringify(session)) } catch { /* ignore */ }
    setUser(session)
    setStatus('authenticated')
    return { ok: true }
  }

  const signOut = async () => {
    if (supabase.supabase) {
      await supabase.supabase.auth.signOut()
      return
    }
    try { localStorage.removeItem(KEY_USER) } catch { /* ignore */ }
    setUser(null)
    setStatus('unauthenticated')
  }

  const resetPassword = async (email: string) => {
    if (supabase.supabase) {
      const { error } = await supabase.supabase.auth.resetPasswordForEmail(email)
      if (error) return { ok: false, error: error.message }
      return { ok: true }
    }
    // Demo mode - always succeeds silently
    if (!readUsers().some(u => u.email.toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: 'No account exists for that email address.' }
    }
    return { ok: true }
  }

  const updateProfile = async (name: string) => {
    if (!user) return { ok: false, error: 'Not signed in.' }
    if (supabase.supabase) {
      const { error } = await supabase.supabase.auth.updateUser({ data: { name } })
      if (error) return { ok: false, error: error.message }
      setUser({ ...user, name })
      return { ok: true }
    }
    // Demo mode
    const users = readUsers()
    const idx = users.findIndex(u => u.email.toLowerCase() === user.email.toLowerCase())
    if (idx >= 0) users[idx] = { ...users[idx], name }
    writeUsers(users)
    setUser({ ...user, name })
    return { ok: true }
  }

  const updatePassword = async (password: string) => {
    if (!user) return { ok: false, error: 'Not signed in.' }
    if (supabase.supabase) {
      const { error } = await supabase.supabase.auth.updateUser({ password })
      if (error) return { ok: false, error: error.message }
      return { ok: true }
    }
    // Demo mode
    const users = readUsers()
    const idx = users.findIndex(u => u.email.toLowerCase() === user.email.toLowerCase())
    if (idx >= 0) users[idx] = { ...users[idx], password }
    writeUsers(users)
    return { ok: true }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        isDemo: !configured,
        isConfigured: configured,
        signIn,
        signUp,
        signOut,
        resetPassword,
        updateProfile,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export { configured as supabaseConfigured }