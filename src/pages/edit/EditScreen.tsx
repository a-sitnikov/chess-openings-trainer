import { useState } from 'react'
import { Chess } from 'chess.js'
import { Center, Loader } from '@mantine/core'
import { chainSans, chainsMatchingPrefix, pickEditChain } from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { useChains } from 'src/utils/repertoire/useChains'
import type { SrsCard } from 'src/utils/srs/schedule'
import { EditErrorScreen } from './EditErrorScreen'
import { EditSession } from './EditSession'

function firstIllegalSan(sans: string[]): string | null {
  const chess = new Chess()
  for (const san of sans) {
    try {
      chess.move(san)
    } catch {
      return san
    }
  }
  return null
}

function chainFromInitial(chains: Chain[], initialSans: string[]): Chain | null {
  if (initialSans.length === 0) return null
  const matches = chainsMatchingPrefix(chains, initialSans)
  return (
    matches.find((chain) => chain.sans === chainSans(initialSans)) ?? matches[0] ?? null
  )
}

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  initialSans?: string[]
  onSave: (repertoire: RepertoireMeta, cards: Record<string, SrsCard>) => void
}

export function EditScreen({
  repertoire,
  cards,
  initialSans = [],
  onSave,
}: IProps) {
  const { chains, setChains, loading } = useChains(repertoire.id)
  const [openedAt] = useState(() => Date.now())
  const [current, setCurrent] = useState(repertoire)
  const illegalSan = firstIllegalSan([...current.startSans, ...initialSans])

  function saveHandle(next: RepertoireMeta, nextCards: Record<string, SrsCard>) {
    setCurrent(next)
    onSave(next, nextCards)
  }

  if (illegalSan) {
    return <EditErrorScreen san={illegalSan} />
  }

  if (loading || !chains) {
    return (
      <Center py="xl">
        <Loader aria-label="Loading repertoire" />
      </Center>
    )
  }

  return (
    <EditSession
      repertoire={current}
      cards={cards}
      chains={chains}
      setChains={setChains}
      initialChain={chainFromInitial(chains, initialSans) ?? pickEditChain(chains, cards, openedAt)}
      onSave={saveHandle}
    />
  )
}
