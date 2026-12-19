import { Chess } from 'chess.js'
import {
  positionKey,
  sideToMove,
} from '../chess/position'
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
import { getMovesAt } from '../storage/local'

export interface OpponentChoice {
  san: string
  key: string
  rank: number
  ease: number
  reps: number
  lapses: number
  due: boolean
}

export interface TrainerState {
  fen: string
  fenKey: string
  sans: string[]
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
  opponentChoices: OpponentChoice[]
}

interface TrainerOptions {
  repertoire: Repertoire
  cards: Record<string, SrsCard>
  now: () => number
  drillAllBranches?: boolean
  random?: () => number
}

export class TrainerSession {
  private repertoire: Repertoire
  private cards: Record<string, SrsCard>
  private now: () => number
  private drillAllBranches: boolean
  private random: () => number
  private chess: Chess
  private queue: string[]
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
  private opponentChoices: OpponentChoice[] = []
  private startPromise: Promise<TrainerState> | null = null

  constructor(options: TrainerOptions) {
    this.repertoire = options.repertoire
    this.cards = { ...options.cards }
    this.now = options.now
    this.drillAllBranches = Boolean(options.drillAllBranches)
    this.random = options.random ?? Math.random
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
      sans: this.chess.history(),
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
      opponentChoices: this.opponentChoices,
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

  async playUserMove(san: string): Promise<TrainerState> {
    const key = positionKey(this.chess.fen())
    const accepted = await this.acceptedSans(key)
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
    this.opponentChoices = await this.rankedOpponentMoves(positionKey(this.chess.fen()))
    await this.completeIfNoOpponentMoves()
    return this.getState()
  }

  async hint(): Promise<TrainerState> {
    const key = positionKey(this.chess.fen())
    const accepted = await this.acceptedSans(key)
    this.usedHelp = true
    this.failedRetry = true
    this.hintSquares = accepted.map((san) => {
      const preview = new Chess(this.chess.fen())
      return preview.move(san).from
    })
    this.message = 'Hint'
    return this.getState()
  }

  async solve(): Promise<TrainerState> {
    const key = positionKey(this.chess.fen())
    const accepted = await this.acceptedSans(key)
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
    if (this.lineComplete) return this.getState()
    if (sideToMove(this.chess.fen()) !== this.repertoire.color) {
      if ((await this.opponentSans(positionKey(this.chess.fen()))).length === 0) {
        this.lineComplete = true
        this.message = 'Line complete'
        return this.getState()
      }
      await this.playOpponent()
    }
    await this.completeIfNoUserMoves()
    if (!this.lineComplete && sideToMove(this.chess.fen()) === this.repertoire.color) {
      this.message = 'Your move'
    }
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
    while (sideToMove(this.chess.fen()) !== this.repertoire.color) {
      const before = this.chess.fen()
      await this.playOpponent()
      if (this.lineComplete || this.chess.fen() === before) break
    }
    if (sideToMove(this.chess.fen()) === this.repertoire.color) {
      const accepted = await this.acceptedSans(positionKey(this.chess.fen()))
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
    const choices = await this.rankedOpponentMoves(key)
    this.opponentChoices = choices
    const san = this.pickOpponentMove(choices)

    if (!san) {
      this.lineComplete = true
      this.message = 'Line complete'
      return
    }

    this.chess.move(san)
    this.lastOpponentSan = san
  }

  private async rankedOpponentMoves(key: string): Promise<OpponentChoice[]> {
    const saved = await this.opponentMovesAt(key)
    return saved
      .map((move) => {
        const dest = move.destFenKey
        const card = dest ? this.cards[dest] : undefined
        return {
          san: move.san,
          key: dest,
          rank: card?.rank ?? 0,
          ease: card?.ease ?? 2.5,
          reps: card?.reps ?? 0,
          lapses: card?.lapses ?? 0,
          due: !card || card.dueAt <= this.now(),
        }
      })
      .sort((a, b) => a.reps - b.reps || a.san.localeCompare(b.san))
      .slice(0, 5)
  }

  private async acceptedSans(key: string): Promise<string[]> {
    const rows = await getMovesAt(this.repertoire.id, key)
    if (rows.length > 0) {
      return rows.filter((row) => row.role === 'user').map((row) => row.san)
    }
    return acceptedMoves(this.repertoire, key)
  }

  private async opponentSans(key: string): Promise<string[]> {
    return (await this.opponentMovesAt(key)).map((move) => move.san)
  }

  private async opponentMovesAt(key: string): Promise<Array<{ san: string; destFenKey: string }>> {
    const rows = await getMovesAt(this.repertoire.id, key)
    if (rows.length > 0) {
      return rows
        .filter((row) => row.role === 'opponent')
        .map((row) => ({ san: row.san, destFenKey: row.destFenKey }))
    }
    const saved = opponentMoves(this.repertoire, key)
    const moves = this.repertoire.nodes[key]?.moves ?? {}
    return saved.map((san) => ({ san, destFenKey: moves[san] ?? '' }))
  }

  private pickOpponentMove(choices: OpponentChoice[]): string | null {
    if (choices.length === 0) return null
    const minReps = Math.min(...choices.map((choice) => choice.reps))
    const tied = choices.filter((choice) => choice.reps === minReps)
    const index = Math.min(tied.length - 1, Math.floor(this.random() * tied.length))
    return tied[index]?.san ?? null
  }

  private gradeTarget(key: string): void {
    const card = this.cards[key] ?? createCard(key, this.now())
    this.cards[key] =
      this.failedRetry || this.usedHelp ? gradeAgain(card, this.now()) : gradeGood(card, this.now())
  }

  private async completeIfNoUserMoves(): Promise<void> {
    if (this.lineComplete) return
    if (sideToMove(this.chess.fen()) !== this.repertoire.color) return
    if ((await this.acceptedSans(positionKey(this.chess.fen()))).length === 0) {
      this.lineComplete = true
      this.message = 'Line complete'
    }
  }

  private async completeIfNoOpponentMoves(): Promise<void> {
    if (this.lineComplete) return
    if (sideToMove(this.chess.fen()) === this.repertoire.color) return
    if ((await this.opponentSans(positionKey(this.chess.fen()))).length === 0) {
      this.lineComplete = true
      this.message = 'Line complete'
    }
  }

  private resetAttempt(): void {
    this.awaitingReplay = false
    this.failedRetry = false
    this.usedHelp = false
    this.lastResult = null
    this.hintSquares = []
    this.solveMoves = []
    this.lineComplete = false
    this.opponentChoices = []
    this.message = ''
  }
}

function lastMoveSquares(chess: Chess): [string, string] | null {
  const history = chess.history({ verbose: true })
  const last = history[history.length - 1]
  return last ? [last.from, last.to] : null
}

export { startKey }
