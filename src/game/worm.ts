import type { Rng } from './rng'
import { BOARD_SIZE, type Coord } from './types'

export const WORM_INTERVAL = 5
export const WORM_LENGTH = 3

/** A random straight line of WORM_LENGTH cells, fully inside the board. */
export function pickWormLine(rng: Rng): Coord[] {
  const horizontal = rng.next() < 0.5
  const fixed = rng.int(BOARD_SIZE)
  const start = rng.int(BOARD_SIZE - WORM_LENGTH + 1)
  return Array.from({ length: WORM_LENGTH }, (_, i) =>
    horizontal ? { row: fixed, col: start + i } : { row: start + i, col: fixed },
  )
}

/** The worm is announced at the end of the round before it strikes. */
export function isWarningRound(round: number): boolean {
  return round % WORM_INTERVAL === WORM_INTERVAL - 1
}

export function isStrikeRound(round: number): boolean {
  return round > 0 && round % WORM_INTERVAL === 0
}
