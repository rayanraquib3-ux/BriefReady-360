import { useEffect, useState } from 'react'
import { analyse, clarity, type Item, type Status } from './analyse'

const sample = "Hi! I need a Shopify store for my candle brand, clean, modern look. UPI/card/COD checkout. Need it live before Diwali."
const tone: Record<Status, string> = { Confirmed: 'border-emerald-600 bg-emerald-50', Unclear: 'border-amber-500 bg-amber-50', Missing: 'border-rose-500 bg-rose-50' }
const panel = 'rounded-lg border border-slate-300 bg-white p-5'
const button = 'rounded-md bg-[#17233c] px-4 py-2 text-white disabled:opacity-40'

const load = () => { try { return localStorage.getItem('draft') ?? '' } catch { return '' } }

const draft = (items: Item[], asked: string[]) =>
  ['PROJECT BRIEF', '', ...items.map(i => `${i.label}: ${i.status === 'Confirmed' ? i.quote : 'To be confirmed'}`),
    '', 'QUESTIONS FOR YOU', ...asked.map((q, n) => `${n + 1}. ${q}`)].join('\n')

export default function App() {
  const [text, setText] = useState(load)
  const [items, setItems] = useState<Item[]>([])
  const [active, setActive] = useState<Item>()
  const [asked, setAsked] = useState<string[]>([])
  const [brief, setBrief] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => { try { localStorage.setItem('draft', text) } catch { /* storage blocked */ } }, [text])

  const run = () => {
    const result = analyse(text)
    const top = result.filter(i => i.status !== 'Confirmed').sort((a, b) => a.priority - b.priority).slice(0, 6).map(i => i.question)
    setItems(result); setAsked(top); setBrief(draft(result, top)); setActive(undefined); setNote('')
  }
  const edit = (value: string) => { setText(value); setItems([]) }
  const toggle = (q: string) => {
    const next = asked.includes(q) ? asked.filter(x => x !== q) : [...asked, q]
    setAsked(next); setBrief(draft(items, next)); setNote('')
  }
  const copy = () => navigator.clipboard.writeText(brief).then(() => setNote('Copied'), () => setNote('Copy failed. Select the text and copy it.'))

  const at = active?.quote ? text.indexOf(active.quote) : -1

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
      <header>
        <h1 className="text-3xl font-bold">BriefReady 360</h1>
        <p className="mt-1">Paste a client’s message and see what’s still undecided before you quote.</p>
      </header>

      <section className={panel}>
        <label htmlFor="msg" className="font-bold">Client message</label>
        <textarea id="msg" rows={5} value={text} onChange={e => edit(e.target.value)} className="my-3 w-full rounded border border-slate-300 p-3" />
        <div className="flex flex-wrap gap-3">
          <button className={button} disabled={!text.trim()} onClick={run}>Analyse message</button>
          <button className="underline" onClick={() => edit(sample)}>Use sample message</button>
        </div>
      </section>

      {items.length > 0 && <>
        <section className={panel}>
          <h2 className="text-xl font-bold">Scope check: {clarity(items)}% clear</h2>
          <p className="my-3 whitespace-pre-wrap rounded bg-slate-100 p-3">
            {at < 0 ? text : <>{text.slice(0, at)}<mark className="bg-yellow-300">{active!.quote}</mark>{text.slice(at + active!.quote!.length)}</>}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {items.map(i => (
              <button key={i.label} onClick={() => setActive(i)} aria-pressed={active?.label === i.label} className={`border-l-4 p-3 text-left ${tone[i.status]}`}>
                <b>{i.label}</b>: {i.status}
                <span className="block text-sm">{i.quote ? `“${i.quote}”` : 'Not mentioned'}</span>
              </button>
            ))}
          </div>
        </section>

        <section className={panel}>
          <h2 className="mb-3 text-xl font-bold">Questions to ask</h2>
          {items.filter(i => i.status !== 'Confirmed').sort((a, b) => a.priority - b.priority).map(i => (
            <label key={i.label} className="flex gap-3 py-1">
              <input type="checkbox" checked={asked.includes(i.question)} onChange={() => toggle(i.question)} />
              <span>{i.question} <small className="text-slate-500">(P{i.priority})</small></span>
            </label>
          ))}
        </section>

        <section className={panel}>
          <h2 className="text-xl font-bold">Draft brief</h2>
          <p className="text-sm text-slate-600">Changing the questions above rebuilds this text.</p>
          <textarea aria-label="Draft brief" rows={18} value={brief} onChange={e => { setBrief(e.target.value); setNote('') }} className="my-3 w-full rounded border border-slate-300 p-3" />
          <button className={button} onClick={copy}>Copy brief</button>
          <span role="status" className="ml-3">{note}</span>
        </section>
      </>}
    </main>
  )
}
