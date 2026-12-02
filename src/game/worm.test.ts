import { describe, expect, it } from 'vitest'
import { createBoard, damageCells, inBounds, isSunk, shipCells } from './board'
import { aiFire } from './game'
import { createRng } from './rng'
import { isStrikeRound, isWarningRound, pickWormLine } from './worm'
import { boardWithHits, gameWith, rowFleet } from './testUtils'
import type { Coord } from './types'

describe('worm line', () => {
  it('is always 3 contiguous in-bounds cells', () => {
    const rng = createRng(123)
    for (let i = 0; i < 2000; i++) {
      const line = pickWormLine(rng)
      expect(line).toHaveLength(3)
      expect(line.every(inBounds)).toBe(true)
      const [a, b, c] = line as [Coord, Coord, Coord]
      const dr = b.row - a.row
      const dc = b.col - a.col
      expect(Math.abs(dr) + Math.abs(dc)).toBe(1)
      expect(c).toEqual({ row: b.row + dr, col: b.col + dc })
    }
  })

  it('is reproducible from a seed', () => {
    expect(pickWormLine(createRng(99))).toEqual(pickWormLine(createRng(99)))
  })

  it('warns on round 4 and strikes on round 5, every 5 rounds', () => {
    expect([1, 2, 3, 4, 5, 9, 10].map(isWarningRound)).toEqual([
      false,
      false,
      false,
      true,
      false,
      true,
      false,
    ])
    expect([0, 4, 5, 9, 10].map(isStrikeRound)).toEqual([false, false, true, false, true])
  })
})

describe('worm damage', () => {
  const line: Coord[] = [
    { row: 0, col: 3 },
    { row: 1, col: 3 },
    { row: 2, col: 3 },
  ]

  it('damages ships on any board and leaves open sand alone', () => {
    const { board, damaged } = damageCells(createBoard(rowFleet()), line)
    expect(board.marks[0]![3]).toBe('hit')
    expect(board.marks[1]![3]).toBe('empty')
    expect(board.marks[2]![3]).toBe('hit')
    expect(damaged.map((d) => d.ship.id)).toEqual(['sandcrawler', 'carryall'])
  })

  it('does not re-damage cells that are already hit', () => {
    const start = boardWithHits(rowFleet(), [{ row: 0, col: 3 }])
    const { damaged } = damageCells(start, line)
    expect(damaged.map((d) => d.ship.id)).toEqual(['carryall'])
  })

  it('strikes both fleets at the end of round 5', () => {
    const state = gameWith({
      phase: 'aiTurn',
      round: 4,
      pendingWorm: line,
      ai: createBoard(rowFleet()),
    })
    const next = aiFire(state)
    expect(next.round).toBe(5)
    expect(next.pendingWorm).toBeNull()
    expect(next.lastWorm).toEqual(line)
    for (const board of [next.player, next.ai]) {
      expect(board.marks[0]![3]).toBe('hit')
      expect(board.marks[2]![3]).toBe('hit')
    }
    expect(next.log.some((e) => e.tone === 'worm' && e.text.includes('D1–D3'))).toBe(true)
    expect(next.log.some((e) => e.text === 'Your Sandcrawler: Spice spilled!')).toBe(true)
    expect(next.log.some((e) => e.text === 'Enemy Sandcrawler: Spice spilled!')).toBe(true)
  })

  it('announces the next worm one round ahead', () => {
    const next = aiFire(gameWith({ phase: 'aiTurn', round: 3 }))
    expect(next.round).toBe(4)
    expect(next.pendingWorm).toHaveLength(3)
    expect(next.log.at(-1)?.text).toMatch(/^Wormsign!/)
  })

  it('ends the game when the worm sinks the last enemy ship', () => {
    const fleet = rowFleet()
    const allButTwo = fleet
      .flatMap(shipCells)
      .filter((c) => !(c.row === 8 && (c.col === 0 || c.col === 1)))
    const wormLine: Coord[] = [
      { row: 8, col: 0 },
      { row: 8, col: 1 },
      { row: 8, col: 2 },
    ]
    const next = aiFire(
      gameWith({
        phase: 'aiTurn',
        round: 4,
        pendingWorm: wormLine,
        ai: boardWithHits(fleet, allButTwo),
      }),
    )
    expect(next.ai.ships.every((s) => isSunk(next.ai, s))).toBe(true)
    expect(next.phase).toBe('over')
    expect(next.winner).toBe('player')
  })

  it('declares a draw when the worm sinks the last ship on both sides', () => {
    const fleet = rowFleet()
    const allButTwo = fleet
      .flatMap(shipCells)
      .filter((c) => !(c.row === 8 && (c.col === 0 || c.col === 1)))
    const wormLine: Coord[] = [
      { row: 8, col: 0 },
      { row: 8, col: 1 },
      { row: 8, col: 2 },
    ]
    // Leave the AI only one open cell to shoot at, far from any ship, so its shot can't win first.
    const player = boardWithHits(fleet, allButTwo)
    for (let r = 0; r < 10; r++)
      for (let c = 0; c < 10; c++) if (player.marks[r]![c] === 'empty') player.marks[r]![c] = 'miss'
    player.marks[9]![9] = 'empty'
    player.marks[8]![0] = 'empty'
    player.marks[8]![1] = 'empty'
    const next = aiFire(
      gameWith({
        phase: 'aiTurn',
        round: 4,
        pendingWorm: wormLine,
        ai: boardWithHits(fleet, allButTwo),
        player,
      }),
    )
    expect(next.phase).toBe('over')
    expect(next.winner).toBe('draw')
  })
})

describe('worm log', () => {
  it('labels the wormsign with the turn it appeared in', () => {
    const next = aiFire(gameWith({ phase: 'aiTurn', round: 3 }))
    const shot = next.log.at(-2)!
    const warning = next.log.at(-1)!
    expect(warning.text).toMatch(/^Wormsign!/)
    expect(warning.round).toBe(shot.round)
    expect(warning.round).toBe(4)
  })
})
