import { Text } from '@mantine/core'
import type { RepertoireExport } from 'src/utils/export/payload'

interface IProps {
  repertoire: RepertoireExport
}

export function ImportRepertoireInfo({ repertoire }: IProps) {
  return (
    <Text c="dimmed" size="sm">
      repertoires {repertoire.repertoires.length} · chains {repertoire.chains.length}
    </Text>
  )
}
