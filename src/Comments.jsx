import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY } from './config'

const db = SUPABASE_URL ? createClient(SUPABASE_URL, SUPABASE_KEY) : null
const read = () => { try { return JSON.parse(localStorage.getItem('tbc')) || [] } catch { return [] } }
const write = v => { try { localStorage.setItem('tbc', JSON.stringify(v)) } catch {} }
const check = r => { if (r.error) throw r.error; return r.data }
async function me() {
  const { session } = check(await db.auth.getSession())
  return session ? session.user.id : check(await db.auth.signInAnonymously()).user.id
}

export default function Comments({ id }) {
  const [open, setOpen] = useState(false)
  const [list, setList] = useState([])
  const [uid, setUid] = useState('local')
  const [name, setName] = useState('')
  const [body, setBody] = useState('')
  const [msg, setMsg] = useState('')
  const run = async job => { try { setMsg(''); await job() } catch { setMsg('Something went wrong. Try again.') } }
  const load = async () => {
    if (!db) return setList(read().filter(c => c.video_id === id))
    setUid(await me())
    setList(check(await db.from('comments').select('*').eq('video_id', id).order('created_at', { ascending: false }).limit(50)))
  }
  useEffect(() => { setList([]); if (open) run(load) }, [id, open])
  const post = () => run(async () => {
    const c = { video_id: id, name: name.trim() || 'Anonymous', body: body.trim() }
    if (!c.body) return
    if (db) { await me(); check(await db.from('comments').insert(c)) }
    else write([{ ...c, id: Date.now(), user_id: 'local' }, ...read()])
    setBody('')
    await load()
  })
  const remove = c => run(async () => {
    if (db) check(await db.from('comments').delete().eq('id', c.id))
    else write(read().filter(x => x.id !== c.id))
    await load()
  })
  const report = c => run(async () => {
    check(await db.from('reports').insert({ comment_id: c.id }))
    setMsg('Reported. Thank you.')
  })
  return <div className="card">
    <button className="item" onClick={() => setOpen(!open)}>{open ? 'Hide comments' : 'Comments'}</button>
    {open && <>
      <input className="item" maxLength="20" placeholder="Your name" value={name} onChange={e => setName(e.target.value)} />
      <div className="row"><input maxLength="300" placeholder="Add a comment" value={body} onChange={e => setBody(e.target.value)} /><button style={{ flex: 0 }} onClick={post}>Post</button></div>
      <small>{msg}{!db && ' Test mode: only you can see comments.'}</small>
      {list.map(c => <div key={c.id} className="row">
        <span><b>{c.name}</b> {c.body}</span>
        <button style={{ flex: 0 }} onClick={() => c.user_id === uid ? remove(c) : report(c)}>{c.user_id === uid ? 'Delete' : 'Report'}</button>
      </div>)}
    </>}
  </div>
}
