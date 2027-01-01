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
  if (status === 'unknown') return <div className="p-8 text-center">Loading…</div>
  if (!user) return <AuthScreen />
  return <Dashboard />
}

// ---------- Auth ----------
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
    e.preventDefault()
    setError(''); setNotice(''); setBusy(true)
    try {
      if (mode === 'login') {
        const r = await signIn(email, password)
        if (!r.ok) setError(r.error || 'Login failed.')
      } else if (mode === 'register') {
        if (password !== confirm) { setError('Passwords do not match.'); return }
        if (!terms) { setError('You must accept the terms and conditions.'); return }
        const r = await signUp(name, email, password)
        if (!r.ok) setError(r.error || 'Registration failed.')
      } else {
        const r = await resetPassword(email)
        if (!r.ok) setError(r.error || 'Reset failed.')
        else setNotice('If an account exists, a reset link has been sent.')
      }
    } finally { setBusy(false) }
  }

  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-3xl font-bold text-center">BriefReady 360</h1>
      <p className="text-center text-slate-600 mt-1">AI-assisted scope auditing for freelancers.</p>
      <form onSubmit={submit} className="mt-6 rounded-lg border border-slate-300 bg-white p-6 space-y-4">
        {mode === 'register' && (
          <div>
            <label className="block font-medium">Full name</label>
            <input value={name} onChange={e => setName(e.target.value)} required className="w-full rounded border border-slate-300 p-2 mt-1" />
          </div>
        )}
        <div>
          <label className="block font-medium">Email address</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full rounded border border-slate-300 p-2 mt-1" />
        </div>
        {mode !== 'reset' && (
          <div>
            <label className="block font-medium">Password</label>
            <div className="flex gap-2 mt-1">
              <input type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required className="flex-1 rounded border border-slate-300 p-2" />
              <button type="button" onClick={() => setShow(s => !s)} className="rounded border border-slate-300 px-3">{show ? 'Hide' : 'Show'}</button>
            </div>
          </div>
        )}
        {mode === 'register' && (
          <div>
            <label className="block font-medium">Confirm password</label>
            <input type={show ? 'text' : 'password'} value={confirm} onChange={e => setConfirm(e.target.value)} required className="w-full rounded border border-slate-300 p-2 mt-1" />
          </div>
        )}
        {mode === 'login' && (
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
            Remember me
          </label>
        )}
        {mode === 'register' && (
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} />
            I accept the terms and conditions
          </label>
        )}
        {error && <p className="text-rose-600 text-sm">{error}</p>}
        {notice && <p className="text-emerald-600 text-sm">{notice}</p>}
        <button disabled={busy} className="w-full rounded-md bg-[#17233c] px-4 py-2 text-white disabled:opacity-40">
          {busy ? 'Please wait…' : mode === 'login' ? 'Login' : mode === 'register' ? 'Create Account' : 'Send Reset Link'}
        </button>
        <div className="text-sm text-center space-y-1">
          {mode === 'login' && (
            <>
              <button type="button" onClick={() => setMode('reset')} className="text-blue-600 underline">Forgot password?</button>
              <div><button type="button" onClick={() => setMode('register')} className="text-blue-600 underline">Create a new account</button></div>
            </>
          )}
          {mode === 'register' && <button type="button" onClick={() => setMode('login')} className="text-blue-600 underline">Back to login</button>}
          {mode === 'reset' && <button type="button" onClick={() => setMode('login')} className="text-blue-600 underline">Back to login</button>}
        </div>
      </form>
    </main>
  )
}

// ---------- Dashboard ----------
function Dashboard() {
  const { user, signOut } = useAuth()
  const [screen, setScreen] = useState('dashboard')
  const [projects, setProjects] = useState<any[]>([])

  useEffect(() => {
    try { const raw = localStorage.getItem('projects'); setProjects(raw ? JSON.parse(raw) : []) } catch { /* ignore */ }
  }, [])

  const saveProject = (p: any) => {
    const next = [p, ...projects.filter((x: any) => x.id !== p.id)]
    setProjects(next)
    try { localStorage.setItem('projects', JSON.stringify(next)) } catch { /* ignore */ }
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 bg-[#17233c] text-white p-4 space-y-2">
        <h2 className="text-xl font-bold mb-4">BriefReady 360</h2>
        {['dashboard', 'new', 'drafts', 'saved', 'templates', 'settings', 'help'].map(k => (
          <button key={k} onClick={() => setScreen(k)} className="block w-full text-left px-3 py-2 rounded hover:bg-white/10 capitalize">
            {k === 'new' ? 'New Scope Audit' : k === 'drafts' ? 'My Drafts' : k === 'saved' ? 'Saved Projects' : k}
          </button>
        ))}
        <button onClick={() => signOut()} className="block w-full text-left px-3 py-2 rounded hover:bg-white/10">Logout</button>
      </aside>
      <main className="flex-1 p-6 bg-slate-50">
        <header className="mb-4"><p className="text-slate-600">Welcome, {user?.name}</p></header>
        {screen === 'dashboard' && <Overview projects={projects} onNew={() => setScreen('new')} />}
        {screen === 'new' && <AuditWorkspace onSave={saveProject} onBack={() => setScreen('dashboard')} />}
        {screen === 'drafts' && <ProjectList projects={projects.filter((p: any) => p.draft)} onOpen={(p: any) => setScreen('new')} />}
        {screen === 'saved' && <ProjectList projects={projects.filter((p: any) => !p.draft)} onOpen={(p: any) => setScreen('new')} />}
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
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Dashboard</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Audits completed" value={completed} />
        <Stat label="Saved drafts" value={drafts} />
        <Stat label="Pending decisions" value={pending} />
        <Stat label="Avg clarity score" value={`${avg}%`} />
      </div>
      <button onClick={onNew} className="rounded-md bg-[#17233c] px-4 py-2 text-white">Create New Audit</button>
      <div className="rounded-lg border border-slate-300 bg-white p-5">
        <h3 className="font-bold mb-2">Recent projects</h3>
        {projects.length === 0 ? <p className="text-slate-500">No projects yet.</p> : projects.slice(0, 5).map((p: any) => <div key={p.id} className="py-1">{p.name} — {p.score}%</div>)}
      </div>
    </div>
  )
}

function Stat({ label, value }: any) {
  return <div className="rounded-lg border border-slate-300 bg-white p-4"><div className="text-2xl font-bold">{value}</div><div className="text-sm text-slate-600">{label}</div></div>
}

function ProjectList({ projects, onOpen }: any) {
  const [q, setQ] = useState('')
  const filtered = projects.filter((p: any) => p.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search projects" className="rounded border border-slate-300 p-2 mb-4" />
      {filtered.length === 0 && <p className="text-slate-500">No projects.</p>}
      {filtered.map((p: any) => (
        <div key={p.id} className="rounded border border-slate-300 bg-white p-3 mb-2 flex justify-between">
          <span>{p.name}</span>
          <button onClick={() => onOpen(p)} className="text-blue-600 underline">Open</button>
        </div>
      ))}
    </div>
  )
}

function Templates() { return <div className="text-slate-600">Templates coming soon.</div> }
function Settings() { return <div className="text-slate-600">Settings page.</div> }
function Help() { return <div className="text-slate-600">Documentation and help.</div> }

// ---------- Audit Workspace ----------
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

  const toggleQ = (q: string) => {
    const next = asked.includes(q) ? asked.filter(x => x !== q) : [...asked, q]
    setAsked(next); setBrief(draft(items, next))
  }

  const save = (draftFlag: boolean) => {
    onSave({ id: Date.now().toString(), name, text, items, asked, brief, checklist, matrix, score: clarity(items), draft: draftFlag, updated: new Date().toISOString() })
    setNote('Saved')
  }

  const copyBrief = () => navigator.clipboard.writeText(brief).then(() => setNote('Copied'), () => setNote('Copy failed'))
  const downloadMd = () => {
    const blob = new Blob([brief], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = `${name}.md`; a.click(); URL.revokeObjectURL(url)
  }
  const printPdf = () => { window.print() }

  const at = active?.quote ? text.indexOf(active.quote) : -1

  return (
    <div className="space-y-6">
      <div className="flex justify-between">
        <h2 className="text-2xl font-bold">New Scope Audit</h2>
        <button onClick={onBack} className="underline">Back</button>
      </div>
      <input value={name} onChange={e => setName(e.target.value)} className="rounded border border-slate-300 p-2 w-full" />
      <div className="rounded-lg border border-slate-300 bg-white p-5">
        <label className="font-bold">Client message</label>
        <textarea rows={6} value={text} onChange={e => setText(e.target.value)} className="my-3 w-full rounded border border-slate-300 p-3" />
        <div className="text-sm text-slate-500 mb-2">{text.length} characters</div>
        <div className="flex gap-3">
          <button disabled={!text.trim()} onClick={run} className="rounded-md bg-[#17233c] px-4 py-2 text-white disabled:opacity-40">Analyse Request</button>
          <button onClick={() => setText('Hi! I need a Shopify store for my candle brand, clean, modern look. UPI/card/COD checkout. Need it live before Diwali.')} className="underline">Use sample</button>
          <button onClick={() => setText('')} className="underline">Clear</button>
        </div>
      </div>

      {items.length > 0 && (
        <>
          <div className="rounded-lg border border-slate-300 bg-white p-5">
            <h3 className="text-xl font-bold">Scope check: {clarity(items)}% clear</h3>
            <p className="my-3 whitespace-pre-wrap rounded bg-slate-100 p-3">
              {at < 0 ? text : <>{text.slice(0, at)}<mark className="bg-yellow-300">{active!.quote}</mark>{text.slice(at + active!.quote!.length)}</>}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {items.map(i => (
                <button key={i.label} onClick={() => setActive(i)} className={`border-l-4 p-3 text-left ${i.status === 'Confirmed' ? 'border-emerald-600 bg-emerald-50' : i.status === 'Unclear' ? 'border-amber-500 bg-amber-50' : 'border-rose-500 bg-rose-50'}`}>
                  <b>{i.label}</b>: {i.status}
                  <span className="block text-sm">{i.quote ? `“${i.quote}”` : 'Not mentioned'}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-300 bg-white p-5">
            <h3 className="text-xl font-bold mb-3">Questions to ask</h3>
            {items.filter(i => i.status !== 'Confirmed').sort((a, b) => a.priority - b.priority).map(i => (
              <label key={i.label} className="flex gap-3 py-1">
                <input type="checkbox" checked={asked.includes(i.question)} onChange={() => toggleQ(i.question)} />
                <span>{i.question} <small className="text-slate-500">(P{i.priority})</small></span>
              </label>
            ))}
          </div>

          <div className="rounded-lg border border-slate-300 bg-white p-5">
            <h3 className="text-xl font-bold">Project brief</h3>
            <textarea rows={18} value={brief} onChange={e => setBrief(e.target.value)} className="my-3 w-full rounded border border-slate-300 p-3" />
            <div className="flex gap-3 flex-wrap">
              <button onClick={copyBrief} className="rounded-md bg-[#17233c] px-4 py-2 text-white">Copy Brief</button>
              <button onClick={() => navigator.clipboard.writeText(asked.join('\n')).then(() => setNote('Copied questions'))} className="rounded-md bg-[#17233c] px-4 py-2 text-white">Copy Questions</button>
              <button onClick={downloadMd} className="rounded-md bg-[#17233c] px-4 py-2 text-white">Download Markdown</button>
              <button onClick={printPdf} className="rounded-md bg-[#17233c] px-4 py-2 text-white">Print / Save PDF</button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-300 bg-white p-5">
            <h3 className="text-xl font-bold mb-3">Checklist</h3>
            {['Initial requirements', 'Design', 'Development', 'Integrations', 'Testing', 'Deployment', 'Final handover'].map(sec => (
              <div key={sec} className="mb-3">
                <b>{sec}</b>
                <label className="flex gap-2 ml-2"><input type="checkbox" checked={!!checklist[sec]} onChange={e => setChecklist({ ...checklist, [sec]: e.target.checked })} /> Done</label>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-slate-300 bg-white p-5">
            <h3 className="text-xl font-bold mb-3">Who-Pays-What</h3>
            {['Domain', 'Hosting', 'Shopify subscription', 'Paid themes', 'Paid plugins', 'Payment gateway fees', 'Shipping charges', 'Product photography', 'Content creation', 'Maintenance'].map(item => (
              <div key={item} className="flex gap-2 items-center mb-2">
                <span className="w-48">{item}</span>
                <select value={matrix[item] || 'To be confirmed'} onChange={e => setMatrix({ ...matrix, [item]: e.target.value })} className="rounded border border-slate-300 p-1">
                  <option>Client pays</option>
                  <option>Freelancer pays</option>
                  <option>Shared cost</option>
                  <option>To be confirmed</option>
                  <option>Not applicable</option>
                </select>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button onClick={() => save(true)} className="rounded-md bg-[#17233c] px-4 py-2 text-white">Save Draft</button>
            <button onClick={() => save(false)} className="rounded-md bg-emerald-600 px-4 py-2 text-white">Save Project</button>
            {note && <span className="text-sm text-slate-600 self-center">{note}</span>}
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
