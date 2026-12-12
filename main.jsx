import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

// Test video: "Me at the zoo", the first YouTube upload
const VIDEO_ID = 'jNQXAC9IVRw'
const PLAYER = import.meta.env.VITE_PLAYER_URL || './player.html'

function App() {
  const [run, setRun] = useState(0)
  return (
    <main>
      <h1>Tagesbanger</h1>
      <p>Test build: one video, straight from 2005.</p>
      <iframe key={run} title="Video player" src={`${PLAYER}?v=${VIDEO_ID}`}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
      <button onClick={() => setRun(run + 1)}>Reload player</button>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
