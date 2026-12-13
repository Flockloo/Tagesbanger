import { SHORTS } from './config'
// Test data only (famous real videos). The checked list replaces this.
export const VIDEOS = [
  { id: 'jNQXAC9IVRw', title: 'Me at the zoo', year: 2005, genre: 'Vlog', nostalgia: true, note: 'Where it all started.' },
  { id: 'J---aiyznGQ', title: 'Keyboard Cat', year: 2007, genre: 'Animals', viral: true, note: 'Play him off!' },
  { id: 'dQw4w9WgXcQ', title: 'Never Gonna Give You Up', year: 2009, genre: 'Music', viral: true, nostalgia: true, note: 'You knew it was coming.' },
  { id: 'QH2-TGUlwu4', title: 'Nyan Cat', year: 2011, genre: 'Meme', viral: true, note: 'Rainbow, forever.' },
  { id: '9bZkp7q19f0', title: 'Gangnam Style', year: 2012, genre: 'Music', viral: true, note: 'Everybody did the horse dance.' },
]
export const THEMES = [
  { name: 'German YouTube', era: '2010–2015', info: 'Y-Titty, ApeCrime, Gronkh' },
  { name: 'Harlem Shake', era: '2013', info: 'Calm. Then chaos.' },
  { name: 'Bottle Flip', era: '2016', info: 'Nailed it.' },
]
export const IDEAS = ['Let’s Plays 2012', 'Vine compilations', 'Old song parodies']

// Shorts links from config.js
for (const url of SHORTS) {
  const id = url.match(/(?:shorts\/|v=|youtu\.be\/)([\w-]{11})/)?.[1]
  if (id) VIDEOS.push({ id, title: 'Short', year: 2021, genre: 'Short', short: true, note: 'A short classic.' })
}
