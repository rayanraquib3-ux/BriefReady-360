import { useEffect, useState } from 'react'
import { analyse, clarity, type Item, type Status } from './analyse'
import { AuthProvider, useAuth } from './lib/auth'

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  )
}

function Shell() {
  const { user, status } = useAuth()
  if (status === 'unknown') return <div className="p-8 text-center text-slate-500">Loading…</div>
  if (!user) return <AuthScreen />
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
  useEffect(() => { try { const raw = localStorage.getItem('projects'); setProjects(raw ? JSON.parse(raw) : []) } catch { /* ignore */ } }, [])
  const saveProject = (p: any) => {
    const next = [p, ...projects.filter((x: any) => x.id !== p.id)]
    setProjects(next); try { localStorage.setItem('projects', JSON.stringify(next)) } catch { /* ignore */ }
  }
  const nav = [
    { k: 'dashboard', label: 'Dashboard' }, { k: 'new', label: 'New Scope Audit' }, { k: 'drafts', label: 'My Drafts' },
    { k: 'saved', label: 'Saved Projects' }, { k: 'templates', label: 'Templates' }, { k: 'settings', label: 'Settings' }, { k: 'help', label: 'Help / Docs' },
  ]
  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="w-64 bg-[#0f1f3d] text-white p-5 flex flex-col">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-lg bg-[#e8743b] flex items-center justify-center font-bold">B</div>
          <span className="font-semibold tracking-tight">BriefReady 360</span>
        </div>
        <nav className="space-y-1 flex-1">
          {nav.map(n => (
            <button key={n.k} onClick={() => setScreen(n.k)}
              className={`block w-full text-left px-3 py-2 rounded-lg text-sm transition ${screen === n.k ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'}`}>
              {n.label}
            </button>
          ))}
        </nav>
        <button onClick={() => signOut()} className="text-left px-3 py-2 rounded-lg text-sm text-white/60 hover:text-white hover:bg-white/5 transition">Logout</button>
      </aside>
      <main className="flex-1 p-8 overflow-auto">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-[#0f1f3d] tracking-tight">{nav.find(n => n.k === screen)?.label}</h2>
            <p className="text-sm text-slate-500 mt-0.5">Welcome back, {user?.name}</p>
          </div>
        </header>
        {screen === 'dashboard' && <Overview projects={projects} onNew={() => setScreen('new')} />}
        {screen === 'new' && <AuditWorkspace onSave={saveProject} onBack={() => setScreen('dashboard')} />}
        {screen === 'drafts' && <ProjectList projects={projects.filter((p: any) => p.draft)} onOpen={() => setScreen('new')} />}
        {screen === 'saved' && <ProjectList projects={projects.filter((p: any) => !p.draft)} onOpen={() => setScreen('new')} />}
        {screen === 'templates' && <Templates />}
        {screen === 'settings' && <Settings />}
        {screen === 'help' && <Help />}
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
function ProjectList({ projects, onOpen }: any) {
  const [q, setQ] = useState('')
  const filtered = projects.filter((p: any) => p.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="max-w-3xl space-y-3">
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search projects…" className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#e8743b]/40 focus:border-[#e8743b] transition" />
      {filtered.length === 0 && <p className="text-slate-500 text-sm">No projects.</p>}
      {filtered.map((p: any) => (
        <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-4 flex justify-between items-center shadow-sm">
          <div><div className="font-medium text-[#0f1f3d]">{p.name}</div><div className="text-xs text-slate-500">{p.score}% clarity</div></div>
          <button onClick={() => onOpen(p)} className="text-sm text-[#e8743b] font-medium hover:underline">Open</button>
        </div>
      ))}
    </div>
  )
}
function Templates() { return <div className="text-slate-500 text-sm">Templates coming soon.</div> }
function Settings() { return <div className="text-slate-500 text-sm">Settings page.</div> }
function Help() { return <div className="text-slate-500 text-sm">Documentation and help.</div> }

/* ---------- Audit Workspace ---------- */
function AuditWorkspace({ onSave, onBack }: any) {
  const [text, setText] = useState('')
  const [items, setItems] = useState<Item[]>([])
  const [asked, setAsked] = useState<string[]>([])
  const [brief, setBrief] = useState('')
  const [active, setActive] = useState<Item | undefined>()
  const [name, setName] = useState('Untitled Project')
  const [checklist, setChecklist] = useState<Record<string, boolean>>({})
  const [matrix, setMatrix] = useState<Record<string, string>>({})
  const [note, setNote] = useState('')

  const run = () => {
    const result = analyse(text)
    const top = result.filter(i => i.status !== 'Confirmed').sort((a, b) => a.priority - b.priority).slice(0, 6).map(i => i.question)
    setItems(result); setAsked(top); setBrief(draft(result, top)); setActive(undefined)
  }
  const toggleQ = (q: string) => { const next = asked.includes(q) ? asked.filter(x => x !== q) : [...asked, q]; setAsked(next); setBrief(draft(items, next)) }
  const save = (draftFlag: boolean) => { onSave({ id: Date.now().toString(), name, text, items, asked, brief, checklist, matrix, score: clarity(items), draft: draftFlag, updated: new Date().toISOString() }); setNote('Saved') }
  const copyBrief = () => navigator.clipboard.writeText(brief).then(() => setNote('Copied'), () => setNote('Copy failed'))
  const downloadMd = () => { const blob = new Blob([brief], { type: 'text/markdown' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `${name}.md`; a.click(); URL.revokeObjectURL(url) }
  const printPdf = () => { window.print() }
  const at = active?.quote ? text.indexOf(active.quote) : -1

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold text-[#0f1f3d] tracking-tight">New Scope Audit</h2>
        <button onClick={onBack} className="text-sm text-slate-500 hover:text-[#0f1f3d] transition">← Back</button>
      </div>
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
            {items.filter(i => i.status !== 'Confirmed').sort((a, b) => a.priority - b.priority).map(i => (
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

function draft(items: Item[], asked: string[]) {
  return ['PROJECT BRIEF', '',
    ...items.map(i => `${i.label}: ${i.status === 'Confirmed' ? (i.quote || '') : 'To be confirmed'}`),
    '', 'QUESTIONS FOR CLIENT', ...asked.map((q, n) => `${n + 1}. ${q}`)].join('\n')
}