import { useEffect, useState } from 'react'
import { db, check, useUser, Report } from './Account'

export default function Comments({ id }) {
  const user = useUser()
  const [open, setOpen] = useState(false)
  const [list, setList] = useState([])
  const [body, setBody] = useState('')
  const [msg, setMsg] = useState('')
  const run = async job => { try { setMsg(''); await job() } catch { setMsg('Something went wrong. Try again.') } }
  const load = async () => setList(check(await db.from('comments').select('*').eq('video_id', id).eq('hidden', false).order('created_at', { ascending: false }).limit(50)))
  useEffect(() => { if (open && db) run(load) }, [open])
  const post = () => run(async () => {
    if (!body.trim()) return
    check(await db.from('comments').insert({ video_id: id, body: body.trim() }))
    setBody('')
    await load()
  })
  const remove = c => run(async () => { check(await db.from('comments').delete().eq('id', c.id)); await load() })
  return <div className="card">
    <button className="item" onClick={() => setOpen(!open)}>{open ? 'Hide comments' : 'Comments'}</button>
    {open && <>
      {user
        ? <div className="row"><input maxLength="300" placeholder={`Comment as ${user.user_metadata.name}`} value={body} onChange={e => setBody(e.target.value)} /><button style={{ flex: 0 }} onClick={post}>Post</button></div>
        : <small>{db ? 'Log in on the Me tab to comment.' : 'Comments need Supabase (config.js).'}</small>}
      <small>{msg}</small>
      {list.map(c => <div key={c.id} className="row">
        <span><b>{c.name}</b> {c.body}</span>
        {c.user_id === user?.id
          ? <button style={{ flex: 0 }} onClick={() => remove(c)}>Delete</button>
          : <span style={{ flex: 0 }}><Report target={{ comment_id: c.id }} /></span>}
      </div>)}
    </>}
  </div>
}
