import { useEffect, useState, useMemo } from 'react'
import { analyse, clarity, type Item } from './analyse'
import { AuthProvider, useAuth } from './lib/auth'
import { ThemeToggle } from './components/ThemeToggle'
import { RecentActivity, QuickActions } from './components/RecentActivity'
import { IntelligentSuggestions } from './components/IntelligentSuggestions'
import { downloadProject } from './lib/export'
import { parseLines, toLines, detectRisks, commercialStats, COMMERCIAL_POINTS, diffText } from './lib/utils'
import type { Project, Settings, Version, ScopeBlock, Handover, Activity, ExportFormat } from './types'
import {
  BarChart3, CheckCircle, Clock, Copy, Download, FileText, LayoutDashboard,
  ListOrdered, LogOut, Plus, Search, Settings as SettingsIcon, ShieldCheck,
  Trash2, User, HelpCircle, Info, Menu, X, ChevronRight, BookOpen
} from 'lucide-react'
import { clsx } from 'clsx'

const SETTINGS_KEY = 'br_settings'
const DEFAULT_SETTINGS: Settings = {
  defaultName: 'Untitled Project',
  exportPriorities: true,
  includeQuestions: true,
  theme: 'system',
  accentColor: 'orange'
}

const readSettings = (): Settings => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

const persist = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* ignore */ }
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  )
}

function Shell() {
  const { status } = useAuth()
  if (status === 'unknown') return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div></div>
  if (status === 'unauthenticated') return <AuthScreen />
  return <MainLayout />
}

/* ---------- Auth Screen ---------- */
function AuthScreen() {
  const { signIn, signUp, resetPassword } = useAuth()
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [terms, setTerms] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setNotice(''); setBusy(true)
    try {
      if (mode === 'login') {
        const r = await signIn(email, password)
        if (!r.ok) setError(r.error || 'Login failed.')
      } else if (mode === 'register') {
        if (password !== confirm) { setError('Passwords do not match.'); return }
        if (!terms) { setError('You must accept the terms and conditions.'); return }
        const r = await signUp(name, email, password)
        if (!r.ok) setError(r.error || 'Registration failed.')
        else if (r.needsConfirm) setNotice('Account created! Please check your email to confirm.')
      } else {
        const r = await resetPassword(email)
        if (!r.ok) setError(r.error || 'Reset failed.')
        else setNotice('If an account exists, a password reset link has been sent.')
      }
    } finally { setBusy(false) }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f1f3d] via-[#17233c] to-[#1e3a5f] flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <nav className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/10 backdrop-blur border border-white/15">
              <span className="text-lg font-bold text-white">B</span>
            </div>
            <span className="text-white font-semibold tracking-tight">BriefReady 360</span>
          </div>
          <ThemeToggle />
        </nav>
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-white tracking-tight">Scope auditing, minus the guesswork.</h1>
          <p className="text-white/70 mt-1 text-sm">Turn a vague client message into a clean brief and a short list of questions.</p>
        </div>
        <form onSubmit={submit} className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 space-y-5">
          <div className="flex rounded-xl bg-slate-100 dark:bg-slate-700 p-1 gap-1 mb-2">
            <button type="button" onClick={() => setMode('login')} className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${mode === 'login' ? 'bg-white dark:bg-slate-600 text-[#0f1f3d] dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-300 hover:text-[#0f1f3d]'}`}>Login</button>
            <button type="button" onClick={() => setMode('register')} className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${mode === 'register' ? 'bg-white dark:bg-slate-600 text-[#0f1f3d] dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-300 hover:text-[#0f1f3d]'}`}>Register</button>
          </div>
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Full name</label>
              <input value={name} onChange={e => setName(e.target.value)} required className="w-full rounded-lg border border-slate-200 dark:border-slate-600 px-3.5 py-2.5 text-sm dark:bg-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email address</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full rounded-lg border border-slate-200 dark:border-slate-600 px-3.5 py-2.5 text-sm dark:bg-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
          </div>
          {mode !== 'reset' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Password</label>
              <div className="flex gap-2">
                <input type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required className="flex-1 rounded-lg border border-slate-200 dark:border-slate-600 px-3.5 py-2.5 text-sm dark:bg-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
                <button type="button" onClick={() => setShow(s => !s)} className="rounded-lg border border-slate-200 dark:border-slate-600 px-3 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition">{show ? 'Hide' : 'Show'}</button>
              </div>
            </div>
          )}
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Confirm password</label>
              <input type={show ? 'text' : 'password'} value={confirm} onChange={e => setConfirm(e.target.value)} required className="w-full rounded-lg border border-slate-200 dark:border-slate-600 px-3.5 py-2.5 text-sm dark:bg-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
            </div>
          )}
          {mode === 'login' && (
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} className="rounded" /> Remember me
            </label>
          )}
          {mode === 'register' && (
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} className="rounded" /> I accept the terms and conditions
            </label>
          )}
          {error && <p className="text-rose-600 text-sm">{error}</p>}
          {notice && <p className="text-emerald-600 text-sm">{notice}</p>}
          <button disabled={busy} className="w-full rounded-lg bg-[#e8743b] hover:bg-[#d9652c] px-4 py-2.5 text-white font-medium text-sm shadow-sm transition disabled:opacity-50">
            {busy ? 'Please wait…' : mode === 'login' ? 'Login' : mode === 'register' ? 'Create Account' : 'Send Reset Link'}
          </button>
          <div className="text-sm text-center space-y-1.5 pt-1">
            {mode === 'login' && (
              <>
                <button type="button" onClick={() => setMode('reset')} className="text-[#17233c] dark:text-slate-300 hover:underline">Forgot password?</button>
                <div className="text-slate-500">Don't have an account? <button type="button" onClick={() => setMode('register')} className="text-[#e8743b] font-medium hover:underline">Create one</button></div>
              </>
            )}
            {mode === 'register' && <button type="button" onClick={() => setMode('login')} className="text-[#17233c] dark:text-slate-300 hover:underline">Back to login</button>}
            {mode === 'reset' && <button type="button" onClick={() => setMode('login')} className="text-[#17233c] dark:text-slate-300 hover:underline">Back to login</button>}
          </div>
        </form>
      </div>
    </div>
  )
}

/* ---------- Main Layout & Navigation ---------- */
function MainLayout() {
  const { user, signOut } = useAuth()
  const [screen, setScreen] = useState('dashboard')
  const [projects, setProjects] = useState<Project[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [settings, setSettings] = useState<Settings>(readSettings)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [boot, setBoot] = useState<{ id: number; text: string; name: string } | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    try {
      const rawProjects = localStorage.getItem('projects')
      if (rawProjects) setProjects(JSON.parse(rawProjects))
      const rawActivities = localStorage.getItem('activities')
      if (rawActivities) setActivities(JSON.parse(rawActivities))
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { persist(SETTINGS_KEY, settings) }, [settings])

  const logActivity = (type: Activity['type'], details?: Record<string, unknown>) => {
    const newActivity: Activity = {
      id: Date.now().toString(),
      type,
      timestamp: new Date().toISOString(),
      details,
    }
    const nextActivities = [newActivity, ...activities].slice(0, 50)
    setActivities(nextActivities)
    persist('activities', nextActivities)
  }

  const saveProject = (p: Project) => {
    const isNew = !projects.some(x => x.id === p.id)
    const next = [p, ...projects.filter(x => x.id !== p.id)]
    setProjects(next)
    persist('projects', next)
    logActivity(isNew ? 'project_created' : 'project_updated', { projectId: p.id, projectName: p.name })
  }

  const deleteProject = (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return
    const next = projects.filter(p => p.id !== id)
    setProjects(next)
    persist('projects', next)
    if (activeId === id) { setActiveId(null); setBoot(null) }
    logActivity('project_updated', { action: 'deleted', projectName: name })
  }

  const clearProjects = (draftOnly: boolean) => {
    const list = projects.filter(p => draftOnly ? p.draft : !p.draft)
    if (!list.length) return
    const label = draftOnly ? 'drafts' : 'saved projects'
    if (!window.confirm(`Delete all ${list.length} ${label}? This cannot be undone.`)) return
    const next = projects.filter(p => draftOnly ? !p.draft : p.draft)
    setProjects(next)
    persist('projects', next)
    if (activeId && list.some(p => p.id === activeId)) { setActiveId(null); setBoot(null) }
  }

  const clearAllData = () => {
    setProjects([]); setActivities([]); setSettings(DEFAULT_SETTINGS)
    setActiveId(null); setBoot(null)
    setScreen('dashboard')
    try {
      localStorage.removeItem('projects')
      localStorage.removeItem('activities')
    } catch { /* ignore */ }
  }

  const startNew = () => { setActiveId(null); setBoot(null); setScreen('new'); setSidebarOpen(false) }
  const openProject = (p: Project) => { setActiveId(p.id); setBoot(null); setScreen('new'); setSidebarOpen(false) }
  const useTemplate = (t: { id: string; name: string; sample: string }) => {
    setActiveId(null)
    setBoot({ id: Date.now(), text: t.sample, name: t.name })
    setScreen('new')
    setSidebarOpen(false)
  }

  const navItems = [
    { k: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { k: 'new', label: 'Scope Audit', icon: <Plus className="h-4 w-4" /> },
    { k: 'drafts', label: 'My Drafts', icon: <FileText className="h-4 w-4" /> },
    { k: 'saved', label: 'Saved Projects', icon: <ShieldCheck className="h-4 w-4" /> },
    { k: 'templates', label: 'Templates', icon: <BookOpen className="h-4 w-4" /> },
    { k: 'settings', label: 'Settings', icon: <SettingsIcon className="h-4 w-4" /> },
    { k: 'help', label: 'Help / Docs', icon: <HelpCircle className="h-4 w-4" /> },
    { k: 'about', label: 'About Us', icon: <Info className="h-4 w-4" /> },
  ]

  const activeProject = activeId ? projects.find(p => p.id === activeId) ?? null : null
  const workspaceKey = `${activeId ?? 'new'}:${boot?.id ?? 'new'}`

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={clsx(
        'fixed inset-y-0 left-0 z-50 w-64 bg-[#0f1f3d] text-white p-5 flex flex-col transition-transform duration-300 md:translate-x-0 md:static',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-[#e8743b] flex items-center justify-center font-bold">B</div>
            <span className="font-semibold tracking-tight">BriefReady 360</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden text-white/70 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 flex-1 overflow-y-auto">
          {navItems.map(n => (
            <button
              key={n.k}
              onClick={() => n.k === 'new' ? startNew() : setScreen(n.k)}
              className={clsx(
                'flex items-center gap-3 w-full text-left px-3 py-2.5 rounded-lg text-sm transition',
                screen === n.k ? 'bg-white/10 text-white font-medium' : 'text-white/70 hover:bg-white/5 hover:text-white'
              )}
            >
              {n.icon}
              {n.label}
            </button>
          ))}
        </nav>

        <div className="pt-4 border-t border-white/10 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{user?.name || 'User'}</p>
            <p className="text-xs text-white/50 truncate">{user?.email}</p>
          </div>
          <button
            onClick={() => { signOut(); logActivity('logout') }}
            title="Logout"
            className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/5 transition"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-auto">
        <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-6 py-4 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-xl font-semibold text-[#0f1f3d] dark:text-white tracking-tight">
                {navItems.find(n => n.k === screen)?.label}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Welcome back, {user?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
          </div>
        </header>

        <div className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
          {screen === 'dashboard' && <Overview projects={projects} activities={activities} onNew={startNew} onOpen={openProject} onBrowseTemplates={() => setScreen('templates')} onSettings={() => setScreen('settings')} />}
          {screen === 'new' && (
            <AuditWorkspace
              key={workspaceKey}
              initial={activeProject}
              bootstrap={boot}
              defaultName={settings.defaultName}
              exportOpts={{ priorities: settings.exportPriorities, questions: settings.includeQuestions }}
              onSave={saveProject}
              onBack={() => setScreen('dashboard')}
              logActivity={logActivity}
            />
          )}
          {screen === 'drafts' && (
            <ProjectList
              projects={projects.filter(p => p.draft)}
              onOpen={openProject}
              onDelete={deleteProject}
              onClearAll={() => clearProjects(true)}
              emptyText="No drafts yet. Run an audit, then choose Save Draft."
            />
          )}
          {screen === 'saved' && (
            <ProjectList
              projects={projects.filter(p => !p.draft)}
              onOpen={openProject}
              onDelete={deleteProject}
              onClearAll={() => clearProjects(false)}
              emptyText="No saved projects yet. Finish an audit and choose Save Project."
            />
          )}
          {screen === 'templates' && <Templates onUse={useTemplate} />}
          {screen === 'settings' && <SettingsView settings={settings} setSettings={setSettings} projects={projects} onClearAllData={clearAllData} />}
          {screen === 'help' && <Help />}
          {screen === 'about' && <About />}
        </div>
      </main>
    </div>
  )
}

/* ---------- Dashboard Overview ---------- */
function Overview({ projects, activities, onNew, onOpen, onBrowseTemplates, onSettings }: { projects: Project[]; activities: Activity[]; onNew: () => void; onOpen: (p: Project) => void; onBrowseTemplates: () => void; onSettings: () => void }) {
  const completed = projects.filter(p => !p.draft).length
  const drafts = projects.filter(p => p.draft).length
  const pending = projects.filter(p => (p.items || []).some(i => i.status !== 'Confirmed')).length
  const avg = projects.length ? Math.round(projects.reduce((s, p) => s + (p.score || 0), 0) / projects.length) : 0

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Completed Audits" value={completed} icon={<ShieldCheck className="h-5 w-5 text-emerald-600" />} />
        <Stat label="Saved Drafts" value={drafts} icon={<FileText className="h-5 w-5 text-amber-600" />} />
        <Stat label="Pending Decisions" value={pending} icon={<Clock className="h-5 w-5 text-blue-600" />} />
        <Stat label="Avg Clarity Score" value={`${avg}%`} icon={<BarChart3 className="h-5 w-5 text-indigo-600" />} />
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex-1 space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-[#0f1f3d] dark:text-white">Start a New Scope Audit</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Transform vague client messages into structured briefs instantly.</p>
            </div>
            <button onClick={onNew} className="rounded-lg bg-[#e8743b] hover:bg-[#d9652c] px-5 py-2.5 text-white font-medium text-sm shadow-sm transition flex items-center gap-2">
              <Plus className="h-4 w-4" /> New Audit
            </button>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
            <h3 className="font-semibold text-[#0f1f3d] dark:text-white mb-4">Recent Projects</h3>
            {projects.length === 0 ? (
              <p className="text-slate-400 text-sm py-8 text-center">No projects yet. Create your first audit to get started.</p>
            ) : (
              <div className="space-y-3">
                {projects.slice(0, 5).map(p => (
                  <div key={p.id} onClick={() => onOpen(p)} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer transition">
                    <div>
                      <h4 className="font-medium text-sm text-[#0f1f3d] dark:text-white">{p.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{p.draft ? 'Draft' : 'Completed'} • {new Date(p.updated).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={clsx(
                        'px-2.5 py-1 rounded-full text-xs font-medium',
                        p.score >= 80 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' :
                        p.score >= 50 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' :
                        'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                      )}>
                        {p.score}% clarity
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="w-full md:w-80 space-y-6">
          <QuickActions
            projects={projects}
            onNewAudit={onNew}
            onOpenProject={onOpen}
            onBrowseTemplates={onBrowseTemplates}
            onSettings={onSettings}
          />
          <RecentActivity projects={projects} activities={activities} onClearActivities={() => {}} />
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-2xl font-bold text-[#0f1f3d] dark:text-white">{value}</span>
        {icon}
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-wide font-medium">{label}</p>
    </div>
  )
}

/* ---------- Project List Component ---------- */
function ProjectList({ projects, onOpen, onDelete, onClearAll, emptyText }: { projects: Project[]; onOpen: (p: Project) => void; onDelete: (id: string, name: string) => void; onClearAll: () => void; emptyText: string }) {
  const [q, setQ] = useState('')
  const filtered = projects.filter(p => (p.name || '').toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Search projects…"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 pl-10 pr-3.5 py-2.5 text-sm dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition"
          />
        </div>
        <button
          onClick={onClearAll}
          disabled={filtered.length === 0}
          className="rounded-lg border border-rose-200 px-3.5 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 transition disabled:opacity-40"
        >
          Clear all
        </button>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">{filtered.length} project{filtered.length === 1 ? '' : 's'}</p>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 p-12 text-center text-sm text-slate-500 dark:text-slate-400">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(p => (
            <div key={p.id} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 flex items-center justify-between gap-4 shadow-sm hover:border-[#e8743b]/40 transition">
              <div className="min-w-0 flex-1">
                <div className="font-medium text-[#0f1f3d] dark:text-white truncate">{p.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
                  <span className={clsx(
                    'px-2 py-0.5 rounded text-xs font-medium',
                    p.score >= 80 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' :
                    p.score >= 50 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' :
                    'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                  )}>
                    {p.score}% clarity
                  </span>
                  <span>•</span>
                  <span>{p.draft ? 'Draft' : 'Saved'}</span>
                  <span>•</span>
                  <span>{new Date(p.updated).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => downloadProject(p, 'markdown')}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                  title="Download Markdown"
                >
                  <Download className="h-4 w-4" />
                </button>
                <button
                  onClick={() => onOpen(p)}
                  className="rounded-lg bg-[#0f1f3d] dark:bg-slate-700 hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition"
                >
                  Open
                </button>
                <button
                  onClick={() => onDelete(p.id, p.name)}
                  title="Delete"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------- Templates View ---------- */
const TEMPLATES = [
  {
    id: 'shopify',
    name: 'Shopify storefront',
    desc: 'E-commerce store with products, payments, shipping and a clean brand look.',
    sample: 'Hi! I need a Shopify store for my candle brand, clean, modern look. UPI/card/COD checkout. Need it live before Diwali. I will provide photos and descriptions. Client will pay for domain, hosting and paid apps. Shipping integration with Delhivery, pan-India. GST invoices required. Budget ₹45,000. 40 products and 3 variants each.',
  },
  {
    id: 'wordpress',
    name: 'WordPress website',
    desc: 'Marketing site with blog, contact forms and basic on-page SEO.',
    sample: 'I need a WordPress site for my physiotherapy clinic. Six pages, online booking form, and a blog I can update myself. Roughly four weeks if that works. Client provides content and images. Client pays for domain, hosting and paid plugins. Budget ₹25,000. Clean, modern design aesthetic.',
  },
  {
    id: 'branding',
    name: 'Logo & brand identity',
    desc: 'Logo, colour palette, typography and a simple usage guide.',
    sample: 'We are a new coffee subscription brand. I need a logo, two typeface choices, brand colours, and a one-page guide my printer can follow. Client provides the brief and references. Client pays for any paid fonts. Budget ₹15,000. Deliverables by 15th November.',
  },
  {
    id: 'mobile',
    name: 'Mobile app (iOS / Android)',
    desc: 'Cross-platform app with login, notifications and a simple dashboard.',
    sample: 'My fitness studio wants a phone app so members can book classes and pay. It needs to work on both iPhones and Android. What would that take in time and cost? Client will provide content. Client pays for hosting and store fees. Budget ₹1,50,000. Launch by 1st December. Clean, premium design.',
  },
  {
    id: 'landing',
    name: 'Landing page',
    desc: 'Single high-converting page with hero, features, form and analytics.',
    sample: 'I need a landing page for a webinar signup. Headline, three benefit blocks, a short form, and it should load fast on mobile. Live in ten days. Client provides copy and images. Client pays for domain and hosting. Budget ₹12,000. Clean, modern look.',
  },
  {
    id: 'integrations',
    name: 'API integration / automation',
    desc: 'Connect two tools and move data between them on a schedule.',
    sample: 'Our spreadsheet and CRM are out of sync. I want leads from the website form to appear in the CRM automatically, twice a day. No custom code if possible. Client provides API keys. Client pays for any tool subscriptions. Budget ₹8,000. Done in two weeks.',
  },
]

function Templates({ onUse }: { onUse: (t: { id: string; name: string; sample: string }) => void }) {
  return (
    <div className="max-w-5xl space-y-4">
      <p className="text-sm text-slate-500 dark:text-slate-400">Start from a proven scope-audit checklist for common client requests. Pick one and we'll load a sample message you can edit.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map(t => (
          <div key={t.id} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="font-semibold text-[#0f1f3d] dark:text-white">{t.name}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t.desc}</p>
            </div>
            <button onClick={() => onUse(t)} className="mt-4 rounded-lg bg-[#0f1f3d] dark:bg-slate-700 hover:bg-[#1a3255] px-3.5 py-2 text-white text-sm font-medium transition">Use template</button>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- Settings View ---------- */
function SettingsView({ settings, setSettings, projects, onClearAllData }: { settings: Settings; setSettings: React.Dispatch<React.SetStateAction<Settings>>; projects: Project[]; onClearAllData: () => void }) {
  const { user, updateProfile, updatePassword } = useAuth()
  const [name, setName] = useState(user?.name || '')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const update = (patch: Partial<Settings>) => setSettings(s => ({ ...s, ...patch }))

  const saveProfile = async () => {
    setError(''); setNote('')
    if (!name.trim()) { setError('Name cannot be empty.'); return }
    const r = await updateProfile(name.trim())
    if (r.ok) setNote('Profile updated.')
    else setError(r.error || 'Could not update profile.')
  }

  const changePassword = async () => {
    setError(''); setNote('')
    if (pw.length < 6) { setError('Password must be at least 6 characters.'); return }
    if (pw !== pw2) { setError('Passwords do not match.'); return }
    const r = await updatePassword(pw)
    if (r.ok) { setPw(''); setPw2(''); setNote('Password updated.') }
    else setError(r.error || 'Could not update password.')
  }

  const exportAll = () => {
    const content = JSON.stringify({ exported: new Date().toISOString(), settings, projects }, null, 2)
    const blob = new Blob([content], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'briefready-data.json'
    a.click()
    URL.revokeObjectURL(url)
    setNote('Data export downloaded.')
  }

  const wipe = () => {
    if (!window.confirm('Delete all projects, drafts and settings? This cannot be undone.')) return
    onClearAllData()
    setNote('All local data deleted.')
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-sm space-y-4">
        <h3 className="font-semibold text-[#0f1f3d] dark:text-white">Profile</h3>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Full name</label>
          <input value={name} onChange={e => setName(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm dark:bg-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email</label>
          <input value={user?.email || ''} disabled className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 px-3.5 py-2.5 text-sm text-slate-500 dark:text-slate-400" />
        </div>
        <div className="flex items-center gap-3">
          <button onClick={saveProfile} className="rounded-lg bg-[#0f1f3d] dark:bg-slate-700 hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition">Save profile</button>
          {note && <span className="text-sm text-emerald-600">{note}</span>}
          {error && <span className="text-sm text-rose-600">{error}</span>}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-sm space-y-4">
        <h3 className="font-semibold text-[#0f1f3d] dark:text-white">Password</h3>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">New password</label>
          <input type="password" value={pw} onChange={e => setPw(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm dark:bg-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Confirm new password</label>
          <input type="password" value={pw2} onChange={e => setPw2(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm dark:bg-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
        </div>
        <div className="flex items-center gap-3">
          <button onClick={changePassword} className="rounded-lg bg-[#0f1f3d] dark:bg-slate-700 hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition">Update password</button>
          {note && <span className="text-sm text-emerald-600">{note}</span>}
          {error && <span className="text-sm text-rose-600">{error}</span>}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-sm space-y-4">
        <h3 className="font-semibold text-[#0f1f3d] dark:text-white">Preferences</h3>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Default project name</label>
          <input value={settings.defaultName} onChange={e => update({ defaultName: e.target.value })} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm dark:bg-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">Used when you start a new audit without a template.</p>
        </div>
        <label className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={settings.exportPriorities} onChange={e => update({ exportPriorities: e.target.checked })} className="mt-0.5 rounded" />
          <span>Include priority markers (P1, P2…) in the exported brief</span>
        </label>
        <label className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={settings.includeQuestions} onChange={e => update({ includeQuestions: e.target.checked })} className="mt-0.5 rounded" />
          <span>Include the questions-for-client section in the exported brief</span>
        </label>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-sm space-y-4">
        <h3 className="font-semibold text-[#0f1f3d] dark:text-white">Data</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">You have {projects.length} project{projects.length === 1 ? '' : 's'} saved in this browser.</p>
        <div className="flex flex-wrap gap-3">
          <button onClick={exportAll} className="rounded-lg bg-[#0f1f3d] dark:bg-slate-700 hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition">Export all data (JSON)</button>
          <button onClick={wipe} className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition">Delete all data</button>
        </div>
      </div>
    </div>
  )
}

function Help() {
  const faqs = [
    ['What does the scope audit do?', 'It reads your client message, flags what is confirmed, unclear or missing, and gives you a prioritized question list plus a draft project brief.'],
    ['What do the statuses mean?', 'Confirmed means the brief stated it. Unclear means it was mentioned but needs detail. Missing means it was never mentioned and likely needs asking.'],
    ['How do I save work?', 'Use Save Draft to keep an unfinished audit, or Save Project once you are happy with it. Both appear under My Drafts or Saved Projects.'],
    ['Can I edit a saved project?', 'Open it from My Drafts or Saved Projects. It loads into the editor with everything intact; save again to overwrite it.'],
    ['How do exports work?', 'Use Copy Brief, Download Markdown, PDF, or DOCX from the brief panel. Your settings control whether priorities and questions are included.'],
    ['Is my data private?', 'In demo mode everything stays in your browser. With Supabase connected, projects are tied to your signed-in account.'],
  ]
  return (
    <div className="max-w-3xl space-y-3">
      {faqs.map(([q, a]) => (
        <details key={q} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm">
          <summary className="font-medium text-[#0f1f3d] dark:text-white cursor-pointer">{q}</summary>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">{a}</p>
        </details>
      ))}
    </div>
  )
}

function About() {
  return (
    <div className="max-w-3xl space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-sm space-y-4">
        <h3 className="text-lg font-semibold text-[#0f1f3d] dark:text-white">About BriefReady 360</h3>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          BriefReady 360 is a scope-auditing tool built for freelancers. Paste a vague client message and it flags what is confirmed,
          unclear or missing, gives a prioritized question list, and produces a clean project brief — so you stop guessing and start quoting.
        </p>
      </div>
    </div>
  )
}

/* ---------- Audit Workspace ---------- */
function AuditWorkspace({ initial, bootstrap, defaultName, exportOpts, onSave, onBack, logActivity }: { initial: Project | null; bootstrap: { id: number; text: string; name: string } | null; defaultName: string; exportOpts: { priorities: boolean; questions: boolean }; onSave: (p: Project) => void; onBack: () => void; logActivity: (type: Activity['type'], details?: Record<string, unknown>) => void }) {
  const [text, setText] = useState(initial?.text || bootstrap?.text || '')
  const [items, setItems] = useState<Item[]>(initial?.items || [])
  const [asked, setAsked] = useState<string[]>(initial?.asked || [])
  const [brief, setBrief] = useState(initial?.brief || (initial?.items?.length ? draft(initial.items, initial.asked || [], exportOpts) : ''))
  const [active, setActive] = useState<Item | undefined>()
  const [name, setName] = useState(initial?.name || bootstrap?.name || defaultName || 'Untitled Project')
  const [checklist, setChecklist] = useState<Record<string, boolean>>(initial?.checklist || {})
  const [matrix, setMatrix] = useState<Record<string, string>>(initial?.matrix || {})
  const [scope, setScope] = useState<ScopeBlock>(initial?.scope || { inScope: [], outOfScope: [], assumptions: [] })
  const [handover, setHandover] = useState<Handover>(initial?.handover || { acceptance: [], clientProvides: [] })
  const [note, setNote] = useState('')
  const [projectId, setProjectId] = useState<string | null>(initial?.id ?? null)
  const [versions, setVersions] = useState<Version[]>(initial?.versions || [])
  const [showDiff, setShowDiff] = useState(false)

  const opts = { priorities: exportOpts?.priorities !== false, questions: exportOpts?.questions !== false }

  const run = () => {
    const result = analyse(text)
    const top = result.filter(i => i.status !== 'Confirmed').sort((a, b) => a.priority - b.priority).slice(0, 6).map(i => i.question)
    setItems(result); setAsked(top); setBrief(draft(result, top, opts)); setActive(undefined)
    logActivity('project_updated', { action: 'analysed', projectName: name })
  }

  const toggleQ = (q: string) => {
    const next = asked.includes(q) ? asked.filter(x => x !== q) : [...asked, q]
    setAsked(next); setBrief(draft(items, next, opts))
  }

  const save = (draftFlag: boolean) => {
    const id = projectId ?? Date.now().toString()
    setProjectId(id)
    const projectData: Project = {
      id, name, text, items, asked, brief, checklist, matrix, scope, handover, versions,
      score: clarity(items), draft: draftFlag, updated: new Date().toISOString()
    }
    onSave(projectData)
    setNote(draftFlag ? 'Saved as draft.' : 'Saved project.')
  }

  const handleApplySuggestion = (type: string) => {
    setNote(`Applied suggestion: ${type}`)
    // Perform intelligent enhancement
    if (type === 'fill_missing') {
      const result = analyse(text)
      setItems(result)
    } else if (type === 'ready_to_share') {
      save(false)
    }
  }

  const at = active?.quote ? text.indexOf(active.quote) : -1

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold text-[#0f1f3d] dark:text-white tracking-tight">
          {initial ? 'Edit Scope Audit' : bootstrap ? 'Scope Audit — Template' : 'Scope Audit'}
        </h2>
        <button onClick={onBack} className="text-sm text-slate-500 hover:text-[#0f1f3d] dark:hover:text-white transition">← Back</button>
      </div>

      <input
        value={name}
        onChange={e => setName(e.target.value)}
        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition"
        placeholder="Project name"
      />

      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-sm">
        <label className="font-medium text-[#0f1f3d] dark:text-white text-sm">Client message</label>
        <textarea
          rows={6}
          value={text}
          onChange={e => setText(e.target.value)}
          className="my-3 w-full rounded-lg border border-slate-200 dark:border-slate-700 p-3.5 text-sm dark:bg-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition resize-y"
        />
        <div className="text-xs text-slate-400 mb-3">{text.length} characters</div>
        <div className="flex gap-3 flex-wrap">
          <button
            disabled={!text.trim()}
            onClick={run}
            className="rounded-lg bg-[#e8743b] hover:bg-[#d9652c] px-4 py-2 text-white text-sm font-medium shadow-sm transition disabled:opacity-40"
          >
            Analyse Request
          </button>
          <button
            onClick={() => setText('Hi! I need a Shopify store for my candle brand, clean, modern look. UPI/card/COD checkout. Need it live before Diwali.')}
            className="text-sm text-[#17233c] dark:text-slate-300 hover:underline"
          >
            Use sample
          </button>
          <button onClick={() => setText('')} className="text-sm text-slate-500 hover:underline">Clear</button>
        </div>
      </div>

      <IntelligentSuggestions items={items} text={text} onApplySuggestion={handleApplySuggestion} />

      {items.length > 0 && (
        <>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-[#0f1f3d] dark:text-white">Scope check: {clarity(items)}% clear</h3>
            <p className="my-3 whitespace-pre-wrap rounded-lg bg-slate-50 dark:bg-slate-700/50 p-4 text-sm text-slate-700 dark:text-slate-300">
              {at < 0 ? text : <>{text.slice(0, at)}<mark className="bg-amber-200 text-slate-900 rounded px-0.5">{active!.quote}</mark>{text.slice(at + active!.quote!.length)}</>}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {items.map(i => (
                <button
                  key={i.label}
                  onClick={() => setActive(i)}
                  className={clsx(
                    'border-l-4 p-4 text-left rounded-r-lg transition hover:shadow-sm',
                    i.status === 'Confirmed' ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/20' :
                    i.status === 'Unclear' ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/20' :
                    'border-rose-500 bg-rose-50/60 dark:bg-rose-950/20'
                  )}
                >
                  <div className="font-medium text-[#0f1f3d] dark:text-white text-sm">{i.label} <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">· {i.status}</span></div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 italic">{i.quote ? `“${i.quote}”` : 'Not mentioned'}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-[#0f1f3d] dark:text-white mb-3">Questions to ask</h3>
            {items.filter(i => i.status !== 'Confirmed').sort((a, b) => a.priority - b.priority).map(i => (
              <label key={i.label} className="flex gap-3 py-1.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={asked.includes(i.question)} onChange={() => toggleQ(i.question)} className="mt-0.5 rounded" />
                <span>{i.question} <small className="text-slate-400">(P{i.priority})</small></span>
              </label>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-[#0f1f3d] dark:text-white mb-3">Project brief</h3>
            <textarea
              rows={16}
              value={brief}
              onChange={e => setBrief(e.target.value)}
              className="my-3 w-full rounded-lg border border-slate-200 dark:border-slate-700 p-3.5 text-sm dark:bg-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition resize-y"
            />
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={() => navigator.clipboard.writeText(brief).then(() => setNote('Copied brief'))}
                className="rounded-lg bg-[#0f1f3d] dark:bg-slate-700 hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition"
              >
                Copy Brief
              </button>
              <button
                onClick={() => downloadProject({
                  id: projectId || 'temp', name, text, items, asked, brief, checklist, matrix, scope, handover, versions,
                  score: clarity(items), draft: true, updated: new Date().toISOString()
                }, 'markdown')}
                className="rounded-lg bg-[#0f1f3d] dark:bg-slate-700 hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition"
              >
                Download Markdown
              </button>
              <button
                onClick={() => downloadProject({
                  id: projectId || 'temp', name, text, items, asked, brief, checklist, matrix, scope, handover, versions,
                  score: clarity(items), draft: true, updated: new Date().toISOString()
                }, 'pdf')}
                className="rounded-lg bg-[#0f1f3d] dark:bg-slate-700 hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition"
              >
                Download PDF
              </button>
              <button
                onClick={() => downloadProject({
                  id: projectId || 'temp', name, text, items, asked, brief, checklist, matrix, scope, handover, versions,
                  score: clarity(items), draft: true, updated: new Date().toISOString()
                }, 'docx')}
                className="rounded-lg bg-[#0f1f3d] dark:bg-slate-700 hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition"
              >
                Download DOCX
              </button>
            </div>
          </div>

          <div className="flex gap-3 items-center">
            <button onClick={() => save(true)} className="rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 px-4 py-2 text-sm font-medium text-[#0f1f3d] dark:text-white transition">Save Draft</button>
            <button onClick={() => save(false)} className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-white text-sm font-medium shadow-sm transition">Save Project</button>
            {note && <span className="text-sm text-slate-500 dark:text-slate-400">{note}</span>}
          </div>
        </>
      )}
    </div>
  )
}

function draft(items: Item[], asked: string[], opts: { priorities?: boolean; questions?: boolean } = {}) {
  const priorities = opts.priorities !== false
  const questions = opts.questions !== false
  const lines = ['PROJECT BRIEF', '']
  lines.push(...items.map(i => {
    const value = i.status === 'Confirmed' ? (i.quote || '') : 'To be confirmed'
    return priorities && i.status !== 'Confirmed' ? `${i.label}: ${value} [P${i.priority}]` : `${i.label}: ${value}`
  }))
  if (questions) {
    lines.push('', 'QUESTIONS FOR CLIENT', ...asked.map((q, n) => `${n + 1}. ${q}`))
  }
  return lines.join('\n')
}