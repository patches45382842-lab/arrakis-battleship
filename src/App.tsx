import { useEffect, useState } from 'react'
import { Battle } from './components/Battle'
import { EndScreen } from './components/EndScreen'
import { Placement } from './components/Placement'
import {
  aiFire,
  newGame,
  playerFire,
  type Coord,
  type Difficulty,
  type GameState,
  type Ship,
} from './game'

const params = new URLSearchParams(window.location.search)
/** `?aiDelay=50` speeds up automated browser tests. */
const AI_DELAY_MS = Number(params.get('aiDelay') ?? 700)

function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]!
}

/** `?seed=123` makes a game reproducible. */
function initialSeed(): number | null {
  const raw = params.get('seed')
  const n = raw === null ? NaN : Number(raw)
  return Number.isFinite(n) ? n >>> 0 : null
}

export default function App() {
  const [ships, setShips] = useState<Ship[]>([])
  const [difficulty, setDifficulty] = useState<Difficulty>('hard')
  const [game, setGame] = useState<GameState | null>(null)

  useEffect(() => {
    if (game?.phase !== 'aiTurn') return
    const timer = setTimeout(() => setGame((g) => (g ? aiFire(g) : g)), AI_DELAY_MS)
    return () => clearTimeout(timer)
  }, [game])

  const start = () => setGame(newGame(ships, difficulty, initialSeed() ?? randomSeed()))
  const fire = (coord: Coord) => setGame((g) => (g ? playerFire(g, coord) : g))
  const backToPlacement = () => setGame(null)

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          Arrakis <span>Battleship</span>
        </h1>
        {game && (
          <div className="header-actions">
            <span className="muted">{game.difficulty === 'hard' ? 'Hard' : 'Easy'} opponent</span>
            <button type="button" onClick={backToPlacement}>
              New game
            </button>
          </div>
        )}
      </header>

      <main>
        {game ? (
          <Battle game={game} onFire={fire} />
        ) : (
          <Placement
            ships={ships}
            onShipsChange={setShips}
            difficulty={difficulty}
            onDifficultyChange={setDifficulty}
            onStart={start}
            randomSeed={randomSeed}
          />
        )}
      </main>

      {game?.phase === 'over' && game.winner && (
        <EndScreen winner={game.winner} onPlayAgain={backToPlacement} />
      )}

      <footer className="muted">
        Every 5 turns a sandworm swallows 3 cells, damaging ships on both sides. Arrow keys move,
        Enter fires, R rotates.
      </footer>
    </div>
  )
}
