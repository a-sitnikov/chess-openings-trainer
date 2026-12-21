import { useEffect, useState, type ChangeEvent } from 'react'
import { Button, Checkbox, Group, Stack, Text } from '@mantine/core'
import { ImportRepertoireCard } from './ImportRepertoireCard'
import { ImportRepertoireInfo } from './ImportRepertoireInfo'
import { ImportTrainProgressInfo } from './ImportTrainProgressInfo'
import { diffImportedRepertoire } from 'src/utils/import/diff'
import type { ImportPayload } from 'src/utils/import/parse'
import type { ImportSelection } from 'src/utils/import/apply'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'
import { listAllChains } from 'src/utils/storage/local'

interface IProps {
  payload: ImportPayload
  repertoires: RepertoireMeta[]
  cardsByRep: Record<string, Record<string, SrsCard>>
  onImport: (selection: ImportSelection) => Promise<void>
  onCancel: () => void
}

export function ImportScreen({ payload, repertoires, cardsByRep, onImport, onCancel }: IProps) {
  const [repertoireChecked, setRepertoireChecked] = useState(Boolean(payload.repertoire))
  const [trainChecked, setTrainChecked] = useState(Boolean(payload.trainProgress))
  const [localChains, setLocalChains] = useState<Chain[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void listAllChains().then(setLocalChains)
  }, [])

  function repertoireHandle(event: ChangeEvent<HTMLInputElement>) {
    setRepertoireChecked(event.currentTarget.checked)
  }

  function trainHandle(event: ChangeEvent<HTMLInputElement>) {
    setTrainChecked(event.currentTarget.checked)
  }

  async function importHandle() {
    setError(null)
    try {
      await onImport({
        repertoire: Boolean(payload.repertoire) && repertoireChecked,
        trainProgress: Boolean(payload.trainProgress) && trainChecked,
      })
    } catch {
      setError('Could not import data.')
    }
  }

  function cardsFor(repertoireId: string): Record<string, SrsCard> {
    if (payload.trainProgress && trainChecked) {
      return payload.trainProgress.cards[repertoireId] ?? {}
    }
    return cardsByRep[repertoireId] ?? {}
  }

  return (
    <div className="import-page">
      <Stack gap="sm" className="import-sticky-top">
        {payload.trainProgress && (
          <>
            <Checkbox label="Train progress" checked={trainChecked} onChange={trainHandle} />
            <ImportTrainProgressInfo trainProgress={payload.trainProgress} />
          </>
        )}
        {payload.repertoire && (
          <>
            <Checkbox label="Repertoire" checked={repertoireChecked} onChange={repertoireHandle} />
            <ImportRepertoireInfo repertoire={payload.repertoire} />
          </>
        )}
      </Stack>
      <div className="import-list">
        {payload.repertoire && repertoireChecked && (
          <Stack gap="sm">
            {payload.repertoire.repertoires.map((repertoire) => (
              <ImportRepertoireCard
                key={repertoire.id}
                repertoire={repertoire}
                cards={cardsFor(repertoire.id)}
                diff={diffImportedRepertoire(
                  repertoire,
                  payload.repertoire?.chains.filter((chain) => chain.repertoireId === repertoire.id) ??
                    [],
                  repertoires.find((item) => item.id === repertoire.id),
                  localChains.filter((chain) => chain.repertoireId === repertoire.id),
                )}
              />
            ))}
          </Stack>
        )}
      </div>
      <Stack gap="sm" className="import-sticky-bottom">
        {error && <Text c="red">Could not import data.</Text>}
        <Group grow>
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            onClick={() => void importHandle()}
            disabled={
              !(Boolean(payload.repertoire) && repertoireChecked) &&
              !(Boolean(payload.trainProgress) && trainChecked)
            }
          >
            Import
          </Button>
        </Group>
      </Stack>
    </div>
  )
}
