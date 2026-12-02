import type { Rng } from './rng'
import {
  BOARD_SIZE,
  FLEET,
  type Board,
  type CellMark,
  type Coord,
  type Orientation,
  type PublicCell,
  type Ship,
  type ShipSpec,
} from './types'

export function inBounds({ row, col }: Coord): boolean {
  return (
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    row >= 0 &&
    col >= 0 &&
    row < BOARD_SIZE &&
    col < BOARD_SIZE
  )
}

export function sameCoord(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col
}

export function shipCells(ship: Pick<Ship, 'origin' | 'orientation' | 'size'>): Coord[] {
  const cells: Coord[] = []
  for (let i = 0; i < ship.size; i++) {
    cells.push(
      ship.orientation === 'h'
        ? { row: ship.origin.row, col: ship.origin.col + i }
        : { row: ship.origin.row + i, col: ship.origin.col },
    )
  }
  return cells
}

export function emptyMarks(): CellMark[][] {
  return Array.from({ length: BOARD_SIZE }, () => Array<CellMark>(BOARD_SIZE).fill('empty'))
}

export function createBoard(ships: Ship[] = []): Board {
  return { ships, marks: emptyMarks() }
}

export function shipAt(ships: readonly Ship[], coord: Coord): Ship | undefined {
  return ships.find((s) => shipCells(s).some((c) => sameCoord(c, coord)))
}

export type PlacementError = 'out-of-bounds' | 'overlap'

/** Validates placing `ship` among `others`. A ship with the same id in `others` is ignored (moving/rotating). */
export function validatePlacement(others: readonly Ship[], ship: Ship): PlacementError | null {
  const cells = shipCells(ship)
  if (!cells.every(inBounds)) return 'out-of-bounds'
  const rest = others.filter((s) => s.id !== ship.id)
  if (cells.some((c) => shipAt(rest, c))) return 'overlap'
  return null
}

export function placeShip(
  ships: readonly Ship[],
  spec: ShipSpec,
  origin: Coord,
  orientation: Orientation,
): { ok: true; ships: Ship[] } | { ok: false; error: PlacementError } {
  const ship: Ship = { ...spec, origin, orientation }
  const error = validatePlacement(ships, ship)
  if (error) return { ok: false, error }
  return { ok: true, ships: [...ships.filter((s) => s.id !== spec.id), ship] }
}

export function rotateShip(
  ships: readonly Ship[],
  id: string,
): { ok: true; ships: Ship[] } | { ok: false; error: PlacementError } {
  const ship = ships.find((s) => s.id === id)
  if (!ship) throw new Error(`unknown ship ${id}`)
  return placeShip(ships, ship, ship.origin, ship.orientation === 'h' ? 'v' : 'h')
}

export function isFleetComplete(
  ships: readonly Ship[],
  fleet: readonly ShipSpec[] = FLEET,
): boolean {
  return (
    fleet.every((spec) => ships.some((s) => s.id === spec.id)) &&
    ships.every((s) => validatePlacement(ships, s) === null)
  )
}

export function randomFleet(rng: Rng, fleet: readonly ShipSpec[] = FLEET): Ship[] {
  for (;;) {
    let ships: Ship[] = []
    let failed = false
    for (const spec of fleet) {
      let placed = false
      for (let attempt = 0; attempt < 200 && !placed; attempt++) {
        const orientation: Orientation = rng.next() < 0.5 ? 'h' : 'v'
        const origin = { row: rng.int(BOARD_SIZE), col: rng.int(BOARD_SIZE) }
        const result = placeShip(ships, spec, origin, orientation)
        if (result.ok) {
          ships = result.ships
          placed = true
        }
      }
      if (!placed) {
        failed = true
        break
      }
    }
    if (!failed) return ships
  }
}

export function markAt(board: Board, { row, col }: Coord): CellMark {
  return board.marks[row]?.[col] ?? 'empty'
}

export function isSunk(board: Board, ship: Ship): boolean {
  return shipCells(ship).every((c) => markAt(board, c) === 'hit')
}

export function allSunk(board: Board): boolean {
  return board.ships.length > 0 && board.ships.every((s) => isSunk(board, s))
}

export function canFireAt(board: Board, coord: Coord): boolean {
  return inBounds(coord) && markAt(board, coord) === 'empty'
}

export type ShotResult =
  | { kind: 'invalid' }
  | { kind: 'miss'; board: Board }
  | { kind: 'hit'; board: Board; ship: Ship; sunk: boolean }

function withMark(board: Board, { row, col }: Coord, mark: CellMark): Board {
  const marks = board.marks.map((r) => r.slice())
  marks[row]![col] = mark
  return { ...board, marks }
}

export function fireAt(board: Board, coord: Coord): ShotResult {
  if (!canFireAt(board, coord)) return { kind: 'invalid' }
  const ship = shipAt(board.ships, coord)
  if (!ship) return { kind: 'miss', board: withMark(board, coord, 'miss') }
  const next = withMark(board, coord, 'hit')
  return { kind: 'hit', board: next, ship, sunk: isSunk(next, ship) }
}

/**
 * Damages any ship cell in `cells` that is not already hit. Empty water is left untouched.
 * Returns the new board and the ships that took fresh damage.
 */
export function damageCells(
  board: Board,
  cells: readonly Coord[],
): { board: Board; damaged: { ship: Ship; sunk: boolean }[] } {
  let next = board
  const touched: Ship[] = []
  for (const c of cells) {
    if (!inBounds(c)) continue
    const ship = shipAt(next.ships, c)
    if (!ship || markAt(next, c) === 'hit') continue
    next = withMark(next, c, 'hit')
    if (!touched.includes(ship)) touched.push(ship)
  }
  return { board: next, damaged: touched.map((ship) => ({ ship, sunk: isSunk(next, ship) })) }
}

/** The opponent's view of a board: ship positions hidden, sunk ships revealed as sunk. */
export function publicView(board: Board): PublicCell[][] {
  return board.marks.map((row, r) =>
    row.map((mark, c): PublicCell => {
      if (mark === 'empty') return 'unknown'
      if (mark === 'miss') return 'miss'
      const ship = shipAt(board.ships, { row: r, col: c })
      return ship && isSunk(board, ship) ? 'sunk' : 'hit'
    }),
  )
}
