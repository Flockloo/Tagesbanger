import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY } from './config'

export const db = SUPABASE_URL ? createClient(SUPABASE_URL, SUPABASE_KEY) : null
export const check = r => { if (r.error) throw r.error; return r.data }

export function useUser() {
  const [user, setUser] = useState(null)
  useEffect(() => {
    if (!db) return
    const { data } = db.auth.onAuthStateChange((_, s) => setUser(s && !s.user.is_anonymous ? s.user : null))
    return () => data.subscription.unsubscribe()
  }, [])
  return user
}

export function Report({ target }) {
  const user = useUser()
  const [label, setLabel] = useState('Report')
  const send = async () => {
    if (!user) return setLabel('Log in (Me tab) to report')
    const { error } = await db.from('reports').insert(target)
    setLabel(error && error.code !== '23505' ? 'Try again' : 'Reported')
  }
  return <button onClick={send}>{label}</button>
}

// only visible to the owner (admins table)
function Inbox() {
  const [list, setList] = useState(null)
  const [pending, setPending] = useState([])
  const [ideas, setIdeas] = useState([])
  const [info, setInfo] = useState('')
  const load = async () => {
    if (!check(await db.rpc('is_admin'))) return
    setList(check(await db.from('reports').select('video_id, comment_id, comments(name, body)')))
    setPending(check(await db.from('videos').select('*').eq('status', 'pending').order('views', { ascending: false }).limit(20)))
    setIdeas(check(await db.from('ideas').select('*').eq('status', 'pending').order('created_at')))
  }
  useEffect(() => { load().catch(() => {}) }, [])
  const decide = async (r, remove) => {
    const key = r.video_id ? 'video_id' : 'comment_id'
    if (remove) check(r.video_id
      ? await db.from('blocked').insert({ video_id: r.video_id })
      : await db.from('comments').update({ hidden: true }).eq('id', r.comment_id))
    check(await db.from('reports').delete().eq(key, r[key]))
    await load()
  }
  const judgeIdea = async (i, status) => { check(await db.from('ideas').update({ status }).eq('id', i.id)); await load() }
  const judge = async (v, status) => { check(await db.from('videos').update({ status }).eq('id', v.id)); await load() }
  const findNow = async () => {
    setInfo('Searching…')
    const { data, error } = await db.functions.invoke('daily')
    setInfo(error ? error.message : data.error || `Found ${data.videos} videos and ${data.shorts} shorts for "${data.theme}". Reload to see the shorts.`)
    await load().catch(() => {})
  }
  if (!list) return null
  const items = [...new Map(list.map(r => [r.video_id || r.comment_id, r])).values()]
  return <><div className="card">
    <h3>New videos ({pending.length})</h3>
    <button className="item" onClick={findNow}>Find new videos now</button>
    <small>{info}</small>
    {pending.map(v => <div key={v.id} className="row">
      <span><a style={{ color: 'inherit' }} href={'https://youtu.be/' + v.id} target="_blank" rel="noreferrer">{v.title}</a><small>{Number(v.views).toLocaleString('en')} views · {v.year}</small></span>
      <button style={{ flex: 0 }} onClick={() => judge(v, 'approved').catch(() => {})}>OK</button>
      <button style={{ flex: 0 }} onClick={() => judge(v, 'rejected').catch(() => {})}>No</button>
    </div>)}
  </div><div className="card">
    <h3>Theme ideas ({ideas.length})</h3>
    {ideas.map(i => <div key={i.id} className="row">
      <span>{i.text}</span>
      <button style={{ flex: 0 }} onClick={() => judgeIdea(i, 'approved').catch(() => {})}>OK</button>
      <button style={{ flex: 0 }} onClick={() => judgeIdea(i, 'rejected').catch(() => {})}>No</button>
    </div>)}
  </div><div className="card">
    <h3>Reports ({items.length})</h3>
    {items.map(r => <div key={r.video_id || r.comment_id} className="row">
      <span>{r.video_id
        ? <a style={{ color: 'inherit' }} href={'https://youtu.be/' + r.video_id} target="_blank" rel="noreferrer">Short {r.video_id}</a>
        : `${r.comments?.name}: ${r.comments?.body}`}</span>
      <button style={{ flex: 0 }} onClick={() => decide(r, true).catch(() => {})}>Remove</button>
      <button style={{ flex: 0 }} onClick={() => decide(r, false).catch(() => {})}>Keep</button>
    </div>)}
  </div></>
}

export default function Account() {
  const user = useUser()
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [isNew, setNew] = useState(false)
  const [msg, setMsg] = useState('')
  if (!db) return <p>Accounts need Supabase. Add URL and key in src/config.js.</p>
  if (user) return <>
    <h2>{user.user_metadata.name}</h2>
    <small>{user.email}</small>
    <button className="item" onClick={() => db.auth.signOut()}>Log out</button>
    <Inbox />
  </>
  const field = (key, type, label) => <input className="item" type={type} placeholder={label} value={f[key]} onChange={e => setF({ ...f, [key]: e.target.value })} />
  const submit = async () => {
    const { email, password } = f
    const name = f.name.trim()
    if (isNew && name.length < 2) return setMsg('Pick a name (2+ characters).')
    const r = isNew
      ? await db.auth.signUp({ email, password, options: { data: { name } } })
      : await db.auth.signInWithPassword({ email, password })
    setMsg(r.error ? r.error.message : r.data.session ? '' : 'Please confirm your email first.')
  }
  return <>
    <h2>{isNew ? 'Create account' : 'Log in'}</h2>
    {isNew && field('name', 'text', 'Channel name')}
    {field('email', 'email', 'Email')}
    {field('password', 'password', 'Password (6+ characters)')}
    <button className="item on" onClick={submit}>{isNew ? 'Sign up' : 'Log in'}</button>
    <button className="item" onClick={() => { setNew(!isNew); setMsg('') }}>{isNew ? 'I have an account' : 'Create account'}</button>
    <small>{msg}</small>
  </>
}
