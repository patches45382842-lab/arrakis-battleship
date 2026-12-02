import { chooseShot } from './ai'
import {
  allSunk,
  createBoard,
  damageCells,
  fireAt,
  isFleetComplete,
  publicView,
  randomFleet,
} from './board'
import { createRng } from './rng'
import {
  BOARD_SIZE,
  MESSAGES,
  type Board,
  type Coord,
  type Difficulty,
  type Ship,
  type Side,
} from './types'
import { isStrikeRound, isWarningRound, pickWormLine } from './worm'

export type Phase = 'playerTurn' | 'aiTurn' | 'over'
export type Winner = Side | 'draw'
export type LogTone = 'hit' | 'miss' | 'sunk' | 'worm' | 'info'

export interface LogEntry {
  id: number
  round: number
  text: string
  tone: LogTone
}

export interface GameState {
  phase: Phase
  difficulty: Difficulty
  seed: number
  rngState: number
  /** The human's fleet; the AI fires here. */
  player: Board
  /** The AI's fleet; the human fires here. */
  ai: Board
  /** Number of completed rounds (one shot from each side). */
  round: number
  /** Cells the worm will swallow at the end of the current round. */
  pendingWorm: Coord[] | null
  /** Cells swallowed by the most recent worm strike. */
  lastWorm: Coord[] | null
  lastShot: { side: Side; coord: Coord } | null
  winner: Winner | null
  log: LogEntry[]
}

export type GameAction = { type: 'fire'; coord: Coord } | { type: 'aiFire' }

const COLS = 'ABCDEFGHIJ'

export function coordLabel({ row, col }: Coord): string {
  return `${COLS[col] ?? '?'}${row + 1}`
}

export function newGame(playerShips: Ship[], difficulty: Difficulty, seed: number): GameState {
  if (!isFleetComplete(playerShips)) throw new Error('player fleet is incomplete or invalid')
  const rng = createRng(seed)
  const aiShips = randomFleet(rng)
  return {
    phase: 'playerTurn',
    difficulty,
    seed,
    rngState: rng.state,
    player: createBoard(playerShips),
    ai: createBoard(aiShips),
    round: 0,
    pendingWorm: null,
    lastWorm: null,
    lastShot: null,
    winner: null,
    log: [
      {
        id: 0,
        round: 0,
        text: `The dunes are quiet. ${BOARD_SIZE}x${BOARD_SIZE} of open desert. Your move.`,
        tone: 'info',
      },
    ],
  }
}

/** `round` is the 1-based turn the entries happened in. */
function appendLog(
  log: LogEntry[],
  round: number,
  entries: Omit<LogEntry, 'id' | 'round'>[],
): LogEntry[] {
  let id = log.length > 0 ? log[log.length - 1]!.id + 1 : 0
  return [...log, ...entries.map((e) => ({ ...e, id: id++, round }))]
}

function decideWinner(player: Board, ai: Board): Winner | null {
  const playerDead = allSunk(player)
  const aiDead = allSunk(ai)
  if (playerDead && aiDead) return 'draw'
  if (aiDead) return 'player'
  if (playerDead) return 'ai'
  return null
}

/** Ends the game. A worm that has not struck yet never will, so its warning is cleared. */
function finish(state: GameState, winner: Winner): GameState {
  return { ...state, phase: 'over', winner, pendingWorm: null }
}

function shotEntries(shooter: Side, coord: Coord, result: ReturnType<typeof fireAt>) {
  const who = shooter === 'player' ? 'You fire' : 'The enemy fires'
  const owner = shooter === 'player' ? 'Enemy' : 'Your'
  if (result.kind === 'invalid') return []
  if (result.kind === 'miss') {
    return [{ text: `${who} at ${coordLabel(coord)}: ${MESSAGES.miss}.`, tone: 'miss' as const }]
  }
  const entries: Omit<LogEntry, 'id' | 'round'>[] = [
    { text: `${who} at ${coordLabel(coord)}: ${MESSAGES.hit}!`, tone: 'hit' },
  ]
  if (result.sunk) {
    entries.push({ text: `${owner} ${result.ship.name}: ${MESSAGES.sunk}`, tone: 'sunk' })
  }
  return entries
}

export function playerFire(state: GameState, coord: Coord): GameState {
  if (state.phase !== 'playerTurn') return state
  const result = fireAt(state.ai, coord)
  if (result.kind === 'invalid') return state
  const ai = result.board
  const next: GameState = {
    ...state,
    ai,
    lastShot: { side: 'player', coord },
    phase: 'aiTurn',
    log: appendLog(state.log, state.round + 1, shotEntries('player', coord, result)),
  }
  const winner = decideWinner(state.player, ai)
  return winner ? finish(next, winner) : next
}

export function aiFire(state: GameState): GameState {
  if (state.phase !== 'aiTurn') return state
  const rng = createRng(state.rngState)
  const coord = chooseShot(publicView(state.player), state.difficulty, rng)
  const result = fireAt(state.player, coord)
  if (result.kind === 'invalid') throw new Error(`AI chose illegal shot ${coordLabel(coord)}`)
  let next: GameState = {
    ...state,
    player: result.board,
    lastShot: { side: 'ai', coord },
    lastWorm: null,
    log: appendLog(state.log, state.round + 1, shotEntries('ai', coord, result)),
  }
  const winner = decideWinner(next.player, next.ai)
  if (winner) return finish({ ...next, rngState: rng.state }, winner)

  next = endRound(next, rng)
  return { ...next, rngState: rng.state }
}

function endRound(state: GameState, rng: ReturnType<typeof createRng>): GameState {
  const round = state.round + 1
  let next: GameState = { ...state, round, phase: 'playerTurn' }

  if (isStrikeRound(round) && state.pendingWorm) {
    const cells = state.pendingWorm
    const label = `${coordLabel(cells[0]!)}–${coordLabel(cells[cells.length - 1]!)}`
    const onPlayer = damageCells(next.player, cells)
    const onAi = damageCells(next.ai, cells)
    const entries: Omit<LogEntry, 'id' | 'round'>[] = [
      { text: `Shai-Hulud rises and swallows ${label}!`, tone: 'worm' },
    ]
    for (const [owner, damaged] of [
      ['Your', onPlayer.damaged],
      ['Enemy', onAi.damaged],
    ] as const) {
      for (const { ship, sunk } of damaged) {
        entries.push({ text: `${owner} ${ship.name}: ${MESSAGES.hit}!`, tone: 'hit' })
        if (sunk) entries.push({ text: `${owner} ${ship.name}: ${MESSAGES.sunk}`, tone: 'sunk' })
      }
    }
    if (onPlayer.damaged.length === 0 && onAi.damaged.length === 0) {
      entries.push({ text: `${MESSAGES.miss}. The worm finds nothing.`, tone: 'miss' })
    }
    next = {
      ...next,
      player: onPlayer.board,
      ai: onAi.board,
      pendingWorm: null,
      lastWorm: cells,
      log: appendLog(next.log, round, entries),
    }
    const winner = decideWinner(next.player, next.ai)
    if (winner) return finish(next, winner)
  }

  if (isWarningRound(round)) {
    const cells = pickWormLine(rng)
    const label = `${coordLabel(cells[0]!)}–${coordLabel(cells[cells.length - 1]!)}`
    next = {
      ...next,
      pendingWorm: cells,
      log: appendLog(next.log, round, [
        {
          text: `Wormsign! The sand trembles at ${label}. It strikes after next turn.`,
          tone: 'worm',
        },
      ]),
    }
  }
  return next
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'fire':
      return playerFire(state, action.coord)
    case 'aiFire':
      return aiFire(state)
  }
}
