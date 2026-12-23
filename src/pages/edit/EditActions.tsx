import { Button, Group } from '@mantine/core'
import { useShallow } from 'zustand/react/shallow'
import { SaveButton } from 'src/ui/SaveButton'
import { useContextBoardStore } from 'src/utils/board/useContextBoardStore'
import { createChain, saveAction } from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { createCard, ensureCards, type SrsCard } from 'src/utils/srs/schedule'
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
  const action = saveAction(chain, sans, chains)

  function saveHandle() {
    if (action === 'saved' || action === 'disabled') return
    if (action === 'update' && chain) {
      const nextChain = createChain(repertoire.id, repertoire.startSans, sans)
      const nextCards = { ...cards }
      delete nextCards[chain.sans]
      nextCards[nextChain.sans] = createCard(nextChain.sans, Date.now())
      onChainChange(nextChain)
      setChains([...chains.filter((item) => item.sans !== chain.sans), nextChain])
      void deleteChain(repertoire.id, chain.sans)
        .then(() => putChain(nextChain))
        .then(() => {
          onSave(repertoire, nextCards)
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
        label={!chain || action === 'create' ? 'Create new' : 'Update'}
        saved={action === 'saved'}
        disabled={!(action === 'create' || action === 'update')}
        onSave={saveHandle}
      />
    </Group>
  )
}
