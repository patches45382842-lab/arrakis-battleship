import { describe, expect, it } from 'vitest'
import { shipCells } from './board'
import { aiFire, gameReducer, newGame, playerFire } from './game'
import { boardWithHits, gameWith, rowFleet } from './testUtils'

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

describe('game over', () => {
  it('cancels a pending worm when a shot ends the game', () => {
    const fleet = rowFleet()
    const cells = fleet.flatMap(shipCells)
    const last = cells.at(-1)!
    const ai = boardWithHits(fleet, cells.slice(0, -1))
    const line = [
      { row: 9, col: 5 },
      { row: 9, col: 6 },
      { row: 9, col: 7 },
    ]
    const over = playerFire(gameWith({ ai, round: 9, pendingWorm: line }), last)
    expect(over.winner).toBe('player')
    expect(over.pendingWorm).toBeNull()
  })

  it('cancels a pending worm when the AI ends the game', () => {
    const fleet = rowFleet()
    const cells = fleet.flatMap(shipCells)
    const player = boardWithHits(fleet, cells.slice(0, -1))
    // Every other cell is already a miss, so the AI's only legal shot is the last ship cell.
    for (let r = 0; r < 10; r++)
      for (let c = 0; c < 10; c++) if (player.marks[r]![c] === 'empty') player.marks[r]![c] = 'miss'
    player.marks[cells.at(-1)!.row]![cells.at(-1)!.col] = 'empty'
    const line = [
      { row: 9, col: 5 },
      { row: 9, col: 6 },
      { row: 9, col: 7 },
    ]
    const over = aiFire(gameWith({ player, phase: 'aiTurn', round: 9, pendingWorm: line }))
    expect(over.winner).toBe('ai')
    expect(over.pendingWorm).toBeNull()
  })
})
