import { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { VIDEOS, THEMES, IDEAS } from './data'
import './style.css'
import { load, BANGERS, WEEK } from './load'
import Comments from './Comments'
import Account, { db as sb, Report } from './Account'

const PLAYER = import.meta.env.VITE_PLAYER_URL || './player.html'
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
// shuffled once: no repeats until every video had its day
const order = () => VIDEOS.filter(v => !v.short).sort((a, b) => hash(a.id) - hash(b.id))
const dayNo = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 1)) / 864e5)
const top = () => document.querySelector('main')?.scrollTo(0, 0)
const INIT = { known: [], mixes: [{ name: 'Favorites', ids: [] }], vote: null, mine: [], time: '18:00' }

function useStore() {
  const [db, setDb] = useState(() => { try { return { ...INIT, ...JSON.parse(localStorage.getItem('tb')) } } catch { return INIT } })
  useEffect(() => { try { localStorage.setItem('tb', JSON.stringify(db)) } catch {} }, [db])
  return [db, setDb]
}

function Watch({ v, db, setDb, tall, auto, below }) {
  if (!v) return <p>No videos from this time yet.</p>
  const known = db.known.includes(v.id)
  const addTo = i => setDb({ ...db, mixes: db.mixes.map((m, j) => j === i && !m.ids.includes(v.id) ? { ...m, ids: [...m.ids, v.id] } : m) })
  return <section>
    <div className={tall ? 'player tall' : 'player'}>
      <iframe key={v.id} title={v.title} src={`${PLAYER}?v=${v.id}${auto ? '&a=1' + (Capacitor.isNativePlatform() ? '' : '&m=1') : ''}`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
    </div>
    {below}
    <h2>{v.title}</h2>
    <small>{v.year} · {v.genre}</small>
    <div className="row">
      <button disabled={known} onClick={() => setDb({ ...db, known: [...db.known, v.id] })}>Kenn ich noch! {known ? 1 : 0}</button>
      <select value="" onChange={e => addTo(Number(e.target.value))}>
        <option value="" disabled>+ Mixtape</option>
        {db.mixes.map((m, i) => <option key={i} value={i}>{m.name} ({m.ids.length})</option>)}
      </select>
    </div>
    <Comments key={v.id} id={v.id} />
  </section>
}

const List = ({ items, onPick }) => items.length
  ? items.map(v => <button key={v.id} className="item" onClick={() => { onPick(v); top() }}>{v.title}<small>{v.year} · {v.genre}</small></button>)
  : <p>Nothing here yet.</p>

function Reminder({ db, setDb }) {
  const [msg, setMsg] = useState('')
  const save = async () => {
    if (!Capacitor.isNativePlatform()) return setMsg('Reminders only work in the iPhone app.')
    if (!db.time) return
    const [hour, minute] = db.time.split(':').map(Number)
    const { display } = await LocalNotifications.requestPermissions()
    if (display !== 'granted') return setMsg('Please allow notifications in Settings.')
    await LocalNotifications.schedule({ notifications: [{ id: 1, title: 'Tagesbanger', body: 'Dein Banger ist da', schedule: { on: { hour, minute } } }] })
    setMsg(`Daily at ${db.time}.`)
  }
  return <details className="card"><summary>Daily reminder</summary>
    <div className="row"><input type="time" value={db.time} onChange={e => setDb({ ...db, time: e.target.value })} /><button onClick={save}>Save</button></div>
    <small>{msg}</small>
  </details>
}

function Mixtapes({ db, setDb, play }) {
  const [text, setText] = useState('')
  const [out, setOut] = useState('')
  const share = s => { setOut(s); navigator.clipboard?.writeText(s).catch(() => {}) }
  const add = () => {
    const t = text.trim()
    if (!t) return
    let mix = { name: t, ids: [] }
    try {
      const x = JSON.parse(decodeURIComponent(atob(t)))
      mix = { name: String(x.name), ids: x.ids.filter(id => VIDEOS.some(v => v.id === id)) }
    } catch {}
    setDb({ ...db, mixes: [...db.mixes, mix] })
    setText('')
  }
  return <details className="card"><summary>My mixtapes</summary>
    {db.mixes.map((m, i) => <div key={i}>
      <h3>{m.name}</h3>
      <List items={VIDEOS.filter(v => m.ids.includes(v.id))} onPick={play} />
      <div className="row">
        <button onClick={() => share(btoa(encodeURIComponent(JSON.stringify(m))))}>Share code</button>
        <button onClick={() => share(m.ids.map(id => 'https://youtu.be/' + id).join('\n'))}>Link list</button>
      </div>
    </div>)}
    {out && <textarea readOnly rows="3" value={out} />}
    <div className="row"><input placeholder="New name or share code" value={text} onChange={e => setText(e.target.value)} /><button onClick={add}>Add</button></div>
  </details>
}

function Today(p) {
  const today = Math.max(dayNo(new Date()), 0)
  const [day, setDay] = useState(today)
  const [pick, setPick] = useState(null)
  const banger = n => VIDEOS.find(v => v.id === BANGERS[new Date(2026, 11, 1 + n).toLocaleDateString('sv')]) || order()[n % order().length]
  const v = pick || banger(day)
  return <>
    <Watch v={v} {...p} />
    {!pick && <p className="card">{v.note}</p>}
    <h3>Calendar</h3>
    <div className="cal">{Array.from({ length: today + 1 }, (_, n) =>
      <button key={n} className={n === day ? 'on' : ''} onClick={() => { setDay(n); setPick(null); top() }}>
        {new Date(2026, 11, 1 + n).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
      </button>)}
    </div>
    <Mixtapes {...p} play={setPick} />
    <Reminder {...p} />
  </>
}

function Shorts(p) {
  const list = p.vids.filter(v => v.short)
  const [i, setI] = useState(0)
  const [y, setY] = useState(0)
  const go = d => setI((i + d + list.length) % list.length)
  const end = e => { const d = y - e.changedTouches[0].clientY; if (Math.abs(d) > 40) go(Math.sign(d)) }
  if (!list.length) return <p>No Shorts yet. Add links in src/config.js.</p>
  const swipe = <div className="swipe" onTouchStart={e => setY(e.touches[0].clientY)} onTouchEnd={end}>
    <button onClick={() => go(-1)}>Prev</button><span>Swipe here ↕</span><button onClick={() => go(1)}>Next</button>
  </div>
  const cur = list[i % list.length]
  const below = <>{swipe}<div className="row"><Report key={cur.id} target={{ video_id: cur.id }} /></div></>
  return <Watch v={cur} tall auto below={below} {...p} />
}

const nextFriday = () => {
  const d = new Date()
  d.setDate(d.getDate() + (5 - d.getDay() + 7) % 7)
  d.setHours(20, 0, 0, 0)
  if (d < new Date()) d.setDate(d.getDate() + 7)
  return d
}

function Week(p) {
  const { db, setDb } = p
  const week = Math.floor((Math.max(dayNo(new Date()), 0) + 1) / 7)
  const wt = WEEK.theme
  const audience = !wt && week % 2 === 0
  const [theme, setTheme] = useState(Math.floor(week / 2) % THEMES.length)
  const list = wt ? VIDEOS.filter(v => v.theme === wt.id) : VIDEOS
  const [sel, setSel] = useState(list[0])
  const [text, setText] = useState('')
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 30000); return () => clearInterval(t) }, [])
  const min = Math.floor((nextFriday() - new Date()) / 60000)
  const voted = db.vote?.week === week
  const t = wt ? { name: wt.name, era: `${wt.era_from}–${wt.era_to}`, info: wt.info } : audience ? { name: db.vote?.idea || IDEAS[0], era: 'Audience pick', info: 'You voted for it.' } : THEMES[theme]
  const send = () => { if (text.trim()) { setDb({ ...db, mine: [...db.mine, text.trim()] }); setText('') } }
  return <>
    <h2>{t.name} <small>{t.era} · {t.info}</small></h2>
    {!wt && <div className="row">{THEMES.map((x, n) => <button key={n} className={n === theme ? 'on' : ''} onClick={() => setTheme(n)}>{x.name}</button>)}</div>}
    <Watch v={sel} {...p} />
    {!wt && <small>Test videos as placeholders.</small>}
    <List items={list} onPick={setSel} />
    {!audience && <div className="card">
      <h3>Vote for next week</h3>
      <small>Closes Friday 20:00 · {Math.floor(min / 1440)}d {Math.floor(min / 60) % 24}h {min % 60}m</small>
      {IDEAS.map(x => <button key={x} className="item" disabled={voted} onClick={() => setDb({ ...db, vote: { week, idea: x } })}>{x}{voted && db.vote.idea === x ? ' ✓' : ''}</button>)}
      <div className="row"><input placeholder="Suggest a theme" value={text} onChange={e => setText(e.target.value)} /><button onClick={send}>Send</button></div>
      {db.mine.map((m, n) => <small key={n}>“{m}” is waiting for approval</small>)}
    </div>}
  </>
}

function Search(p) {
  const [f, setF] = useState({ q: '', genre: '', era: '' })
  const [sel, setSel] = useState(null)
  const set = (k, v) => setF({ ...f, [k]: v })
  const [from, to] = f.era ? f.era.split('-').map(Number) : [0, 9999]
  const hits = p.vids.filter(v => v.title.toLowerCase().includes(f.q.toLowerCase()) && (!f.genre || v.genre === f.genre)
    && v.year >= from && v.year <= to && ['viral', 'nostalgia', 'short'].every(k => !f[k] || v[k]))
  return <>
    {sel && <Watch v={sel} {...p} />}
    <input placeholder="Search title" value={f.q} onChange={e => set('q', e.target.value)} />
    <div className="row">
      <select value={f.genre} onChange={e => set('genre', e.target.value)}>
        <option value="">All genres</option>
        {[...new Set(VIDEOS.map(v => v.genre))].map(g => <option key={g}>{g}</option>)}
      </select>
      <select value={f.era} onChange={e => set('era', e.target.value)}>
        <option value="">All eras</option><option>2005-2009</option><option>2010-2014</option><option>2015-2022</option>
      </select>
    </div>
    <div className="row">{[['viral', 'Viral'], ['nostalgia', 'Nostalgia'], ['short', 'Shorts']].map(([k, label]) =>
      <button key={k} className={f[k] ? 'on' : ''} onClick={() => set(k, !f[k])}>{label}</button>)}
    </div>
    <List items={hits} onPick={setSel} />
  </>
}

const TABS = { Today, Shorts, Week, Search, Me: Account }

function App() {
  const [tab, setTab] = useState('Today')
  const [year, setYear] = useState(null)
  const [db, setDb] = useStore()
  const [blocked, setBlocked] = useState([])
  useEffect(() => { sb?.from('blocked').select('video_id').then(r => setBlocked((r.data || []).map(x => x.video_id))) }, [tab])
  const vids = VIDEOS.filter(v => !blocked.includes(v.id) && (!year || Math.abs(v.year - year) <= 2))
  const era = !year ? 'now' : year < 2010 ? 'a' : year < 2015 ? 'b' : 'c'
  const Tab = TABS[tab]
  return <div className="app" data-era={era}>
    <header hidden={tab === 'Shorts'}>
      <h1>Tagesbanger</h1>
      <div className="row"><span>Time machine: {year || 'off'}</span>{year && <button onClick={() => setYear(null)}>Off</button>}</div>
      <input type="range" aria-label="Year" min="2005" max="2022" value={year || 2013} onChange={e => setYear(Number(e.target.value))} />
    </header>
    <main><Tab key={tab} db={db} setDb={setDb} vids={vids} /></main>
    <nav>{Object.keys(TABS).map(t => <button key={t} className={t === tab ? 'on' : ''} onClick={() => { setTab(t); top() }}>{t}</button>)}</nav>
  </div>
}

Promise.race([load(), new Promise(done => setTimeout(done, 4000))]).catch(() => {}).finally(() => createRoot(document.getElementById('root')).render(<App />))
