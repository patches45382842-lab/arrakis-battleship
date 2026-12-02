import { useState } from 'react'
import {
  coordLabel,
  isSunk,
  markAt,
  sameCoord,
  shipAt,
  type Board,
  type Coord,
  type GameState,
} from '../game'
import { FleetStatus } from './FleetStatus'
import { GameLog } from './GameLog'
import { Grid, type CellView } from './Grid'

interface BattleProps {
  game: GameState
  onFire: (coord: Coord) => void
}

function cellView(
  board: Board,
  coord: Coord,
  game: GameState,
  revealShips: boolean,
  revealAtEnd = false,
): CellView {
  const classes: string[] = []
  const mark = markAt(board, coord)
  const ship = shipAt(board.ships, coord)
  let description = revealShips ? 'open sand' : 'unexplored'
  if (revealShips && ship) {
    classes.push('ship')
    description = `your ${ship.name}`
  } else if (revealAtEnd && ship) {
    classes.push('ship', 'revealed')
    description = `enemy ${ship.name}`
  }
  if (mark === 'miss') {
    classes.push('miss')
    description = 'miss'
  } else if (mark === 'hit' && ship) {
    const sunk = isSunk(board, ship)
    classes.push(sunk ? 'sunk' : 'hit')
    description = sunk ? `sunk ${ship.name}` : revealShips ? `hit on your ${ship.name}` : 'hit'
  }
  if (game.pendingWorm?.some((c) => sameCoord(c, coord))) {
    classes.push('worm-warning')
    description += ', wormsign'
  }
  if (game.lastWorm?.some((c) => sameCoord(c, coord))) classes.push('worm-strike')
  const last = game.lastShot
  if (last && sameCoord(last.coord, coord) && (last.side === 'player') !== revealShips) {
    classes.push('last-shot')
  }
  return { classes, description }
}

export function Battle({ game, onFire }: BattleProps) {
  const [aim, setAim] = useState<Coord | null>(null)
  const yourTurn = game.phase === 'playerTurn'

  let status = yourTurn ? 'Your turn. Fire on the enemy dunes.' : 'The enemy is taking aim…'
  if (game.phase === 'over') status = 'The battle is over.'

  return (
    <div className="battle">
      <p className="status banner" role="status">
        {status}
        {game.pendingWorm && (
          <span className="wormsign">
            {' '}
            Wormsign at {coordLabel(game.pendingWorm[0]!)}–{coordLabel(game.pendingWorm.at(-1)!)}:
            the worm strikes both fleets at the end of this turn.
          </span>
        )}
      </p>
      <div className="boards">
        <section className={`panel board-panel${yourTurn ? ' your-turn' : ''}`}>
          <h2>
            Enemy dunes {aim && yourTurn && <span className="aim">aiming {coordLabel(aim)}</span>}
          </h2>
          <Grid
            label="Enemy dunes: choose a cell to fire on"
            cell={(c) => cellView(game.ai, c, game, false, game.phase === 'over')}
            onActivate={onFire}
            onHover={setAim}
            active={yourTurn}
          />
          <FleetStatus board={game.ai} />
        </section>
        <section className="panel board-panel">
          <h2>Your dunes</h2>
          <Grid
            label="Your dunes"
            cell={(c) => cellView(game.player, c, game, true)}
            active={false}
          />
          <FleetStatus board={game.player} />
        </section>
        <GameLog entries={game.log} />
      </div>
    </div>
  )
}
