import { chooseShot } from './ai'
import { canFireAt, publicView, randomFleet } from './board'
import { aiFire, newGame, playerFire, type GameState, type Winner } from './game'
import { createRng } from './rng'
import type { Difficulty } from './types'

export interface SimResult {
  seed: number
  winner: Winner | null
  rounds: number
  errors: string[]
}

/** More actions than this means the game is stuck: each side can only fire 100 times. */
const MAX_ACTIONS = 2 * 100 + 10

/** Plays one game where an AI also drives the human side, checking every move for legality. */
export function simulateGame(
  seed: number,
  playerDifficulty: Difficulty,
  aiDifficulty: Difficulty,
): SimResult {
  const sideRng = createRng(seed ^ 0x9e3779b9)
  let state: GameState = newGame(randomFleet(sideRng), aiDifficulty, seed)
  const errors: string[] = []
  const fired = { player: new Set<string>(), ai: new Set<string>() }
  let actions = 0

  while (state.phase !== 'over') {
    if (++actions > MAX_ACTIONS) {
      errors.push(`hang: no result after ${MAX_ACTIONS} actions`)
      break
    }
    const before = state
    if (state.phase === 'playerTurn') {
      const coord = chooseShot(publicView(state.ai), playerDifficulty, sideRng)
      state = playerFire(state, coord)
    } else {
      state = aiFire(state)
    }
    const shot = state.lastShot
    if (state === before || !shot) {
      errors.push(`move rejected in phase ${before.phase}`)
      break
    }
    const target = shot.side === 'player' ? before.ai : before.player
    const key = `${shot.coord.row},${shot.coord.col}`
    if (!canFireAt(target, shot.coord)) errors.push(`${shot.side} illegal shot at ${key}`)
    if (fired[shot.side].has(key)) errors.push(`${shot.side} repeated shot at ${key}`)
    fired[shot.side].add(key)
  }
  if (state.phase === 'over' && !state.winner) errors.push('game over without a winner')
  return { seed, winner: state.winner, rounds: state.round, errors }
}

export function simulateMany(games: number, baseSeed = 1): SimResult[] {
  const levels: Difficulty[] = ['easy', 'hard']
  const results: SimResult[] = []
  for (let i = 0; i < games; i++) {
    const p = levels[i % 2]!
    const a = levels[Math.floor(i / 2) % 2]!
    results.push(simulateGame(baseSeed + i, p, a))
  }
  return results
}
