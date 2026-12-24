import { useState } from 'react'
import { Center, Group, Loader, Paper, Stack, Text } from '@mantine/core'
import { VirtuosoGrid } from 'react-virtuoso'
import { useLocation, useSearch } from 'wouter'
import { pagePath, parseViewMode } from 'src/utils/nav/routes'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import { useChains } from 'src/utils/repertoire/useChains'
import type { SrsCard } from 'src/utils/srs/schedule'
import { deleteChain } from 'src/utils/storage/local'
import { ChainCard } from './ChainCard'
import { ChainDeleteModal } from './ChainDeleteModal'
import { ChainTree } from './ChainTree'
import { ViewModeSwitch, type ViewMode } from './ViewModeSwitch'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  onEdit: (sans: string[]) => void
  onTrain: (sans: string[]) => void
  onDelete: (sans: string) => void
}

export function ViewScreen({
  repertoire,
  cards,
  onEdit,
  onTrain,
  onDelete,
}: IProps) {
  const { chains, setChains, loading } = useChains(repertoire.id)
  const [now] = useState(() => Date.now())
  const [pendingDelete, setPendingDelete] = useState<Chain | null>(null)
  const search = useSearch()
  const [, setLocation] = useLocation()
  const mode = parseViewMode(search)

  function modeChangeHandle(next: ViewMode) {
    setLocation(pagePath('view', repertoire.id, [], next))
  }

  function confirmDeleteHandle() {
    if (!pendingDelete || !chains) return
    const sans = pendingDelete.sans
    void deleteChain(repertoire.id, sans).then(() => {
      setChains(chains.filter((chain) => chain.sans !== sans))
      onDelete(sans)
      setPendingDelete(null)
    })
  }

  if (loading || !chains) {
    return (
      <Center className="view-page" py="xl">
        <Loader aria-label="Loading repertoire" />
      </Center>
    )
  }

  if (chains.length === 0) {
    return (
      <Paper className="view-page" p="md" withBorder>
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
        onTrain={onTrain}
        onDelete={setPendingDelete}
      />
    )
  }

  return (
    <Stack className="view-page">
      <Group justify="space-between" align="center">
        <Text c="dimmed">
          {repertoire.name} · {chains.length} chains
        </Text>
        <ViewModeSwitch value={mode} onChange={modeChangeHandle} />
      </Group>
      {mode === 'cards' ? (
        <VirtuosoGrid
          useWindowScroll
          data={chains}
          initialItemCount={Math.min(8, chains.length)}
          overscan={8}
          listClassName="view-grid"
          itemClassName="view-grid-item"
          computeItemKey={(_index, chain) => chain.sans}
          itemContent={itemContent}
        />
      ) : (
        <ChainTree repertoire={repertoire} chains={chains} onEdit={onEdit} />
      )}
      <ChainDeleteModal
        chain={pendingDelete}
        repertoire={repertoire}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDeleteHandle}
      />
    </Stack>
  )
}
