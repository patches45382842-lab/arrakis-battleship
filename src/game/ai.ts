import type { Rng } from './rng'
import { BOARD_SIZE, type Coord, type Difficulty, type PublicCell } from './types'

const DIRS: readonly Coord[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
]

function cellAt(view: PublicCell[][], row: number, col: number): PublicCell | undefined {
  if (row < 0 || col < 0 || row >= BOARD_SIZE || col >= BOARD_SIZE) return undefined
  return view[row]?.[col]
}

function unknownCells(view: PublicCell[][]): Coord[] {
  const cells: Coord[] = []
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (cellAt(view, row, col) === 'unknown') cells.push({ row, col })
    }
  }
  return cells
}

function dedupe(cells: Coord[]): Coord[] {
  const seen = new Set<string>()
  return cells.filter((c) => {
    const key = `${c.row},${c.col}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/** Unknown cells that extend a straight run of 2+ unsunk hits. */
function lineTargets(view: PublicCell[][], hits: Coord[]): Coord[] {
  const targets: Coord[] = []
  for (const h of hits) {
    for (const d of [DIRS[1]!, DIRS[3]!]) {
      if (cellAt(view, h.row + d.row, h.col + d.col) !== 'hit') continue
      // Walk both ways along the run and take the first unknown cell at each end.
      for (const sign of [1, -1]) {
        let r = h.row
        let c = h.col
        while (cellAt(view, r, c) === 'hit') {
          r += d.row * sign
          c += d.col * sign
        }
        if (cellAt(view, r, c) === 'unknown') targets.push({ row: r, col: c })
      }
    }
  }
  return dedupe(targets)
}

function neighbourTargets(view: PublicCell[][], hits: Coord[]): Coord[] {
  const targets: Coord[] = []
  for (const h of hits) {
    for (const d of DIRS) {
      if (cellAt(view, h.row + d.row, h.col + d.col) === 'unknown') {
        targets.push({ row: h.row + d.row, col: h.col + d.col })
      }
    }
  }
  return dedupe(targets)
}

/**
 * Chooses the next shot from the opponent's public view. The AI keeps no memory between turns,
 * so it can only ever pick a cell that is currently 'unknown': it cannot repeat a shot.
 */
export function chooseShot(view: PublicCell[][], difficulty: Difficulty, rng: Rng): Coord {
  const open = unknownCells(view)
  if (open.length === 0) throw new Error('no legal shots left')
  if (difficulty === 'easy') return rng.pick(open)

  const hits: Coord[] = []
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (cellAt(view, row, col) === 'hit') hits.push({ row, col })
    }
  }
  if (hits.length > 0) {
    const line = lineTargets(view, hits)
    if (line.length > 0) return rng.pick(line)
    const near = neighbourTargets(view, hits)
    if (near.length > 0) return rng.pick(near)
  }
  // Hunt: every ship covers at least one cell of a checkerboard, so only probe half the cells.
  const parity = open.filter((c) => (c.row + c.col) % 2 === 0)
  return rng.pick(parity.length > 0 ? parity : open)
}
