import { useEffect, useState } from 'react'
import { analyse, clarity, type Item } from './analyse'
import { AuthProvider, useAuth } from './lib/auth'

type Settings = { defaultName: string; exportPriorities: boolean; includeQuestions: boolean }

const SETTINGS_KEY = 'br_settings'
const DEFAULT_SETTINGS: Settings = { defaultName: 'Untitled Project', exportPriorities: true, includeQuestions: true }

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

const download = (filename: string, content: string, type: string) => {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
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
  if (status === 'unknown') return <div className="p-8 text-center text-slate-500">Loading…</div>
  return <Dashboard />
}

/* ---------- Auth ---------- */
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
      if (mode === 'login') { const r = await signIn(email, password); if (!r.ok) setError(r.error || 'Login failed.') }
      else if (mode === 'register') {
        if (password !== confirm) { setError('Passwords do not match.'); return }
        if (!terms) { setError('You must accept the terms and conditions.'); return }
        const r = await signUp(name, email, password); if (!r.ok) setError(r.error || 'Registration failed.')
      } else {
        const r = await resetPassword(email)
        if (!r.ok) setError(r.error || 'Reset failed.')
        else setNotice('If an account exists, a reset link has been sent.')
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
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode('login')} className={`rounded-lg px-3 py-2 text-sm font-medium transition ${mode === 'login' ? 'bg-white text-[#0f1f3d]' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}>Login</button>
            <button type="button" onClick={() => setMode('register')} className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${mode === 'register' ? 'bg-white text-[#0f1f3d]' : 'bg-[#e8743b] text-white hover:bg-[#d9652c]'}`}>Register</button>
          </div>
        </nav>
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-white tracking-tight">Scope auditing, minus the guesswork.</h1>
          <p className="text-white/70 mt-1 text-sm">Turn a vague client message into a clean brief and a short list of questions.</p>
        </div>
        <form onSubmit={submit} className="bg-white rounded-2xl shadow-2xl p-8 space-y-5">
          <div className="flex rounded-xl bg-slate-100 p-1 gap-1 mb-2">
            <button type="button" onClick={() => setMode('login')} className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${mode === 'login' ? 'bg-white text-[#0f1f3d] shadow-sm' : 'text-slate-500 hover:text-[#0f1f3d]'}`}>Login</button>
            <button type="button" onClick={() => setMode('register')} className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${mode === 'register' ? 'bg-white text-[#0f1f3d] shadow-sm' : 'text-slate-500 hover:text-[#0f1f3d]'}`}>Register</button>
          </div>
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full name</label>
              <input value={name} onChange={e => setName(e.target.value)} required className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email address</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
          </div>
          {mode !== 'reset' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <div className="flex gap-2">
                <input type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
                <button type="button" onClick={() => setShow(s => !s)} className="rounded-lg border border-slate-200 px-3 text-sm text-slate-600 hover:bg-slate-50 transition">{show ? 'Hide' : 'Show'}</button>
              </div>
            </div>
          )}
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Confirm password</label>
              <input type={show ? 'text' : 'password'} value={confirm} onChange={e => setConfirm(e.target.value)} required className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
            </div>
          )}
          {mode === 'login' && (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} className="rounded" /> Remember me
            </label>
          )}
          {mode === 'register' && (
            <label className="flex items-center gap-2 text-sm text-slate-600">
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
                <button type="button" onClick={() => setMode('reset')} className="text-[#17233c] hover:underline">Forgot password?</button>
                <div className="text-slate-500">Don't have an account? <button type="button" onClick={() => setMode('register')} className="text-[#e8743b] font-medium hover:underline">Create one</button></div>
              </>
            )}
            {mode === 'register' && <button type="button" onClick={() => setMode('login')} className="text-[#17233c] hover:underline">Back to login</button>}
            {mode === 'reset' && <button type="button" onClick={() => setMode('login')} className="text-[#17233c] hover:underline">Back to login</button>}
          </div>
        </form>
      </div>
    </div>
  )
}

/* ---------- Dashboard ---------- */
function Dashboard() {
  const { user, signOut } = useAuth()
  const [screen, setScreen] = useState('dashboard')
  const [projects, setProjects] = useState<any[]>([])
  const [settings, setSettings] = useState<Settings>(readSettings)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [boot, setBoot] = useState<{ id: number; text: string; name: string } | null>(null)

  useEffect(() => {
    try { const raw = localStorage.getItem('projects'); setProjects(raw ? JSON.parse(raw) : []) } catch { /* ignore */ }
  }, [])

  useEffect(() => { persist(SETTINGS_KEY, settings) }, [settings])

  const saveProject = (p: any) => {
    const next = [p, ...projects.filter((x: any) => x.id !== p.id)]
    setProjects(next); persist('projects', next)
  }
  const deleteProject = (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return
    const next = projects.filter((p: any) => p.id !== id)
    setProjects(next); persist('projects', next)
    if (activeId === id) { setActiveId(null); setBoot(null) }
  }
  const clearProjects = (draftOnly: boolean) => {
    const list = projects.filter((p: any) => draftOnly ? !!p.draft : !p.draft)
    if (!list.length) return
    const label = draftOnly ? 'drafts' : 'saved projects'
    if (!window.confirm(`Delete all ${list.length} ${label}? This cannot be undone.`)) return
    const next = projects.filter((p: any) => draftOnly ? !p.draft : p.draft)
    setProjects(next); persist('projects', next)
    if (activeId && list.some((p: any) => p.id === activeId)) { setActiveId(null); setBoot(null) }
  }
  const clearAllData = () => {
    setProjects([]); setSettings(DEFAULT_SETTINGS)
    setActiveId(null); setBoot(null)
    setScreen('dashboard')
    try { localStorage.removeItem('projects') } catch { /* ignore */ }
  }

  const startNew = () => { setActiveId(null); setBoot(null); setScreen('new') }
  const openProject = (p: any) => { setActiveId(p.id); setBoot(null); setScreen('new') }
  const useTemplate = (t: { id: string; name: string; sample: string }) => {
    setActiveId(null)
    setBoot({ id: Date.now(), text: t.sample, name: t.name })
    setScreen('new')
  }

  const nav = [
    { k: 'dashboard', label: 'Dashboard' }, { k: 'new', label: 'Scope Audit' }, { k: 'drafts', label: 'My Drafts' },
    { k: 'saved', label: 'Saved Projects' }, { k: 'templates', label: 'Templates' }, { k: 'settings', label: 'Settings' }, { k: 'help', label: 'Help / Docs' },
    { k: 'about', label: 'About Us' }, { k: 'contact', label: 'Contact' },
  ]
  const activeProject = activeId ? projects.find((p: any) => p.id === activeId) ?? null : null
  const workspaceKey = `${activeId ?? 'new'}:${boot?.id ?? 'new'}`

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="w-64 bg-[#0f1f3d] text-white p-5 flex flex-col">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-lg bg-[#e8743b] flex items-center justify-center font-bold">B</div>
          <span className="font-semibold tracking-tight">BriefReady 360</span>
        </div>
        <nav className="space-y-1 flex-1">
          {nav.map(n => (
            <button key={n.k} onClick={() => n.k === 'new' ? startNew() : setScreen(n.k)}
              className={`block w-full text-left px-3 py-2 rounded-lg text-sm transition ${screen === n.k ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'}`}>
              {n.label}
            </button>
          ))}
        </nav>
        <button onClick={() => signOut()} className="text-left px-3 py-2 rounded-lg text-sm text-white/60 hover:text-white hover:bg-white/5 transition">Logout</button>
        <div className="mt-4 pt-4 border-t border-white/10 text-xs text-white/50 space-y-1">
          <div className="font-semibold text-white/70">Freelancer Contact</div>
          <div>Rayan Raquib</div>
          <div>rayanraquib3@gmail.com</div>
          <div>github.com/rayanraquib3-ux</div>
        </div>
      </aside>
      <main className="flex-1 p-8 overflow-auto">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-[#0f1f3d] tracking-tight">{nav.find(n => n.k === screen)?.label}</h2>
            <p className="text-sm text-slate-500 mt-0.5">Welcome back, {user?.name}</p>
          </div>
        </header>
        {screen === 'dashboard' && <Overview projects={projects} onNew={startNew} />}
        {screen === 'new' && (
          <AuditWorkspace
            key={workspaceKey}
            initial={activeProject}
            bootstrap={boot}
            defaultName={settings.defaultName}
            exportOpts={{ priorities: settings.exportPriorities, questions: settings.includeQuestions }}
            onSave={saveProject}
            onBack={() => setScreen('dashboard')}
          />
        )}
        {screen === 'drafts' && (
          <ProjectList
            projects={projects.filter((p: any) => p.draft)}
            onOpen={openProject}
            onDelete={deleteProject}
            onClearAll={() => clearProjects(true)}
            emptyText="No drafts yet. Run an audit, then choose Save Draft."
          />
        )}
        {screen === 'saved' && (
          <ProjectList
            projects={projects.filter((p: any) => !p.draft)}
            onOpen={openProject}
            onDelete={deleteProject}
            onClearAll={() => clearProjects(false)}
            emptyText="No saved projects yet. Finish an audit and choose Save Project."
          />
        )}
        {screen === 'templates' && <Templates onUse={useTemplate} />}
        {screen === 'settings' && <Settings settings={settings} setSettings={setSettings} projects={projects} onClearAllData={clearAllData} />}
        {screen === 'help' && <Help />}
        {screen === 'about' && <About />}
        {screen === 'contact' && <Contact />}
      </main>
    </div>
  )
}

function Overview({ projects, onNew }: any) {
  const completed = projects.length
  const drafts = projects.filter((p: any) => p.draft).length
  const pending = projects.filter((p: any) => (p.items || []).some((i: any) => i.status !== 'Confirmed')).length
  const avg = projects.length ? Math.round(projects.reduce((s: number, p: any) => s + (p.score || 0), 0) / projects.length) : 0
  return (
    <div className="space-y-6 max-w-6xl">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Audits completed" value={completed} />
        <Stat label="Saved drafts" value={drafts} />
        <Stat label="Pending decisions" value={pending} />
        <Stat label="Avg clarity score" value={`${avg}%`} />
      </div>
      <button onClick={onNew} className="rounded-lg bg-[#e8743b] hover:bg-[#d9652c] px-5 py-2.5 text-white font-medium text-sm shadow-sm transition">Create New Audit</button>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="font-semibold text-[#0f1f3d] mb-3">Recent projects</h3>
        {projects.length === 0 ? <p className="text-slate-500 text-sm">No projects yet. Create your first audit.</p> : projects.slice(0, 5).map((p: any) => <div key={p.id} className="py-2 border-b border-slate-100 last:border-0 text-sm flex justify-between"><span>{p.name}</span><span className="text-slate-500">{p.score}%</span></div>)}
      </div>
    </div>
  )
}
function Stat({ label, value }: any) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="text-2xl font-semibold text-[#0f1f3d]">{value}</div><div className="text-xs text-slate-500 mt-1 uppercase tracking-wide">{label}</div></div>
}

function TrashIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v5M14 11v5" />
    </svg>
  )
}

function ProjectList({ projects, onOpen, onDelete, onClearAll, emptyText }: any) {
  const [q, setQ] = useState('')
  const filtered = projects.filter((p: any) => (p.name || '').toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search projects…" className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
        <button onClick={onClearAll} disabled={filtered.length === 0} className="rounded-lg border border-rose-200 px-3.5 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 transition disabled:opacity-40">
          Clear all
        </button>
      </div>
      <p className="text-xs text-slate-500">{filtered.length} project{filtered.length === 1 ? '' : 's'}</p>
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{emptyText}</div>
      ) : (
        <div className="space-y-2">
          {filtered.map((p: any) => (
            <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3 shadow-sm">
              <div className="min-w-0">
                <div className="font-medium text-[#0f1f3d] truncate">{p.name}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {p.score ?? 0}% clarity · {p.draft ? 'draft' : 'saved'}
                  {p.updated ? ` · ${new Date(p.updated).toLocaleDateString()}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => onOpen(p)} className="rounded-lg bg-[#0f1f3d] hover:bg-[#1a3255] px-3.5 py-2 text-white text-sm font-medium transition">Open</button>
                <button onClick={() => onDelete(p.id, p.name)} title="Delete" aria-label={`Delete ${p.name}`} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition">
                  <TrashIcon />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------- Templates ---------- */
const TEMPLATES: { id: string; name: string; desc: string; sample: string }[] = [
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

function Templates({ onUse }: any) {
  return (
    <div className="max-w-5xl space-y-4">
      <p className="text-sm text-slate-500">Start from a proven scope-audit checklist for common client requests. Pick one and we'll load a sample message you can edit.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map(t => (
          <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col">
            <h3 className="font-semibold text-[#0f1f3d]">{t.name}</h3>
            <p className="text-sm text-slate-500 mt-1 flex-1">{t.desc}</p>
            <button onClick={() => onUse(t)} className="mt-4 rounded-lg bg-[#0f1f3d] hover:bg-[#1a3255] px-3.5 py-2 text-white text-sm font-medium transition">Use template</button>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- Settings ---------- */
function Settings({ settings, setSettings, projects, onClearAllData }: any) {
  const { user, updateProfile, updatePassword } = useAuth()
  const [name, setName] = useState(user?.name || '')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const update = (patch: Partial<Settings>) => setSettings((s: Settings) => ({ ...s, ...patch }))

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
    download(
      'briefready-data.json',
      JSON.stringify({ exported: new Date().toISOString(), settings, projects }, null, 2),
      'application/json',
    )
    setNote('Data export downloaded.')
  }

  const wipe = () => {
    if (!window.confirm('Delete all projects, drafts and settings? This cannot be undone.')) return
    onClearAllData()
    setNote('All local data deleted.')
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="font-semibold text-[#0f1f3d]">Profile</h3>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Full name</label>
          <input value={name} onChange={e => setName(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
          <input value={user?.email || ''} disabled className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500" />
        </div>
        <div className="flex items-center gap-3">
          <button onClick={saveProfile} className="rounded-lg bg-[#0f1f3d] hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition">Save profile</button>
          {note && <span className="text-sm text-emerald-600">{note}</span>}
          {error && <span className="text-sm text-rose-600">{error}</span>}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="font-semibold text-[#0f1f3d]">Password</h3>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">New password</label>
          <input type="password" value={pw} onChange={e => setPw(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Confirm new password</label>
          <input type="password" value={pw2} onChange={e => setPw2(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
        </div>
        <div className="flex items-center gap-3">
          <button onClick={changePassword} className="rounded-lg bg-[#0f1f3d] hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition">Update password</button>
          {note && <span className="text-sm text-emerald-600">{note}</span>}
          {error && <span className="text-sm text-rose-600">{error}</span>}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="font-semibold text-[#0f1f3d]">Preferences</h3>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Default project name</label>
          <input value={settings.defaultName} onChange={e => update({ defaultName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
          <p className="text-xs text-slate-500 mt-1.5">Used when you start a new audit without a template.</p>
        </div>
        <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
          <input type="checkbox" checked={settings.exportPriorities} onChange={e => update({ exportPriorities: e.target.checked })} className="mt-0.5 rounded" />
          <span>Include priority markers (P1, P2…) in the exported brief</span>
        </label>
        <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
          <input type="checkbox" checked={settings.includeQuestions} onChange={e => update({ includeQuestions: e.target.checked })} className="mt-0.5 rounded" />
          <span>Include the questions-for-client section in the exported brief</span>
        </label>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="font-semibold text-[#0f1f3d]">Data</h3>
        <p className="text-sm text-slate-500">You have {projects.length} project{projects.length === 1 ? '' : 's'} saved in this browser.</p>
        <div className="flex flex-wrap gap-3">
          <button onClick={exportAll} className="rounded-lg bg-[#0f1f3d] hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition">Export all data (JSON)</button>
          <button onClick={wipe} className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 transition">Delete all data</button>
        </div>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        You are in demo mode. Accounts and projects are stored in this browser only. Connecting Supabase makes them sync across devices.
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
    ['How do exports work?', 'Use Copy Brief, Download Markdown, or Print / Save PDF from the brief panel. Your settings control whether priorities and questions are included.'],
    ['Is my data private?', 'In demo mode everything stays in your browser. With Supabase connected, projects are tied to your signed-in account.'],
  ]
  return (
    <div className="max-w-3xl space-y-3">
      {faqs.map(([q, a]) => (
        <details key={q} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <summary className="font-medium text-[#0f1f3d] cursor-pointer">{q}</summary>
          <p className="text-sm text-slate-600 mt-2">{a}</p>
        </details>
      ))}
    </div>
  )
}

/* ---------- Audit Workspace ---------- */
function AuditWorkspace({ initial, bootstrap, defaultName, exportOpts, onSave, onBack }: any) {
  const [text, setText] = useState(initial?.text || bootstrap?.text || '')
  const [items, setItems] = useState<Item[]>(initial?.items || [])
  const [asked, setAsked] = useState<string[]>(initial?.asked || [])
  const [brief, setBrief] = useState(initial?.brief || (initial?.items?.length ? draft(initial.items, initial.asked || [], exportOpts) : ''))
  const [active, setActive] = useState<Item | undefined>()
  const [name, setName] = useState(initial?.name || bootstrap?.name || defaultName || 'Untitled Project')
  const [checklist, setChecklist] = useState<Record<string, boolean>>(initial?.checklist || {})
  const [matrix, setMatrix] = useState<Record<string, string>>(initial?.matrix || {})
  const [note, setNote] = useState('')
  const [projectId, setProjectId] = useState<string | null>(initial?.id ?? null)

  const opts = { priorities: exportOpts?.priorities !== false, questions: exportOpts?.questions !== false }

  const run = () => {
    const result = analyse(text)
    const top = result.filter(i => i.status !== 'Confirmed').sort((a: any, b: any) => a.priority - b.priority).slice(0, 6).map((i: any) => i.question)
    setItems(result); setAsked(top); setBrief(draft(result, top, opts)); setActive(undefined)
  }
  const toggleQ = (q: string) => {
    const next = asked.includes(q) ? asked.filter(x => x !== q) : [...asked, q]
    setAsked(next); setBrief(draft(items, next, opts))
  }
  const save = (draftFlag: boolean) => {
    const id = projectId ?? Date.now().toString()
    setProjectId(id)
    onSave({ id, name, text, items, asked, brief, checklist, matrix, score: clarity(items), draft: draftFlag, updated: new Date().toISOString() })
    setNote(draftFlag ? 'Saved as draft.' : 'Saved project.')
  }
  const copyBrief = () => navigator.clipboard.writeText(brief).then(() => setNote('Copied'), () => setNote('Copy failed'))
  const downloadMd = () => download(`${name || 'brief'}.md`, brief, 'text/markdown')
  const printPdf = () => window.print()
  const at = active?.quote ? text.indexOf(active.quote) : -1

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold text-[#0f1f3d] tracking-tight">
          {initial ? 'Edit Scope Audit' : bootstrap ? 'Scope Audit — Template' : 'Scope Audit'}
        </h2>
        <button onClick={onBack} className="text-sm text-slate-500 hover:text-[#0f1f3d] transition">← Back</button>
      </div>

      {initial && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Editing a saved project. Use <b>Save Draft</b> or <b>Save Project</b> to keep your changes.
        </div>
      )}
      {bootstrap && !initial && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
          Template loaded. Edit the message, then click <b>Analyse Request</b> to generate the scope check and brief.
        </div>
      )}

      <input value={name} onChange={e => setName(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" placeholder="Project name" />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <label className="font-medium text-[#0f1f3d] text-sm">Client message</label>
        <textarea rows={6} value={text} onChange={e => setText(e.target.value)} className="my-3 w-full rounded-lg border border-slate-200 p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition resize-y" />
        <div className="text-xs text-slate-400 mb-3">{text.length} characters</div>
        <div className="flex gap-3 flex-wrap">
          <button disabled={!text.trim()} onClick={run} className="rounded-lg bg-[#e8743b] hover:bg-[#d9652c] px-4 py-2 text-white text-sm font-medium shadow-sm transition disabled:opacity-40">Analyse Request</button>
          <button onClick={() => setText('Hi! I need a Shopify store for my candle brand, clean, modern look. UPI/card/COD checkout. Need it live before Diwali.')} className="text-sm text-[#17233c] hover:underline">Use sample</button>
          <button onClick={() => setText('')} className="text-sm text-slate-500 hover:underline">Clear</button>
        </div>
      </div>

      {items.length > 0 && (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-[#0f1f3d]">Scope check: {clarity(items)}% clear</h3>
            <p className="my-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
              {at < 0 ? text : <>{text.slice(0, at)}<mark className="bg-amber-200 rounded px-0.5">{active!.quote}</mark>{text.slice(at + active!.quote!.length)}</>}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {items.map(i => (
                <button key={i.label} onClick={() => setActive(i)} className={`border-l-4 p-4 text-left rounded-r-lg transition hover:shadow-sm ${i.status === 'Confirmed' ? 'border-emerald-500 bg-emerald-50/60' : i.status === 'Unclear' ? 'border-amber-500 bg-amber-50/60' : 'border-rose-500 bg-rose-50/60'}`}>
                  <div className="font-medium text-[#0f1f3d] text-sm">{i.label} <span className="text-xs text-slate-500 font-normal">· {i.status}</span></div>
                  <div className="text-xs text-slate-600 mt-1 italic">{i.quote ? `“${i.quote}”` : 'Not mentioned'}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-[#0f1f3d] mb-3">Questions to ask</h3>
            {items.filter(i => i.status !== 'Confirmed').sort((a: any, b: any) => a.priority - b.priority).map(i => (
              <label key={i.label} className="flex gap-3 py-1.5 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={asked.includes(i.question)} onChange={() => toggleQ(i.question)} className="mt-0.5 rounded" />
                <span>{i.question} <small className="text-slate-400">(P{i.priority})</small></span>
              </label>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-[#0f1f3d] mb-3">Project brief</h3>
            <textarea rows={16} value={brief} onChange={e => setBrief(e.target.value)} className="my-3 w-full rounded-lg border border-slate-200 p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition resize-y" />
            <div className="flex gap-3 flex-wrap">
              <button onClick={copyBrief} className="rounded-lg bg-[#0f1f3d] hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition">Copy Brief</button>
              <button onClick={() => navigator.clipboard.writeText(asked.join('\n')).then(() => setNote('Copied questions'))} className="rounded-lg bg-[#0f1f3d] hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition">Copy Questions</button>
              <button onClick={downloadMd} className="rounded-lg bg-[#0f1f3d] hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition">Download Markdown</button>
              <button onClick={printPdf} className="rounded-lg bg-[#0f1f3d] hover:bg-[#1a3255] px-4 py-2 text-white text-sm font-medium transition">Print / Save PDF</button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-[#0f1f3d] mb-3">Checklist</h3>
            {['Initial requirements', 'Design', 'Development', 'Integrations', 'Testing', 'Deployment', 'Final handover'].map(sec => (
              <label key={sec} className="flex items-center gap-3 py-1.5 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={!!checklist[sec]} onChange={e => setChecklist({ ...checklist, [sec]: e.target.checked })} className="rounded" />
                <span>{sec}</span>
              </label>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-[#0f1f3d] mb-3">Who-Pays-What</h3>
            {['Domain', 'Hosting', 'Shopify subscription', 'Paid themes', 'Paid plugins', 'Payment gateway fees', 'Shipping charges', 'Product photography', 'Content creation', 'Maintenance'].map(item => (
              <div key={item} className="flex items-center gap-3 py-1.5">
                <span className="w-48 text-sm text-slate-700">{item}</span>
                <select value={matrix[item] || 'To be confirmed'} onChange={e => setMatrix({ ...matrix, [item]: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition">
                  <option>Client pays</option><option>Freelancer pays</option><option>Shared cost</option><option>To be confirmed</option><option>Not applicable</option>
                </select>
              </div>
            ))}
          </div>

          <div className="flex gap-3 items-center">
            <button onClick={() => save(true)} className="rounded-lg bg-slate-200 hover:bg-slate-300 px-4 py-2 text-sm font-medium text-[#0f1f3d] transition">Save Draft</button>
            <button onClick={() => save(false)} className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-white text-sm font-medium shadow-sm transition">Save Project</button>
            {note && <span className="text-sm text-slate-500">{note}</span>}
          </div>
        </>
      )}
    </div>
  )
}

function About() {
  return (
    <div className="max-w-3xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <h3 className="text-lg font-semibold text-[#0f1f3d]">About BriefReady 360</h3>
        <p className="text-sm text-slate-600">
          BriefReady 360 is a scope-auditing tool built for freelancers. Paste a vague client message and it flags what is confirmed,
          unclear or missing, gives a prioritized question list, and produces a clean project brief — so you stop guessing and start quoting.
        </p>
        <p className="text-sm text-slate-600">
          Built by <span className="font-medium text-[#0f1f3d]">Rayan Raquib</span>, a freelance developer. Accounts and projects are stored in this browser (demo mode);
          connecting Supabase makes them sync across devices.
        </p>
      </div>
    </div>
  )
}

function Contact() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const subject = encodeURIComponent(`BriefReady inquiry from ${name || 'a visitor'}`)
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`)
    window.location.href = `mailto:rayanraquib3@gmail.com?subject=${subject}&body=${body}`
    setSent(true)
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="text-lg font-semibold text-[#0f1f3d]">Contact the developer</h3>
        <div className="text-sm text-slate-600 space-y-1">
          <div><span className="font-medium text-[#0f1f3d]">Name:</span> Rayan Raquib</div>
          <div><span className="font-medium text-[#0f1f3d]">Email:</span> rayanraquib3@gmail.com</div>
          <div><span className="font-medium text-[#0f1f3d]">GitHub:</span> github.com/rayanraquib3-ux</div>
        </div>
        {sent ? (
          <p className="text-sm text-emerald-600">Your email app should open with the message. Thanks!</p>
        ) : (
          <form onSubmit={submit} className="space-y-3 pt-2">
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" required className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Your email" required className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
            <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Message" rows={4} required className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition resize-y" />
            <button type="submit" className="rounded-lg bg-[#e8743b] hover:bg-[#d9652c] px-4 py-2.5 text-white text-sm font-medium shadow-sm transition">Send message</button>
          </form>
        )}
      </div>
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