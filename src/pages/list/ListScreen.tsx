import { useState } from 'react'
import { Stack } from '@mantine/core'
import { useLocation } from 'wouter'
import { pagePath, type PageScreen } from 'src/utils/nav/routes'
import type { RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'
import { DeleteModal } from './DeleteModal'
import { EmptyList } from './EmptyList'
import { RepertoireCard } from './RepertoireCard'

interface IProps {
  repertoires: RepertoireMeta[]
  cardsByRep: Record<string, Record<string, SrsCard>>
  onOpen: (id: string, screen: PageScreen) => void
  onDelete: (id: string) => void
}

export function ListScreen(props: IProps) {
  const [, setLocation] = useLocation()
  const [pendingDelete, setPendingDelete] = useState<RepertoireMeta | null>(null)

  function confirmDeleteHandle() {
    if (!pendingDelete) return
    props.onDelete(pendingDelete.id)
    setPendingDelete(null)
  }

  function createHandle() {
    setLocation(pagePath('create'))
  }

  if (props.repertoires.length === 0) {
    return <EmptyList onCreate={createHandle} />
  }

  return (
    <Stack gap="sm">
      {props.repertoires.map((repertoire) => (
        <RepertoireCard
          key={repertoire.id}
          repertoire={repertoire}
          cards={props.cardsByRep[repertoire.id] ?? {}}
          onOpen={props.onOpen}
          onDelete={setPendingDelete}
        />
      ))}
      <DeleteModal
        repertoire={pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDeleteHandle}
      />
    </Stack>
  )
}
