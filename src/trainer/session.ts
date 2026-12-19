import { Chess } from 'chess.js'
import {
  fullmoveNumber,
  playUci,
  positionKey,
  sideToMove,
} from '../chess/position'
import type { EngineApi } from '../engine/types'
import {
  acceptedMoves,
  findPath,
  opponentMoves,
  startFen,
  startKey,
} from '../repertoire/tree'
import type { Repertoire } from '../repertoire/types'
import {
  createCard,
  dueQueue,
  gradeAgain,
  gradeGood,
  type SrsCard,
} from '../srs/schedule'

export interface TrainerState {
  fen: string
  fenKey: string
  message: string
  lastResult: 'correct' | 'wrong' | null
  awaitingReplay: boolean
  failedRetry: boolean
  lastOpponentSan: string | null
  lastMove: [string, string] | null
  targetKey: string | null
  hintSquares: string[]
  solveMoves: Array<{ from: string; to: string }>
  lineComplete: boolean
  dueLeft: number
}

interface TrainerOptions {
  repertoire: Repertoire
  cards: Record<string, SrsCard>
  now: () => number
  engine: EngineApi
  drillAllBranches?: boolean
}

export class TrainerSession {
  private repertoire: Repertoire
  private cards: Record<string, SrsCard>
  private now: () => number
  private engine: EngineApi
  private drillAllBranches: boolean
  private chess: Chess
  private queue: string[]
  private usedOpponent = new Map<string, Set<string>>()
  private targetKey: string | null = null
  private awaitingReplay = false
  private failedRetry = false
  private usedHelp = false
  private message = ''
  private lastResult: 'correct' | 'wrong' | null = null
  private lastOpponentSan: string | null = null
  private hintSquares: string[] = []
  private solveMoves: Array<{ from: string; to: string }> = []
  private lineComplete = false
  private startPromise: Promise<TrainerState> | null = null

  constructor(options: TrainerOptions) {
    this.repertoire = options.repertoire
    this.cards = { ...options.cards }
    this.now = options.now
    this.engine = options.engine
    this.drillAllBranches = Boolean(options.drillAllBranches)
    this.chess = new Chess(startFen(this.repertoire))
    this.queue = []
  }

  getCards(): Record<string, SrsCard> {
    return this.cards
  }

  getState(): TrainerState {
    return {
      fen: this.chess.fen(),
      fenKey: positionKey(this.chess.fen()),
      message: this.message,
      lastResult: this.lastResult,
      awaitingReplay: this.awaitingReplay,
      failedRetry: this.failedRetry,
      lastOpponentSan: this.lastOpponentSan,
      lastMove: lastMoveSquares(this.chess),
      targetKey: this.targetKey,
      hintSquares: this.hintSquares,
      solveMoves: this.solveMoves,
      lineComplete: this.lineComplete,
      dueLeft: this.drillAllBranches
        ? Object.values(this.cards).filter((card) => card.dueAt <= this.now()).length
        : this.queue.length,
    }
  }

  async start(): Promise<TrainerState> {
    if (!this.startPromise) {
      this.startPromise = (async () => {
        this.queue = this.buildQueue()
        await this.loadNextTarget()
        return this.getState()
      })()
    }
    return this.startPromise
  }

  playUserMove(san: string): TrainerState {
    const key = positionKey(this.chess.fen())
    const accepted = acceptedMoves(this.repertoire, key)
    if (accepted.length === 0) {
      this.message = 'Line complete'
      this.lineComplete = true
      return this.getState()
    }

    if (!accepted.includes(san)) {
      this.message = 'Wrong move'
      this.lastResult = 'wrong'
      this.awaitingReplay = true
      this.failedRetry = true
      return this.getState()
    }

    this.chess.move(san)
    this.lastResult = 'correct'
    this.message = this.failedRetry || this.usedHelp ? 'Correct, retry marked failed' : 'Correct'
    this.hintSquares = []
    this.solveMoves = []

    this.gradeTarget(key)

    this.awaitingReplay = false
    const nextKey = positionKey(this.chess.fen())
    const userToMove = sideToMove(this.chess.fen()) === this.repertoire.color
    if (this.reachedLimit() || (userToMove && acceptedMoves(this.repertoire, nextKey).length === 0)) {
      this.lineComplete = true
    }
    return this.getState()
  }

  hint(): TrainerState {
    const key = positionKey(this.chess.fen())
    const accepted = acceptedMoves(this.repertoire, key)
    this.usedHelp = true
    this.failedRetry = true
    this.hintSquares = accepted.map((san) => {
      const preview = new Chess(this.chess.fen())
      return preview.move(san).from
    })
    this.message = 'Hint'
    return this.getState()
  }

  solve(): TrainerState {
    const key = positionKey(this.chess.fen())
    const accepted = acceptedMoves(this.repertoire, key)
    this.usedHelp = true
    this.failedRetry = true
    this.solveMoves = accepted.map((san) => {
      const preview = new Chess(this.chess.fen())
      const move = preview.move(san)
      return { from: move.from, to: move.to }
    })
    this.message = 'Solve'
    return this.getState()
  }

  async nextBranch(): Promise<TrainerState> {
    this.lineComplete = false
    await this.loadNextTarget()
    return this.getState()
  }

  async continueLine(): Promise<TrainerState> {
    if (this.reachedLimit()) {
      this.lineComplete = true
      return this.getState()
    }
    if (sideToMove(this.chess.fen()) !== this.repertoire.color) {
      await this.playOpponent()
    }
    this.completeIfNoUserMoves()
    return this.getState()
  }

  private buildQueue(): string[] {
    if (this.drillAllBranches) return []
    const cards = Object.values(this.cards)
    return dueQueue(cards, this.now(), 20).map((card) => card.key)
  }

  private async loadNextTarget(): Promise<void> {
    this.resetAttempt()
    this.chess = new Chess(startFen(this.repertoire))
    this.lastOpponentSan = null

    if (this.drillAllBranches) {
      this.targetKey = null
      await this.advanceToUser()
      return
    }

    const next = this.queue.shift() ?? null
    this.targetKey = next
    if (!next) {
      this.message = 'No due cards'
      this.lineComplete = true
      return
    }

    const path = findPath(this.repertoire, next) ?? []
    for (const san of path) {
      const mover = sideToMove(this.chess.fen())
      this.chess.move(san)
      if (mover !== this.repertoire.color) this.lastOpponentSan = san
    }
    this.message = 'Your move'
  }

  private async advanceToUser(): Promise<void> {
    while (
      sideToMove(this.chess.fen()) !== this.repertoire.color &&
      !this.reachedLimit()
    ) {
      await this.playOpponent()
    }
    if (sideToMove(this.chess.fen()) === this.repertoire.color) {
      const accepted = acceptedMoves(this.repertoire, positionKey(this.chess.fen()))
      if (accepted.length === 0) {
        this.message = 'Line complete'
        this.lineComplete = true
      } else {
        this.targetKey = positionKey(this.chess.fen())
        this.message = 'Your move'
      }
    }
  }

  private async playOpponent(): Promise<void> {
    const key = positionKey(this.chess.fen())
    const saved = opponentMoves(this.repertoire, key)
    const used = this.usedOpponent.get(key) ?? new Set<string>()
    const remaining = saved.filter((san) => !used.has(san))
    if (remaining.length === 0 && saved.length > 0) used.clear()
    let san: string | null = (remaining[0] ?? saved[0]) ?? null

    if (!san && saved.length === 0) {
      const uci = await this.engine.bestMove(this.chess.fen())
      const played = playUci(this.chess.fen(), uci)
      san = played.san
    }

    if (!san) {
      this.lineComplete = true
      this.message = 'Line complete'
      return
    }

    used.add(san)
    this.usedOpponent.set(key, used)
    this.chess.move(san)
    this.lastOpponentSan = san
  }

  private gradeTarget(key: string): void {
    const card = this.cards[key] ?? createCard(key, this.now())
    this.cards[key] =
      this.failedRetry || this.usedHelp ? gradeAgain(card, this.now()) : gradeGood(card, this.now())
  }

  private completeIfNoUserMoves(): void {
    if (this.lineComplete) return
    if (this.reachedLimit()) {
      this.lineComplete = true
      this.message = 'Line complete'
      return
    }
    if (sideToMove(this.chess.fen()) !== this.repertoire.color) return
    if (acceptedMoves(this.repertoire, positionKey(this.chess.fen())).length === 0) {
      this.lineComplete = true
      this.message = 'Line complete'
    }
  }

  private reachedLimit(): boolean {
    return fullmoveNumber(this.chess.fen()) > this.repertoire.n
  }

  private resetAttempt(): void {
    this.awaitingReplay = false
    this.failedRetry = false
    this.usedHelp = false
    this.lastResult = null
    this.hintSquares = []
    this.solveMoves = []
    this.lineComplete = false
    this.message = ''
  }
}

function lastMoveSquares(chess: Chess): [string, string] | null {
  const history = chess.history({ verbose: true })
  const last = history[history.length - 1]
  return last ? [last.from, last.to] : null
}

export { startKey }
