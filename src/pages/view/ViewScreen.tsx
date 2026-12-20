import { useState } from 'react'
import { Center, Loader, Paper, Stack, Text } from '@mantine/core'
import { VirtuosoGrid } from 'react-virtuoso'
import type { Chain, RepertoireMeta } from '../../utils/repertoire/types'
import { useChains } from '../../utils/repertoire/useChains'
import type { SrsCard } from '../../utils/srs/schedule'
import { deleteChain } from '../../utils/storage/local'
import { ChainCard } from './ChainCard'
import { ChainDeleteModal } from './ChainDeleteModal'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  onEdit: (sans: string[]) => void
  onDelete: (chainId: string) => void
}

export function ViewScreen({
  repertoire,
  cards,
  onEdit,
  onDelete,
}: IProps) {
  const { chains, setChains, loading } = useChains(repertoire.id)
  const [now] = useState(() => Date.now())
  const [pendingDelete, setPendingDelete] = useState<Chain | null>(null)

  function deleteRequestHandle(chain: Chain) {
    setPendingDelete(chain)
  }

  function closeHandle() {
    setPendingDelete(null)
  }

  function confirmDeleteHandle() {
    if (!pendingDelete || !chains) return
    const chainId = pendingDelete.id
    void deleteChain(chainId).then(() => {
      setChains(chains.filter((chain) => chain.id !== chainId))
      onDelete(chainId)
      setPendingDelete(null)
    })
  }

  if (loading || !chains) {
    return (
      <Center py="xl">
        <Loader aria-label="Loading repertoire" />
      </Center>
    )
  }

  if (chains.length === 0) {
    return (
      <Paper p="md" withBorder>
        <Text c="dimmed">No saved chains yet.</Text>
      </Paper>
    )
  }

  function itemContent(_index: number, chain: Chain) {
    return (
      <ChainCard
        chain={chain}
        repertoire={repertoire}
        cards={cards}
        now={now}
        onEdit={onEdit}
        onDelete={deleteRequestHandle}
      />
    )
  }

  function itemKey(_index: number, chain: Chain) {
    return chain.id
  }

  return (
    <Stack>
      <Text c="dimmed">
        {repertoire.name} · {chains.length} chains
      </Text>
      <VirtuosoGrid
        useWindowScroll
        data={chains}
        initialItemCount={Math.min(8, chains.length)}
        overscan={8}
        listClassName="view-grid"
        itemClassName="view-grid-item"
        computeItemKey={itemKey}
        itemContent={itemContent}
      />
      <ChainDeleteModal
        chain={pendingDelete}
        repertoire={repertoire}
        onClose={closeHandle}
        onConfirm={confirmDeleteHandle}
      />
    </Stack>
  )
}
