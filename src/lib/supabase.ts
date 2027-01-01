import { createClient } from '@supabase/supabase-js'
import type { AuthUser, DemoUser } from '../types'

const supabaseUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_URL
const supabaseAnonKey = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_KEY

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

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

export const signIn = async (email: string, password: string) =>
  supabase?.auth.signInWithPassword({ email, password }) ?? demoSignIn(email, password)

export const signUp = async (name: string, email: string, password: string) =>
  supabase?.auth.signUp({ email, password, options: { data: { name } } }) ?? demoSignUp(name, email, password)

export const signOut = async () =>
  supabase?.auth.signOut() ?? demoSignOut()

export const updateProfile = async (name: string) =>
  supabase?.auth.updateUser({ data: { name } }) ?? demoUpdateProfile(name)

export const updatePassword = async (password: string) =>
  supabase?.auth.updateUser({ password }) ?? demoUpdatePassword(password)

export const getUser = async () =>
  supabase?.auth.getUser() ?? Promise.resolve({ data: { user: readSession() } })

export const getSession = async () =>
  supabase?.auth.getSession() ?? Promise.resolve({ data: { session: null } })

export const subscribeAuth = (callback: (user: AuthUser | null) => void) => {
  if (supabase) {
    return supabase.auth.onAuthStateChange((_, session) => {
      callback(session?.user ? {
        id: session.user.id,
        email: session.user.email ?? '',
        name: session.user.user_metadata?.name ?? '',
      } : null)
    })
  }
  return { data: { subscription: { unsubscribe: () => {} } } }
}

/* Demo implementations */
const noop = { ok: true } as const

const demoSignIn = async (email: string, password: string) => {
  const users = readUsers()
  const found = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password)
  if (!found) return { ok: false, error: 'Incorrect email or password.' }
  const session: DemoUser = { id: String(found.name).replace(/\s+/g, '-').toLowerCase(), email: found.email, name: found.name }
  try { localStorage.setItem(KEY_USER, JSON.stringify(session)) } catch { /* ignore */ }
  return noop
}

const demoSignUp = async (name: string, email: string, password: string) => {
  if (readUsers().some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return { ok: false, error: 'An account with this email already exists.' }
  }
  const record: DemoRecord = { name, email, password }
  writeUsers([...readUsers(), record])
  const session: DemoUser = { id: name.toLowerCase().replace(/\s+/g, '-'), email, name }
  try { localStorage.setItem(KEY_USER, JSON.stringify(session)) } catch { /* ignore */ }
  return { ok: true }
}

const demoSignOut = async () => {
  try { localStorage.removeItem(KEY_USER) } catch { /* ignore */ }
}

const demoUpdateProfile = async (name: string) => {
  const users = readUsers()
  const session = readSession()
  if (!session) return { ok: false, error: 'Not signed in.' }
  const idx = users.findIndex(u => u.email.toLowerCase() === session.email.toLowerCase())
  if (idx >= 0) users[idx] = { ...users[idx], name }
  writeUsers(users)
  return { ok: true, data: { name } }
}

const demoUpdatePassword = async (password: string) => {
  const users = readUsers()
  const session = readSession()
  if (!session) return { ok: false, error: 'Not signed in.' }
  const idx = users.findIndex(u => u.email.toLowerCase() === session.email.toLowerCase())
  if (idx >= 0) users[idx] = { ...users[idx], password }
  writeUsers(users)
  return { ok: true }
}

export const resetPasswordSupabase = async (email: string) => {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' }
  const { error } = await supabase.auth.resetPasswordForEmail(email)
  return error ? { ok: false, error: error.message } : { ok: true }
}

export const resetPasswordDemo = (email: string) => {
  if (!readUsers().some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return { ok: false, error: 'No account exists for that email address.' }
  }
  return { ok: true }
}