import { useEffect, useRef } from 'react'
import type { Winner } from '../game'

const COPY: Record<Winner, { title: string; body: string }> = {
  player: { title: 'Victory', body: 'The enemy fleet is lost to the desert. The spice must flow.' },
  ai: { title: 'Defeat', body: 'Your fleet is lost to the desert.' },
  draw: { title: 'The desert wins', body: 'Shai-Hulud swallowed the last ships on both sides.' },
}

export function EndScreen({ winner, onPlayAgain }: { winner: Winner; onPlayAgain: () => void }) {
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => button.current?.focus(), [])
  const copy = COPY[winner]
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="end-title">
      <div className={`end-card end-${winner}`}>
        <h2 id="end-title">{copy.title}</h2>
        <p>{copy.body}</p>
        <button ref={button} type="button" className="primary" onClick={onPlayAgain}>
          Play again
        </button>
      </div>
    </div>
  )
}
