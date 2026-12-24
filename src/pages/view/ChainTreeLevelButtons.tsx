import { Button, Group } from '@mantine/core'
import type { ChainTreeLevel } from 'src/utils/repertoire/chainTree'

interface IProps {
  levels: ChainTreeLevel[]
  onShow: (moveNumber: number) => void
}

export function ChainTreeLevelButtons({ levels, onShow }: IProps) {
  return (
    <Group gap="xs" aria-label="Tree levels">
      {levels.map((level) => (
        <Button
          key={level.moveNumber}
          type="button"
          size="compact-xs"
          variant="default"
          aria-label={`Show move ${level.moveNumber}`}
          onClick={() => onShow(level.moveNumber)}
        >
          {level.moveNumber}
        </Button>
      ))}
    </Group>
  )
}
