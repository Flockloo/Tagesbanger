import { useEffect, useState } from 'react'
import { db, check, useUser } from './Account'

const monday = () => { const d = new Date(); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10) }

// every 2nd week the viewers choose: vote in the week before
export default function Vote() {
  const user = useUser()
  const week = monday()
  const n = Math.round((Date.parse(week) - Date.UTC(2026, 10, 30)) / 6048e5)
  const [ideas, setIdeas] = useState([])
  const [counts, setCounts] = useState({})
  const [mine, setMine] = useState(null)
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const friday = new Date(week + 'T20:00:00')
  friday.setDate(friday.getDate() + 4)
  const left = Math.floor((friday - Date.now()) / 60000)
  const load = async () => {
    setIdeas(check(await db.from('ideas').select('*').eq('week', week).order('created_at')))
    setCounts(Object.fromEntries(check(await db.rpc('vote_counts', { w: week })).map(x => [x.idea_id, Number(x.n)])))
    if (user) setMine(check(await db.from('votes').select('idea_id').eq('week', week))[0]?.idea_id ?? null)
  }
  useEffect(() => { if (db && n % 2 === 0) load().catch(() => {}) }, [user?.id])
  if (n % 2 !== 0) return null
  const run = async job => { try { setMsg(''); await job(); await load() } catch { setMsg('Did not work. Try again.') } }
  const vote = id => run(async () => check(await db.from('votes').insert({ week, idea_id: id })))
  const suggest = () => run(async () => {
    if (text.trim().length < 3) return
    check(await db.from('ideas').insert({ week, text: text.trim() }))
    setText('')
    setMsg('Sent. It shows up after approval.')
  })
  const open = left > 0
  return <div className="card">
    <h3>Vote for next week’s theme</h3>
    <small>{open ? `Closes Friday 20:00 · ${Math.floor(left / 1440)}d ${Math.floor(left / 60) % 24}h ${left % 60}m` : 'Voting closed. The winner becomes next week’s theme.'}</small>
    {!db ? <small>Needs Supabase.</small> : !user && <small>Log in on the Me tab to vote or suggest.</small>}
    {ideas.filter(i => i.status === 'approved').map(i => <button key={i.id} className="item" disabled={!user || mine !== null || !open}
      style={mine === i.id ? { background: 'var(--acc)', color: 'var(--on)' } : undefined} onClick={() => vote(i.id)}>
      {i.text}<small>{counts[i.id] || 0} votes{mine === i.id ? ' · your vote' : ''}</small></button>)}
    {user && open && <div className="row"><input maxLength="40" placeholder="Suggest a theme" value={text} onChange={e => setText(e.target.value)} /><button style={{ flex: 0 }} onClick={suggest}>Send</button></div>}
    {ideas.filter(i => i.status === 'pending' && i.user_id === user?.id).map(i => <small key={i.id}>“{i.text}” is waiting for approval</small>)}
    <small>{msg}</small>
  </div>
}
