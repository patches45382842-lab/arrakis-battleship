import { describe, expect, it } from 'vitest'
import { chooseShot } from './ai'
import { createBoard, fireAt, inBounds, publicView, randomFleet } from './board'
import { createRng } from './rng'
import type { Difficulty, PublicCell } from './types'
import { simulateMany } from './simulate'

function blankView(): PublicCell[][] {
  return Array.from({ length: 10 }, () => Array<PublicCell>(10).fill('unknown'))
}

describe.each<Difficulty>(['easy', 'hard'])('%s AI move legality', (difficulty) => {
  it('clears a whole board in exactly 100 shots with no repeats or out-of-bounds', () => {
    const rng = createRng(42)
    let board = createBoard(randomFleet(rng))
    const seen = new Set<string>()
    for (let i = 0; i < 100; i++) {
      const c = chooseShot(publicView(board), difficulty, rng)
      expect(inBounds(c)).toBe(true)
      const key = `${c.row},${c.col}`
      expect(seen.has(key)).toBe(false)
      seen.add(key)
      const r = fireAt(board, c)
      expect(r.kind).not.toBe('invalid')
      if (r.kind !== 'invalid') board = r.board
    }
    expect(() => chooseShot(publicView(board), difficulty, rng)).toThrow()
  })

  it('takes the only remaining cell', () => {
    const view = blankView().map((row) => row.map((): PublicCell => 'miss'))
    view[9]![9] = 'unknown'
    expect(chooseShot(view, difficulty, createRng(1))).toEqual({ row: 9, col: 9 })
  })
})

describe('hard AI hunt-and-target', () => {
  it('probes a neighbour after a lone hit', () => {
    const view = blankView()
    view[5]![5] = 'hit'
    for (let seed = 0; seed < 50; seed++) {
      const c = chooseShot(view, 'hard', createRng(seed))
      expect(Math.abs(c.row - 5) + Math.abs(c.col - 5)).toBe(1)
    }
  })

  it('extends a line of hits instead of probing sideways', () => {
    const view = blankView()
    view[3]![4] = 'hit'
    view[3]![5] = 'hit'
    for (let seed = 0; seed < 50; seed++) {
      const c = chooseShot(view, 'hard', createRng(seed))
      expect(c.row).toBe(3)
      expect([3, 6]).toContain(c.col)
    }
  })

  it('ignores sunk ships and goes back to hunting', () => {
    const view = blankView()
    view[0]![0] = 'sunk'
    view[0]![1] = 'sunk'
    const c = chooseShot(view, 'hard', createRng(3))
    expect((c.row + c.col) % 2).toBe(0)
  })

  it('handles a hit at the board edge', () => {
    const view = blankView()
    view[0]![0] = 'hit'
    for (let seed = 0; seed < 20; seed++) {
      const c = chooseShot(view, 'hard', createRng(seed))
      expect([
        [0, 1],
        [1, 0],
      ]).toContainEqual([c.row, c.col])
    }
  })
})

describe('AI vs AI simulation', () => {
  it('plays 100 full games with no illegal moves or hangs', () => {
    const results = simulateMany(100, 1000)
    expect(results.flatMap((r) => r.errors)).toEqual([])
    expect(results.every((r) => r.winner !== null)).toBe(true)
  })
})
