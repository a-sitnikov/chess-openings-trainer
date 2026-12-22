import { Chess } from 'chess.js'
import { moveFromSan, sideToMove } from '../chess/position'
import { chainMoves, chainSans, pickDueChain, startFen } from '../repertoire/chains'
import type { Chain, RepertoireMeta } from '../repertoire/types'
import {
  createCard,
  gradeAgain,
  gradeGood,
  type SrsCard,
} from '../srs/schedule'

export interface TrainerState {
  fen: string
  sans: string[]
  chainSans: string[]
  message: string
  lastResult: 'correct' | 'wrong' | null
  awaitingReplay: boolean
  failedRetry: boolean
  lastMove: [string, string] | null
  hintSquares: string[]
  solveMoves: Array<{ from: string; to: string }>
  lineComplete: boolean
  dueLeft: number
}

interface TrainerOptions {
  repertoire: RepertoireMeta
  chains: Chain[]
  cards: Record<string, SrsCard>
  now: () => number
  startSans?: string[]
}

export class TrainerSession {
  private repertoire: RepertoireMeta
  private chains: Chain[]
  private cards: Record<string, SrsCard>
  private now: () => number
  private startSans: string[]
  private chess: Chess
  private chain: Chain | null = null
  private awaitingReplay = false
  private failedRetry = false
  private usedHelp = false
  private graded = false
  private message = ''
  private lastResult: 'correct' | 'wrong' | null = null
  private hintSquares: string[] = []
  private solveMoves: Array<{ from: string; to: string }> = []
  private lineComplete = false
  private startPromise: Promise<TrainerState> | null = null

  constructor(options: TrainerOptions) {
    this.repertoire = options.repertoire
    this.chains = options.chains
    this.cards = { ...options.cards }
    this.now = options.now
    this.startSans = options.startSans ?? []
    this.chess = new Chess(startFen(this.repertoire))
  }

  getCards(): Record<string, SrsCard> {
    return this.cards
  }

  getState(): TrainerState {
    return {
      fen: this.chess.fen(),
      sans: this.chess.history(),
      chainSans: this.chain ? chainMoves(this.chain.sans) : [],
      message: this.message,
      lastResult: this.lastResult,
      awaitingReplay: this.awaitingReplay,
      failedRetry: this.failedRetry,
      lastMove: lastMoveSquares(this.chess),
      hintSquares: this.hintSquares,
      solveMoves: this.solveMoves,
      lineComplete: this.lineComplete,
      dueLeft: this.dueCount(),
    }
  }

  async start(): Promise<TrainerState> {
    if (!this.startPromise) {
      this.startPromise = (async () => {
        this.loadChain(this.preferredChain() ?? pickDueChain(this.chains, this.cards, this.now()))
        this.playOpponentMoves()
        return this.getState()
      })()
    }
    return this.startPromise
  }

  async playMove(san: string): Promise<TrainerState> {
    if (!this.chain || this.lineComplete) return this.getState()
    const expected = chainMoves(this.chain.sans)[this.chess.history().length]
    if (!expected) {
      this.completeChain()
      return this.getState()
    }

    if (san !== expected) {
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
    this.awaitingReplay = false

    if (this.chess.history().length >= chainMoves(this.chain.sans).length) {
      this.completeChain()
    } else {
      this.playOpponentMoves()
      if (!this.lineComplete) this.message = 'Your move'
    }
    return this.getState()
  }

  async hint(): Promise<TrainerState> {
    const expected = this.expectedMove()
    if (!expected) return this.getState()
    this.usedHelp = true
    this.failedRetry = true
    this.hintSquares = [moveFromSan(this.chess.fen(), expected).from]
    this.message = 'Hint'
    return this.getState()
  }

  async solve(): Promise<TrainerState> {
    const expected = this.expectedMove()
    if (!expected) return this.getState()
    this.usedHelp = true
    this.failedRetry = true
    this.solveMoves = [moveFromSan(this.chess.fen(), expected)]
    this.message = 'Solve'
    return this.getState()
  }

  async nextChain(): Promise<TrainerState> {
    this.loadChain(pickDueChain(this.chains, this.cards, this.now()))
    this.playOpponentMoves()
    return this.getState()
  }

  private preferredChain(): Chain | null {
    if (this.startSans.length === 0) return null
    const key = chainSans(this.startSans)
    return this.chains.find((chain) => chain.sans === key) ?? null
  }

  private loadChain(chain: Chain | null): void {
    this.resetAttempt()
    this.chess = new Chess(startFen(this.repertoire))
    this.chain = chain
    if (!chain) {
      this.message = this.chains.length === 0 ? 'No due cards' : 'No due cards'
      this.lineComplete = true
      return
    }
    if (!this.cards[chain.sans]) this.cards[chain.sans] = createCard(chain.sans, this.now())
    this.message = 'Your move'
  }

  private completeChain(): void {
    this.lineComplete = true
    this.message = 'Line complete'
    this.gradeChain()
  }

  private gradeChain(): void {
    if (!this.chain || this.graded) return
    const card = this.cards[this.chain.sans] ?? createCard(this.chain.sans, this.now())
    this.cards[this.chain.sans] =
      this.failedRetry || this.usedHelp ? gradeAgain(card, this.now()) : gradeGood(card, this.now())
    this.graded = true
  }

  private playOpponentMoves(): void {
    if (!this.chain || this.lineComplete) return
    while (sideToMove(this.chess.fen()) !== this.repertoire.color) {
      const expected = this.expectedMove()
      if (!expected) {
        this.completeChain()
        return
      }
      this.chess.move(expected)
      if (this.chess.history().length >= chainMoves(this.chain.sans).length) {
        this.completeChain()
        return
      }
    }
  }

  private expectedMove(): string | null {
    if (!this.chain || this.lineComplete) return null
    return chainMoves(this.chain.sans)[this.chess.history().length] ?? null
  }

  private dueCount(): number {
    return this.chains.filter((chain) => {
      const card = this.cards[chain.sans]
      return !card || card.dueAt <= this.now()
    }).length
  }

  private resetAttempt(): void {
    this.awaitingReplay = false
    this.failedRetry = false
    this.usedHelp = false
    this.graded = false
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
