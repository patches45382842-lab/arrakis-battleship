import { isSunk, type Board } from '../game'

export function FleetStatus({ board }: { board: Board }) {
  return (
    <ul className="fleet-status">
      {board.ships.map((s) => {
        const sunk = isSunk(board, s)
        return (
          <li key={s.id} className={sunk ? 'sunk' : ''}>
            <span className="pips" aria-hidden="true">
              {'▮'.repeat(s.size)}
            </span>{' '}
            {s.name}
            {sunk && <span className="visually-hidden"> (sunk)</span>}
          </li>
        )
      })}
    </ul>
  )
}
