import { VIDEOS } from './data'
import { db } from './Account'

export const BANGERS = {}
export const WEEK = { theme: null }
export async function load() {
  if (!db) return
  const [v, b, t] = await Promise.all([
    db.from('videos').select('*').eq('status', 'approved'),
    db.from('bangers').select('*'),
    db.from('themes').select('*').order('week', { ascending: false }).limit(1),
  ])
  for (const x of v.data || []) if (!VIDEOS.some(y => y.id === x.id)) VIDEOS.push({ ...x, viral: x.views >= 100000, nostalgia: x.year < 2016 })
  for (const x of b.data || []) BANGERS[x.day] = x.video_id
  WEEK.theme = t.data?.[0] || null
}
