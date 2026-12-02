import { describe, expect, it } from 'vitest'
import {
  allSunk,
  createBoard,
  fireAt,
  isFleetComplete,
  placeShip,
  randomFleet,
  rotateShip,
  validatePlacement,
} from './board'
import { createRng } from './rng'
import { FLEET, type Ship } from './types'
import { rowFleet } from './testUtils'

const crawler = FLEET[0]!
const thopter = FLEET[4]!

describe('placement validation', () => {
  it('accepts ships flush against every edge', () => {
    expect(placeShip([], crawler, { row: 0, col: 0 }, 'h').ok).toBe(true)
    expect(placeShip([], crawler, { row: 9, col: 5 }, 'h').ok).toBe(true)
    expect(placeShip([], crawler, { row: 5, col: 9 }, 'v').ok).toBe(true)
    expect(placeShip([], crawler, { row: 0, col: 9 }, 'v').ok).toBe(true)
  })

  it('rejects ships that hang off the board', () => {
    expect(placeShip([], crawler, { row: 0, col: 6 }, 'h')).toEqual({
      ok: false,
      error: 'out-of-bounds',
    })
    expect(placeShip([], crawler, { row: 6, col: 0 }, 'v')).toEqual({
      ok: false,
      error: 'out-of-bounds',
    })
    expect(placeShip([], thopter, { row: -1, col: 0 }, 'h')).toEqual({
      ok: false,
      error: 'out-of-bounds',
    })
    expect(placeShip([], thopter, { row: 0, col: 10 }, 'v')).toEqual({
      ok: false,
      error: 'out-of-bounds',
    })
  })

  it('rejects overlaps, including a single crossing cell', () => {
    const first = placeShip([], crawler, { row: 4, col: 2 }, 'h')
    if (!first.ok) throw new Error('setup failed')
    expect(placeShip(first.ships, thopter, { row: 3, col: 6 }, 'v')).toEqual({
      ok: false,
      error: 'overlap',
    })
    expect(placeShip(first.ships, thopter, { row: 3, col: 7 }, 'v').ok).toBe(true)
  })

  it('moving a ship ignores its own old position', () => {
    const first = placeShip([], crawler, { row: 0, col: 0 }, 'h')
    if (!first.ok) throw new Error('setup failed')
    const moved = placeShip(first.ships, crawler, { row: 0, col: 1 }, 'h')
    expect(moved.ok && moved.ships).toHaveLength(1)
  })

  it('rotates in place when there is room and refuses when there is not', () => {
    const ships: Ship[] = [{ ...crawler, origin: { row: 7, col: 0 }, orientation: 'h' }]
    expect(rotateShip(ships, crawler.id)).toEqual({ ok: false, error: 'out-of-bounds' })
    const roomy: Ship[] = [{ ...crawler, origin: { row: 0, col: 0 }, orientation: 'h' }]
    const rotated = rotateShip(roomy, crawler.id)
    expect(rotated.ok && rotated.ships[0]!.orientation).toBe('v')
  })

  it('reports overlap via validatePlacement and fleet completeness', () => {
    const fleet = rowFleet()
    expect(isFleetComplete(fleet)).toBe(true)
    expect(isFleetComplete(fleet.slice(1))).toBe(false)
    const clash: Ship = { ...fleet[1]!, origin: { row: 0, col: 0 } }
    expect(validatePlacement(fleet, clash)).toBe('overlap')
  })

  it('randomFleet always produces a complete, valid fleet', () => {
    for (let seed = 0; seed < 300; seed++) {
      expect(isFleetComplete(randomFleet(createRng(seed)))).toBe(true)
    }
  })
})

describe('hits and sinking', () => {
  it('detects miss, hit, and sunk', () => {
    let board = createBoard(rowFleet())
    const miss = fireAt(board, { row: 1, col: 0 })
    expect(miss.kind).toBe('miss')
    if (miss.kind !== 'miss') return
    board = miss.board

    const first = fireAt(board, { row: 8, col: 0 })
    expect(first).toMatchObject({ kind: 'hit', sunk: false, ship: { id: 'ornithopter' } })
    if (first.kind !== 'hit') return
    const second = fireAt(first.board, { row: 8, col: 1 })
    expect(second).toMatchObject({ kind: 'hit', sunk: true, ship: { id: 'ornithopter' } })
  })

  it('rejects duplicate and out-of-bounds shots without changing the board', () => {
    const board = createBoard(rowFleet())
    const hit = fireAt(board, { row: 0, col: 0 })
    if (hit.kind !== 'hit') throw new Error('expected hit')
    expect(fireAt(hit.board, { row: 0, col: 0 }).kind).toBe('invalid')
    expect(fireAt(board, { row: 10, col: 0 }).kind).toBe('invalid')
    expect(fireAt(board, { row: 0, col: -1 }).kind).toBe('invalid')
    expect(fireAt(board, { row: 0.5, col: 0 }).kind).toBe('invalid')
  })

  it('does not mutate the original board', () => {
    const board = createBoard(rowFleet())
    fireAt(board, { row: 0, col: 0 })
    expect(board.marks[0]![0]).toBe('empty')
  })
})

describe('win condition', () => {
  it('is reached only when every ship cell is hit', () => {
    let board = createBoard(rowFleet())
    const cells = rowFleet().flatMap((s) =>
      Array.from({ length: s.size }, (_, i) => ({ row: s.origin.row, col: s.origin.col + i })),
    )
    for (const [i, c] of cells.entries()) {
      expect(allSunk(board)).toBe(false)
      const r = fireAt(board, c)
      if (r.kind !== 'hit') throw new Error(`expected hit at step ${i}`)
      board = r.board
    }
    expect(allSunk(board)).toBe(true)
  })

  it('an empty board is not a win', () => {
    expect(allSunk(createBoard([]))).toBe(false)
  })
})
