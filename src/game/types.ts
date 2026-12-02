export const BOARD_SIZE = 10

export type Orientation = 'h' | 'v'

export interface Coord {
  row: number
  col: number
}

export interface ShipSpec {
  id: string
  name: string
  size: number
}

export interface Ship extends ShipSpec {
  origin: Coord
  orientation: Orientation
}

/** What has happened to a cell on a board: never touched, a miss, or a hit on a ship. */
export type CellMark = 'empty' | 'miss' | 'hit'

export interface Board {
  ships: Ship[]
  marks: CellMark[][]
}

/** What an opponent is allowed to know about a cell. */
export type PublicCell = 'unknown' | 'miss' | 'hit' | 'sunk'

export type Difficulty = 'easy' | 'hard'

export type Side = 'player' | 'ai'

export const FLEET: readonly ShipSpec[] = [
  { id: 'sandcrawler', name: 'Sandcrawler', size: 5 },
  { id: 'carryall', name: 'Carryall', size: 4 },
  { id: 'harvester-1', name: 'Spice Harvester', size: 3 },
  { id: 'harvester-2', name: 'Spice Harvester', size: 3 },
  { id: 'ornithopter', name: 'Ornithopter', size: 2 },
]

export const MESSAGES = {
  hit: 'Spice spilled',
  miss: 'Shifting sands',
  sunk: 'Lost to the desert.',
} as const
