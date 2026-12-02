import {
  BOARD_SIZE,
  FLEET,
  aiFire,
  canFireAt,
  markAt,
  newGame,
  playerFire,
  sameCoord,
  shipAt,
  shipCells,
  type Coord,
  type GameState,
  type Ship,
} from '../src/game'

/** Matches clicking A1, A3, A5, A7, A9 in the placement screen with the default orientation. */
export const ROW_FLEET: Ship[] = FLEET.map((spec, i) => ({
  ...spec,
  origin: { row: i * 2, col: 0 },
  orientation: 'h',
}))

export interface WormPlan {
  seed: number
  shots: Coord[]
  final: GameState
}

/**
 * Uses the pure engine to find a seed (Easy AI, ROW_FLEET) and a list of player shots where the
 * player sinks every enemy cell but one, a worm later strikes at least one already-hit cell, and a
 * final worm swallows the last enemy cell to win the game.
 */
export function findWormFinish(maxSeed = 20_000): WormPlan {
  for (let seed = 1; seed < maxSeed; seed++) {
    let state = newGame(ROW_FLEET, 'easy', seed)
    const enemyCells = state.ai.ships.flatMap(shipCells)
    const lastCell = shipCells(state.ai.ships.find((s) => s.id === 'ornithopter')!)[0]!
    const targets = enemyCells.filter((c) => !sameCoord(c, lastCell))
    const shots: Coord[] = []
    let sawAlreadyHit = false

    for (let actions = 0; state.phase !== 'over' && actions < 300; actions++) {
      if (state.phase === 'playerTurn') {
        let shot = targets.find((c) => canFireAt(state.ai, c))
        if (!shot) {
          for (let i = 0; i < BOARD_SIZE * BOARD_SIZE && !shot; i++) {
            const c = { row: Math.floor(i / BOARD_SIZE), col: i % BOARD_SIZE }
            if (canFireAt(state.ai, c) && !shipAt(state.ai.ships, c)) shot = c
          }
        }
        if (!shot) break
        shots.push(shot)
        state = playerFire(state, shot)
      } else {
        const before = state
        state = aiFire(state)
        if (state.lastWorm && state.round !== before.round) {
          sawAlreadyHit ||= state.lastWorm.some(
            (c) =>
              (markAt(before.player, c) === 'hit' && shipAt(before.player.ships, c)) ||
              (markAt(before.ai, c) === 'hit' && shipAt(before.ai.ships, c)),
          )
        }
      }
    }
    const wormWon =
      state.winner === 'player' && state.lastWorm?.some((c) => sameCoord(c, lastCell)) === true
    if (wormWon && sawAlreadyHit) return { seed, shots, final: state }
  }
  throw new Error('no suitable seed found')
}
