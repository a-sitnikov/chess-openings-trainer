import { chainMoves } from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'

export type RepertoireImportDiff =
  | { isNew: true }
  | { isNew: false; edited: number; added: number }

export function diffImportedRepertoire(
  imported: RepertoireMeta,
  importedChains: Chain[],
  local: RepertoireMeta | undefined,
  localChains: Chain[],
): RepertoireImportDiff {
  if (!local) return { isNew: true }

  const localBySans = new Map(localChains.map((chain) => [chain.sans, chain]))
  let edited = 0
  let added = 0
  for (const chain of importedChains) {
    const current = localBySans.get(chain.sans)
    if (!current) {
      added += 1
      continue
    }
    if (chainChanged(imported, chain, local, current)) edited += 1
  }
  return { isNew: false, edited, added }
}

function chainChanged(
  imported: RepertoireMeta,
  importedChain: Chain,
  local: RepertoireMeta,
  localChain: Chain,
): boolean {
  return (
    importedChain.lastFen !== localChain.lastFen ||
    fullLine(imported, importedChain) !== fullLine(local, localChain)
  )
}

function fullLine(repertoire: RepertoireMeta, chain: Chain): string {
  return [...repertoire.startSans, ...chainMoves(chain.sans)].join(' ')
}
