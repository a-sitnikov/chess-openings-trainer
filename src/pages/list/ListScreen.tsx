import { Button, Group, Stack } from '@mantine/core'
import { Link } from 'wouter'
import { pagePath, type PageScreen } from 'src/utils/nav/routes'
import type { RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'
import { EmptyList } from './EmptyList'
import { RepertoireCard } from './RepertoireCard'

interface IProps {
  repertoires: RepertoireMeta[]
  cardsByRep: Record<string, Record<string, SrsCard>>
  onOpen: (id: string, screen: PageScreen) => void
  onDelete: (id: string) => void
}

export function ListScreen(props: IProps) {
  if (props.repertoires.length === 0) {
    return <EmptyList />
  }

  return (
    <Stack gap="sm">
      <Group>
        <Button component={Link} href={pagePath('create')}>
          Create
        </Button>
      </Group>
      {props.repertoires.map((repertoire) => (
        <RepertoireCard
          key={repertoire.id}
          repertoire={repertoire}
          cards={props.cardsByRep[repertoire.id] ?? {}}
          onOpen={props.onOpen}
          onDelete={() => props.onDelete(repertoire.id)}
        />
      ))}
    </Stack>
  )
}
