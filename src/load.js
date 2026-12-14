import { VIDEOS } from './data'
import { db } from './Account'

export const BANGERS = {}
export async function load() {
  if (!db) return
  const [v, b] = await Promise.all([db.from('videos').select('*').eq('status', 'approved'), db.from('bangers').select('*')])
  for (const x of v.data || []) if (!VIDEOS.some(y => y.id === x.id)) VIDEOS.push({ ...x, viral: x.views >= 100000, nostalgia: x.year < 2016 })
  for (const x of b.data || []) BANGERS[x.day] = x.video_id
}
