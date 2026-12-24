import { Button, Group } from '@mantine/core'
import { useShallow } from 'zustand/react/shallow'
import { SaveButton } from 'src/ui/SaveButton'
import { useContextBoardStore } from 'src/utils/board/useContextBoardStore'
import {
  chainSans,
  chainsForUpdate,
  createChain,
  replacementChains,
  saveAction,
} from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { ensureCards, type SrsCard } from 'src/utils/srs/schedule'
import { deleteChain, putChain } from 'src/utils/storage/local'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  chains: Chain[]
  setChains: (chains: Chain[]) => void
  chain: Chain | null
  onChainChange: (chain: Chain) => void
  onSave: (repertoire: RepertoireMeta, cards: Record<string, SrsCard>) => void
}

export function EditActions({
  repertoire,
  cards,
  chains,
  setChains,
  chain,
  onChainChange,
  onSave,
}: IProps) {
  const { sans, canBack, canForward, back, forward } = useContextBoardStore(
    useShallow((state) => ({
      sans: state.sans,
      canBack: state.canBack,
      canForward: state.canForward,
      back: state.back,
      forward: state.forward,
    })),
  )
  const action = saveAction(chain, sans, chains, repertoire)

  function saveHandle() {
    if (action === 'saved' || action === 'disabled') return
    if (action === 'update') {
      const remove = chainsForUpdate(repertoire, chain, sans, chains)
      const next = replacementChains(repertoire, chain, sans, chains)
      const nextCards = { ...cards }
      for (const item of remove) delete nextCards[item.sans]
      const nextChain = next.find((item) => item.sans === chainSans(sans)) ?? next[0]
      if (nextChain) onChainChange(nextChain)
      setChains([
        ...chains.filter((item) => !remove.some((old) => old.sans === item.sans)),
        ...next,
      ])
      void persistUpdatedChains(repertoire.id, remove, next).then(() => {
        onSave(
          repertoire,
          ensureCards(
            nextCards,
            next.map((item) => item.sans),
            Date.now(),
          ),
        )
      })
      return
    }

    const created = createChain(repertoire.id, repertoire.startSans, sans)
    onChainChange(created)
    setChains([...chains, created])
    void putChain(created).then(() => {
      onSave(repertoire, ensureCards(cards, [created.sans], Date.now()))
    })
  }

  return (
    <Group className="edit-actions" gap="xs">
      <Button variant="default" onClick={back} disabled={!canBack}>
        Back
      </Button>
      <Button variant="default" onClick={forward} disabled={!canForward}>
        Forward
      </Button>
      <SaveButton
        label={action === 'update' ? 'Update' : !chain || action === 'create' ? 'Create new' : 'Update'}
        saved={action === 'saved'}
        disabled={!(action === 'create' || action === 'update')}
        onSave={saveHandle}
      />
    </Group>
  )
}

async function persistUpdatedChains(
  repertoireId: string,
  remove: Chain[],
  next: Chain[],
): Promise<void> {
  for (const item of remove) await deleteChain(repertoireId, item.sans)
  for (const item of next) await putChain(item)
}
