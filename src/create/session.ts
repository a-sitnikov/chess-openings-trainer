import { Chess } from 'chess.js'
import {
  fullmoveNumber,
  playUci,
  sideToMove,
} from '../chess/position'
import type { EngineApi, RankedMove } from '../engine/types'
import type { ExplorerMove } from '../explorer/lichess'
import { listUserPositions, saveFromStart, startFen } from '../repertoire/tree'
import type { Repertoire } from '../repertoire/types'
import { createCard, type SrsCard } from '../srs/schedule'

export type OpponentSource = 'engine' | 'lichess'

export interface CreateState {
  fen: string
  sans: string[]
  rankedMoves: RankedMove[]
  explorerMoves: ExplorerMove[]
  message: string
  userTurn: boolean
}

interface CreateOptions {
  repertoire: Repertoire
  cards: Record<string, SrsCard>
  source: OpponentSource
  engine: EngineApi
  explorer: { mostPlayed(fen: string): Promise<ExplorerMove[]> }
}

export class CreateSession {
  private repertoire: Repertoire
  private cards: Record<string, SrsCard>
  private source: OpponentSource
  private engine: EngineApi
  private explorer: { mostPlayed(fen: string): Promise<ExplorerMove[]> }
  private chess: Chess
  private rankedMoves: RankedMove[] = []
  private explorerMoves: ExplorerMove[] = []
  private message = ''
  private startPromise: Promise<CreateState> | null = null

  constructor(options: CreateOptions) {
    this.repertoire = options.repertoire
    this.cards = { ...options.cards }
    this.source = options.source
    this.engine = options.engine
    this.explorer = options.explorer
    this.chess = new Chess(startFen(this.repertoire))
  }

  getCards(): Record<string, SrsCard> {
    return this.cards
  }

  getState(): CreateState {
    return {
      fen: this.chess.fen(),
      sans: this.chess.history(),
      rankedMoves: this.rankedMoves,
      explorerMoves: this.explorerMoves,
      message: this.message,
      userTurn: sideToMove(this.chess.fen()) === this.repertoire.color,
    }
  }

  setSource(source: OpponentSource): void {
    this.source = source
  }

  async start(): Promise<CreateState> {
    if (!this.startPromise) {
      this.startPromise = this.prepareTurn().then(() => this.getState())
    }
    return this.startPromise
  }

  playUser(san: string): CreateState {
    if (sideToMove(this.chess.fen()) !== this.repertoire.color) return this.getState()
    if (!this.isLegal(this.chess.fen(), san)) return this.getState()
    this.chess.move(san)
    this.message = `Played ${san}`
    return this.getState()
  }

  save(): CreateState {
    saveFromStart(this.repertoire, this.chess.history())
    const now = Date.now()
    for (const key of listUserPositions(this.repertoire)) {
      if (!this.cards[key]) this.cards[key] = createCard(key, now)
    }
    this.message = 'Saved'
    return this.getState()
  }

  async playOpponent(san?: string): Promise<CreateState> {
    if (sideToMove(this.chess.fen()) === this.repertoire.color) return this.getState()
    if (fullmoveNumber(this.chess.fen()) > this.repertoire.n) {
      this.message = 'Reached N moves'
      return this.getState()
    }

    if (san) {
      this.chess.move(san)
    } else if (this.source === 'lichess') {
      this.explorerMoves = await this.safeExplorer()
      const pick = this.explorerMoves[0]
      if (pick) {
        this.chess.move(pick.san)
      } else {
        await this.playEngine()
      }
    } else {
      await this.playEngine()
    }

    await this.prepareTurn()
    return this.getState()
  }

  async refreshRanks(): Promise<CreateState> {
    await this.prepareTurn()
    return this.getState()
  }

  async back(): Promise<CreateState> {
    const history = this.chess.history()
    if (history.length === 0) return this.getState()
    this.chess.undo()
    if (sideToMove(this.chess.fen()) !== this.repertoire.color && this.chess.history().length > 0) {
      this.chess.undo()
    }
    await this.prepareTurn()
    return this.getState()
  }

  private async prepareTurn(): Promise<void> {
    if (sideToMove(this.chess.fen()) !== this.repertoire.color) {
      await this.playOpponent()
      return
    }
    const [rankedMoves, explorerMoves] = await Promise.all([
      this.engine.rankMoves(this.chess.fen(), 5),
      this.safeExplorer(),
    ])
    this.rankedMoves = rankedMoves
    this.explorerMoves = explorerMoves
    this.message = 'Choose a move'
  }

  private async playEngine(): Promise<void> {
    const before = this.chess.fen()
    const uci = await this.engine.bestMove(before)
    const played = playUci(before, uci)
    this.chess.move(played.san)
  }

  private async safeExplorer(): Promise<ExplorerMove[]> {
    try {
      return await this.explorer.mostPlayed(this.chess.fen())
    } catch {
      return []
    }
  }

  private isLegal(fen: string, san: string): boolean {
    try {
      const preview = new Chess(fen)
      preview.move(san)
      return true
    } catch {
      return false
    }
  }
}
