import { useState, type KeyboardEvent } from 'react'
import { BOARD_SIZE, coordLabel, type Coord } from '../game'

export interface CellView {
  classes: string[]
  /** Spoken state, e.g. "hit" or "your Carryall". */
  description: string
}

interface GridProps {
  label: string
  cell: (coord: Coord) => CellView
  onActivate?: (coord: Coord) => void
  onHover?: (coord: Coord | null) => void
  /** Cells stay focusable when inactive, but clicks are ignored and styling is dimmed. */
  active: boolean
}

const COLS = 'ABCDEFGHIJ'.split('')

export function Grid({ label, cell, onActivate, onHover, active }: GridProps) {
  const [focus, setFocus] = useState<Coord>({ row: 0, col: 0 })

  const moveFocus = (e: KeyboardEvent<HTMLDivElement>) => {
    const delta: Record<string, Coord> = {
      ArrowUp: { row: -1, col: 0 },
      ArrowDown: { row: 1, col: 0 },
      ArrowLeft: { row: 0, col: -1 },
      ArrowRight: { row: 0, col: 1 },
    }
    let next: Coord | null = null
    const d = delta[e.key]
    if (d) {
      next = {
        row: Math.min(BOARD_SIZE - 1, Math.max(0, focus.row + d.row)),
        col: Math.min(BOARD_SIZE - 1, Math.max(0, focus.col + d.col)),
      }
    } else if (e.key === 'Home') next = { row: focus.row, col: 0 }
    else if (e.key === 'End') next = { row: focus.row, col: BOARD_SIZE - 1 }
    if (!next) return
    e.preventDefault()
    setFocus(next)
    const el = e.currentTarget.querySelector<HTMLButtonElement>(
      `[data-row="${next.row}"][data-col="${next.col}"]`,
    )
    el?.focus()
  }

  return (
    <div className={`grid-wrap${active ? '' : ' inactive'}`}>
      <div className="col-labels" aria-hidden="true">
        <span />
        {COLS.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
      <div
        className="grid"
        role="grid"
        aria-label={label}
        onKeyDown={moveFocus}
        onMouseLeave={() => onHover?.(null)}
      >
        {Array.from({ length: BOARD_SIZE }, (_, row) => (
          <div className="grid-row" role="row" key={row}>
            <span className="row-label" aria-hidden="true">
              {row + 1}
            </span>
            {Array.from({ length: BOARD_SIZE }, (_, col) => {
              const coord = { row, col }
              const view = cell(coord)
              const focused = focus.row === row && focus.col === col
              return (
                <button
                  key={col}
                  type="button"
                  role="gridcell"
                  className={['cell', (row + col) % 2 ? 'alt' : '', ...view.classes].join(' ')}
                  data-row={row}
                  data-col={col}
                  tabIndex={focused ? 0 : -1}
                  aria-label={`${coordLabel(coord)}, ${view.description}`}
                  aria-disabled={!active}
                  onClick={() => {
                    setFocus(coord)
                    if (active) onActivate?.(coord)
                  }}
                  onMouseEnter={() => onHover?.(coord)}
                  onFocus={() => {
                    setFocus(coord)
                    onHover?.(coord)
                  }}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
