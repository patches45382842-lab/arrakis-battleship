import { useEffect, useState } from 'react'
import {
  FLEET,
  createRng,
  isFleetComplete,
  placeShip,
  randomFleet,
  rotateShip,
  sameCoord,
  shipAt,
  shipCells,
  validatePlacement,
  type Coord,
  type Difficulty,
  type Orientation,
  type Ship,
} from '../game'
import { Grid, type CellView } from './Grid'

interface PlacementProps {
  ships: Ship[]
  onShipsChange: (ships: Ship[]) => void
  difficulty: Difficulty
  onDifficultyChange: (d: Difficulty) => void
  onStart: () => void
  randomSeed: () => number
}

function nextUnplaced(list: Ship[]): string | null {
  return FLEET.find((s) => !list.some((p) => p.id === s.id))?.id ?? null
}

const ERRORS = {
  'out-of-bounds': 'That runs off the edge of the dunes.',
  overlap: 'That overlaps another vessel.',
}

export function Placement({
  ships,
  onShipsChange,
  difficulty,
  onDifficultyChange,
  onStart,
  randomSeed,
}: PlacementProps) {
  const [selected, setSelected] = useState<string | null>(() => nextUnplaced(ships))
  const [orientation, setOrientation] = useState<Orientation>('h')
  const [hover, setHover] = useState<Coord | null>(null)
  const [message, setMessage] = useState('Pick a vessel, then click the dunes to place it.')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') setOrientation((o) => (o === 'h' ? 'v' : 'h'))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const spec = FLEET.find((s) => s.id === selected)
  const preview: Ship | null = spec && hover ? { ...spec, origin: hover, orientation } : null
  const previewCells = preview ? shipCells(preview) : []
  const previewOk = preview ? validatePlacement(ships, preview) === null : false

  const activate = (coord: Coord) => {
    const existing = shipAt(ships, coord)
    if (existing) {
      const r = rotateShip(ships, existing.id)
      if (r.ok) {
        onShipsChange(r.ships)
        setMessage(`${existing.name} rotated.`)
      } else setMessage(`No room to rotate the ${existing.name}. ${ERRORS[r.error]}`)
      return
    }
    if (!spec) {
      setMessage('All vessels placed. Click a vessel to rotate it, or select one to move it.')
      return
    }
    const r = placeShip(ships, spec, coord, orientation)
    if (!r.ok) {
      setMessage(ERRORS[r.error])
      return
    }
    onShipsChange(r.ships)
    const next = nextUnplaced(r.ships)
    setSelected(next)
    setMessage(next ? `${spec.name} placed.` : 'Fleet ready. Start the battle when you are.')
  }

  const cell = (coord: Coord): CellView => {
    const classes: string[] = []
    const ship = shipAt(ships, coord)
    let description = 'open sand'
    if (ship) {
      classes.push('ship')
      if (ship.id === selected) classes.push('selected')
      description = `your ${ship.name}`
    }
    if (previewCells.some((c) => sameCoord(c, coord)))
      classes.push(previewOk ? 'preview-ok' : 'preview-bad')
    return { classes, description }
  }

  const complete = isFleetComplete(ships)

  return (
    <div className="placement">
      <section className="panel board-panel">
        <h2>Deploy your fleet</h2>
        <Grid
          label="Your dunes: place ships"
          cell={cell}
          onActivate={activate}
          onHover={setHover}
          active
        />
        <p className="status" role="status">
          {message}
        </p>
      </section>

      <section className="panel controls">
        <h2>Vessels</h2>
        <ul className="dock">
          {FLEET.map((s) => {
            const placed = ships.some((p) => p.id === s.id)
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className={`dock-item${selected === s.id ? ' selected' : ''}${placed ? ' placed' : ''}`}
                  aria-pressed={selected === s.id}
                  onClick={() => setSelected(selected === s.id ? null : s.id)}
                >
                  <span className="pips" aria-hidden="true">
                    {'▮'.repeat(s.size)}
                  </span>
                  <span>
                    {s.name} ({s.size})
                  </span>
                  <span className="placed-mark">{placed ? 'placed' : ''}</span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="button-row">
          <button type="button" onClick={() => setOrientation((o) => (o === 'h' ? 'v' : 'h'))}>
            Rotate (R): {orientation === 'h' ? 'Horizontal' : 'Vertical'}
          </button>
          <button
            type="button"
            onClick={() => {
              onShipsChange(randomFleet(createRng(randomSeed())))
              setSelected(null)
              setMessage('Fleet scattered across the dunes.')
            }}
          >
            Randomize
          </button>
          <button
            type="button"
            onClick={() => {
              onShipsChange([])
              setSelected(FLEET[0]!.id)
              setMessage('Dunes cleared.')
            }}
          >
            Clear
          </button>
        </div>

        <fieldset className="difficulty">
          <legend>Opponent</legend>
          {(['easy', 'hard'] as const).map((d) => (
            <label key={d}>
              <input
                type="radio"
                name="difficulty"
                value={d}
                checked={difficulty === d}
                onChange={() => onDifficultyChange(d)}
              />
              {d === 'easy' ? 'Easy (random shots)' : 'Hard (hunt and target)'}
            </label>
          ))}
        </fieldset>

        <button type="button" className="primary" disabled={!complete} onClick={onStart}>
          Start battle
        </button>
      </section>
    </div>
  )
}
