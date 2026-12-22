import { EditableText } from 'src/ui/EditableText'
import type { RepertoireMeta } from 'src/utils/repertoire/types'
import type { SrsCard } from 'src/utils/srs/schedule'

interface IProps {
  repertoire: RepertoireMeta
  cards: Record<string, SrsCard>
  onSave: (repertoire: RepertoireMeta, cards: Record<string, SrsCard>) => void
}

export function EditTitle({ repertoire, cards, onSave }: IProps) {
  function renameHandle(name: string) {
    onSave({ ...repertoire, name }, cards)
  }

  return (
    <EditableText
      name={repertoire.name}
      label="Name"
      requiredError="Name is required"
      onSave={renameHandle}
    />
  )
}
