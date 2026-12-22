import { Chess } from 'chess.js'
import { DEFAULT_ENGINE_SETTINGS } from './settings'
import type { EngineApi, RankedMove } from './types'

export const ENGINE_NAME = 'Stockfish'

interface Pending {
  kind: 'best' | 'rank'
  fen: string
  multipv: number
  depth: number
  resolve: (value: string | RankedMove[]) => void
  reject: (error: Error) => void
  lines: string[]
}

function parseEval(line: string): string {
  const mate = line.match(/score mate (-?\d+)/)
  if (mate) return `M${mate[1]}`
  const cp = line.match(/score cp (-?\d+)/)
  if (!cp) return '?'
  const value = Number(cp[1]) / 100
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}`
}

function uciToSan(fen: string, uci: string): string {
  return new Chess(fen).move({
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci[4],
  }).san
}

export class StockfishEngine implements EngineApi {
  private worker: Worker
  private ready: Promise<void>
  private queue: Pending[] = []
  private current: Pending | null = null

  constructor() {
    this.worker = new Worker(`${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`)
    this.ready = new Promise((resolve, reject) => {
      const onMessage = (event: MessageEvent<string>) => {
        if (event.data === 'uciok') {
          this.worker.postMessage('isready')
        }
        if (event.data === 'readyok') {
          this.worker.removeEventListener('message', onMessage)
          resolve()
        }
      }
      this.worker.addEventListener('message', onMessage)
      this.worker.addEventListener('error', () => reject(new Error('Stockfish worker failed')))
      this.worker.postMessage('uci')
    })
    this.worker.addEventListener('message', (event: MessageEvent<string>) => {
      this.onLine(String(event.data))
    })
  }

  async bestMove(fen: string, depth = DEFAULT_ENGINE_SETTINGS.depth): Promise<string> {
    return (await this.enqueue('best', fen, 1, depth)) as string
  }

  async rankMoves(
    fen: string,
    multipv = DEFAULT_ENGINE_SETTINGS.moves,
    depth = DEFAULT_ENGINE_SETTINGS.depth,
  ): Promise<RankedMove[]> {
    return (await this.enqueue('rank', fen, multipv, depth)) as RankedMove[]
  }

  private async enqueue(
    kind: 'best' | 'rank',
    fen: string,
    multipv: number,
    depth: number,
  ): Promise<string | RankedMove[]> {
    await this.ready
    return new Promise((resolve, reject) => {
      this.queue.push({ kind, fen, multipv, depth, resolve, reject, lines: [] })
      this.pump()
    })
  }

  private pump(): void {
    if (this.current || this.queue.length === 0) return
    const next = this.queue.shift()
    if (!next) return
    this.current = next
    this.worker.postMessage(`setoption name MultiPV value ${next.multipv}`)
    this.worker.postMessage(`position fen ${next.fen}`)
    this.worker.postMessage(`go depth ${next.depth}`)
  }

  private onLine(line: string): void {
    if (!this.current) return
    if (line.startsWith('info ') && line.includes(' pv ')) {
      this.current.lines.push(line)
    }
    if (!line.startsWith('bestmove ')) return

    const job = this.current
    this.current = null
    const uci = line.split(' ')[1] ?? ''
    try {
      if (job.kind === 'best') {
        job.resolve(uci)
      } else {
        job.resolve(this.collectRanks(job))
      }
    } catch (error) {
      job.reject(error instanceof Error ? error : new Error('Engine parse failed'))
    }
    this.pump()
  }

  private collectRanks(job: Pending): RankedMove[] {
    const byPv = new Map<number, string>()
    for (const line of job.lines) {
      const multipv = Number(line.match(/multipv (\d+)/)?.[1] ?? '1')
      byPv.set(multipv, line)
    }
    return [...byPv.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([rank, line]) => {
        const uci = line.split(' pv ')[1]?.split(' ')[0] ?? ''
        return {
          rank,
          uci,
          san: uciToSan(job.fen, uci),
          evalText: parseEval(line),
        }
      })
      .filter((move) => move.uci)
  }
}

let singleton: StockfishEngine | null = null

export function getEngine(): StockfishEngine {
  if (!singleton) singleton = new StockfishEngine()
  return singleton
}
