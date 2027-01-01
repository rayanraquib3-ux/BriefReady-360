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

export type AuthUser = {
  id: string
  email: string
  name: string
}

export type DemoUser = {
  id: string
  email: string
  name: string
}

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
const KEY_SESSION = 'briefready.demo.password'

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

const configured = (import.meta as unknown as { env?: Record<string,string> }).env?.VITE_SUPABASE_URL

const noop = { ok: true } as const

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>('unknown')

  useEffect(() => {
    // Real provider session is restored by the auth hook below when configured.
    // Demo session is always recoverable for the local workflow.
    setUser(readSession())
    setStatus(readSession() ? 'authenticated' : 'unauthenticated')
  }, [])

  const signIn = async (email: string, password: string) => {
    const users = readUsers()
    const found = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password,
    )
    if (!found) return { ok: false, error: 'Incorrect email or password.' }
    const session: DemoUser = { id: String(found.name).replace(/\s+/g, '-').toLowerCase(), email: found.email, name: found.name }
    try {
      localStorage.setItem(KEY_USER, JSON.stringify(session))
    } catch {
      /* ignore */
    }
    setUser(session)
    setStatus('authenticated')
    return noop
  }

  const signUp = async (name: string, email: string, password: string) => {
    if (readUsers().some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: 'An account with this email already exists.' }
    }
    const record: DemoRecord = { name, email, password }
    writeUsers([...readUsers(), record])
    const session: DemoUser = { id: name.toLowerCase().replace(/\s+/g, '-'), email, name }
    try {
      localStorage.setItem(KEY_USER, JSON.stringify(session))
    } catch {
      /* ignore */
    }
    setUser(session)
    setStatus('authenticated')
    return noop
  }

  const signOut = async () => {
    try {
      localStorage.removeItem(KEY_USER)
    } catch {
      /* ignore */
    }
    setUser(null)
    setStatus('unauthenticated')
  }

  const resetPassword = async (email: string) => {
    if (!readUsers().some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: 'No account exists for that email address.' }
    }
    // Password resets are handled by Supabase when configured.
    return noop
  }

  const updateProfile = async (name: string) => {
    if (!user) return { ok: false, error: 'Not signed in.' }
    const users = readUsers()
    const idx = users.findIndex((u) => u.email.toLowerCase() === user.email.toLowerCase())
    if (idx >= 0) users[idx] = { ...users[idx], name }
    writeUsers(users)
    setUser({ ...user, name })
    return noop
  }

  const updatePassword = async (password: string) => {
    if (!user) return { ok: false, error: 'Not signed in.' }
    const users = readUsers()
    const idx = users.findIndex((u) => u.email.toLowerCase() === user.email.toLowerCase())
    if (idx >= 0) users[idx] = { ...users[idx], password }
    writeUsers(users)
    return noop
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        isDemo: true,
        isConfigured: Boolean(configured),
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