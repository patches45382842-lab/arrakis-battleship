import { describe, expect, it } from 'vitest'
import { shipCells } from './board'
import { aiFire, gameReducer, newGame, playerFire } from './game'
import { gameWith, rowFleet } from './testUtils'

describe('turn flow', () => {
  it('rejects an incomplete player fleet', () => {
    expect(() => newGame(rowFleet().slice(1), 'easy', 1)).toThrow()
  })

  it('alternates player and AI turns', () => {
    const s0 = gameWith({})
    const s1 = playerFire(s0, { row: 0, col: 0 })
    expect(s1.phase).toBe('aiTurn')
    const s2 = aiFire(s1)
    expect(s2.phase).toBe('playerTurn')
    expect(s2.round).toBe(1)
  })

  it('ignores player clicks during the AI turn', () => {
    const s1 = playerFire(gameWith({}), { row: 0, col: 0 })
    expect(playerFire(s1, { row: 1, col: 1 })).toBe(s1)
  })

  it('ignores AI moves during the player turn', () => {
    const s0 = gameWith({})
    expect(aiFire(s0)).toBe(s0)
  })

  it('ignores duplicate player shots', () => {
    const s1 = aiFire(playerFire(gameWith({}), { row: 0, col: 0 }))
    expect(playerFire(s1, { row: 0, col: 0 })).toBe(s1)
  })

  it('ignores everything once the game is over', () => {
    const over = gameWith({ phase: 'over', winner: 'player' })
    expect(gameReducer(over, { type: 'fire', coord: { row: 5, col: 5 } })).toBe(over)
    expect(gameReducer(over, { type: 'aiFire' })).toBe(over)
  })

  it('is deterministic for a given seed', () => {
    const run = () => aiFire(playerFire(newGame(rowFleet(), 'hard', 2024), { row: 9, col: 9 }))
    expect(run()).toEqual(run())
  })

  it('declares the player the winner on sinking the last enemy ship', () => {
    let s = gameWith({ ai: { ships: rowFleet(), marks: gameWith({}).ai.marks } })
    const targets = rowFleet().flatMap(shipCells)
    for (const c of targets) {
      s = playerFire(s, c)
      if (s.phase === 'over') break
      s = aiFire(s)
    }
    expect(s.phase).toBe('over')
    expect(s.winner).toBe('player')
    expect(s.log.at(-1)?.text).toBe('Enemy Ornithopter: Lost to the desert.')
  })
})
