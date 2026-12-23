import { Chess } from 'chess.js'
import { createStore } from 'zustand/vanilla'
import { moveFromSan, sideToMove } from 'src/utils/chess/position'
import { chainMoves, chainSans, pickDueChain, startFen } from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { createCard, gradeAgain, gradeGood, type SrsCard } from 'src/utils/srs/schedule'

export type TrainerStatus =
  | 'waiting'
  | 'yourMove'
  | 'correct'
  | 'wrong'
  | 'hint'
  | 'solve'
  | 'complete'
  | 'empty'

export interface TrainerState {
  fen: string
  sans: string[]
  chainSans: string[]
  status: TrainerStatus
  lastResult: 'correct' | 'wrong' | null
  awaitingReplay: boolean
  failedRetry: boolean
  lastMove: [string, string] | null
  hintSquares: string[]
  solveMoves: Array<{ from: string; to: string }>
  failSquare: string | null
  lineComplete: boolean
  dueLeft: number
}

export interface TrainerStoreState extends TrainerState {
  start: () => void
  playMove: (san: string) => void
  revertWrongMove: () => void
  playOpponentMoves: () => void
  hint: () => void
  solve: () => void
  nextChain: () => void
  getCards: () => Record<string, SrsCard>
}

export type TrainerStore = ReturnType<typeof createTrainerStore>

export interface TrainerStoreOptions {
  repertoire: RepertoireMeta
  chains: Chain[]
  cards: Record<string, SrsCard>
  now: () => number
  startSans?: string[]
}

export function createTrainerStore(options: TrainerStoreOptions) {
  const repertoire = options.repertoire
  const chains = options.chains
  const cards = { ...options.cards }
  const now = options.now
  const startSans = options.startSans ?? []
  let chess = new Chess(startFen(repertoire))
  let chain: Chain | null = null
  let awaitingReplay = false
  let failedRetry = false
  let usedHelp = false
  let graded = false
  let status: TrainerStatus = 'waiting'
  let lastResult: 'correct' | 'wrong' | null = null
  let hintSquares: string[] = []
  let solveMoves: Array<{ from: string; to: string }> = []
  let failSquare: string | null = null
  let holdingWrong = false
  let lineComplete = false
  let started = false

  function dueCount(): number {
    return chains.filter((item) => {
      const card = cards[item.sans]
      return !card || card.dueAt <= now()
    }).length
  }

  function acceptedLength(): number {
    return holdingWrong ? chess.history().length - 1 : chess.history().length
  }

  function expectedMove(): string | null {
    if (!chain || lineComplete || holdingWrong) return null
    return chainMoves(chain.sans)[acceptedLength()] ?? null
  }

  function snapshot(): TrainerState {
    const history = chess.history({ verbose: true })
    const last = history[history.length - 1]
    return {
      fen: chess.fen(),
      sans: (holdingWrong ? history.slice(0, -1) : history).map((move) => move.san),
      chainSans: chain ? chainMoves(chain.sans) : [],
      status,
      lastResult,
      awaitingReplay,
      failedRetry,
      lastMove: last ? [last.from, last.to] : null,
      hintSquares,
      solveMoves,
      failSquare,
      lineComplete,
      dueLeft: dueCount(),
    }
  }

  function resetAttempt(): void {
    awaitingReplay = false
    failedRetry = false
    usedHelp = false
    graded = false
    lastResult = null
    hintSquares = []
    solveMoves = []
    failSquare = null
    holdingWrong = false
    lineComplete = false
    status = 'waiting'
  }

  function gradeChain(): void {
    if (!chain || graded) return
    const card = cards[chain.sans] ?? createCard(chain.sans, now())
    cards[chain.sans] =
      failedRetry || usedHelp ? gradeAgain(card, now()) : gradeGood(card, now())
    graded = true
  }

  function completeChain(): void {
    lineComplete = true
    status = 'complete'
    gradeChain()
  }

  function loadChain(next: Chain | null): void {
    resetAttempt()
    chess = new Chess(startFen(repertoire))
    chain = next
    if (!next) {
      status = 'empty'
      lineComplete = true
      return
    }
    if (!cards[next.sans]) cards[next.sans] = createCard(next.sans, now())
    status = sideToMove(chess.fen()) === repertoire.color ? 'yourMove' : 'waiting'
  }

  function preferredChain(): Chain | null {
    if (startSans.length === 0) return null
    return chains.find((item) => item.sans === chainSans(startSans)) ?? null
  }

  function releaseWrongMove(): void {
    if (!holdingWrong) return
    chess.undo()
    holdingWrong = false
    failSquare = null
  }

  function playOpponentMovesNow(): void {
    if (!chain || lineComplete || holdingWrong) return
    while (sideToMove(chess.fen()) !== repertoire.color) {
      const expected = expectedMove()
      if (!expected) {
        completeChain()
        return
      }
      chess.move(expected)
      if (acceptedLength() >= chainMoves(chain.sans).length) {
        completeChain()
        return
      }
    }
    if (!lineComplete) status = 'yourMove'
  }

  function startSession(): void {
    if (started) return
    started = true
    loadChain(preferredChain() ?? pickDueChain(chains, cards, now()))
  }

  startSession()

  return createStore<TrainerStoreState>()((set) => {
    function publish(): void {
      set(snapshot())
    }

    return {
      ...snapshot(),
      start: () => {
        startSession()
        publish()
      },
      playMove: (san) => {
        if (!chain || lineComplete || holdingWrong) return
        const expected = chainMoves(chain.sans)[acceptedLength()]
        if (!expected) {
          completeChain()
          publish()
          return
        }
        if (san !== expected) {
          failSquare = chess.move(san).to
          status = 'wrong'
          lastResult = 'wrong'
          awaitingReplay = true
          failedRetry = true
          holdingWrong = true
          publish()
          return
        }
        chess.move(san)
        lastResult = 'correct'
        status = 'correct'
        hintSquares = []
        solveMoves = []
        failSquare = null
        awaitingReplay = false
        if (acceptedLength() >= chainMoves(chain.sans).length) completeChain()
        publish()
      },
      revertWrongMove: () => {
        if (!holdingWrong) return
        releaseWrongMove()
        publish()
      },
      playOpponentMoves: () => {
        playOpponentMovesNow()
        publish()
      },
      hint: () => {
        releaseWrongMove()
        const expected = expectedMove()
        if (!expected) {
          publish()
          return
        }
        usedHelp = true
        failedRetry = true
        hintSquares = [moveFromSan(chess.fen(), expected).from]
        status = 'hint'
        publish()
      },
      solve: () => {
        releaseWrongMove()
        const expected = expectedMove()
        if (!expected) {
          publish()
          return
        }
        usedHelp = true
        failedRetry = true
        solveMoves = [moveFromSan(chess.fen(), expected)]
        status = 'solve'
        publish()
      },
      nextChain: () => {
        loadChain(pickDueChain(chains, cards, now()))
        publish()
      },
      getCards: () => cards,
    }
  })
}
