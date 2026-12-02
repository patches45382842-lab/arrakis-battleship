import { createBoard } from './board'
import { newGame, type GameState } from './game'
import type { Board, Coord, Ship } from './types'
import { FLEET } from './types'

/** A fixed, valid fleet: each ship horizontal on its own even row, starting at column 0. */
export function rowFleet(): Ship[] {
  return FLEET.map((spec, i) => ({ ...spec, origin: { row: i * 2, col: 0 }, orientation: 'h' }))
}

export function boardWithHits(ships: Ship[], hits: Coord[]): Board {
  const board = createBoard(ships)
  for (const { row, col } of hits) board.marks[row]![col] = 'hit'
  return board
}

export function gameWith(overrides: Partial<GameState>, seed = 7): GameState {
  return { ...newGame(rowFleet(), 'hard', seed), ...overrides }
}
