import { Button, Group, Modal, Stack, Text } from '@mantine/core'
import { MoveLine } from '../../ui/MoveLine'
import { chainMoves } from '../../utils/repertoire/chains'
import type { Chain, RepertoireMeta } from '../../utils/repertoire/types'

interface IProps {
  chain: Chain | null
  repertoire: RepertoireMeta
  onClose: () => void
  onConfirm: () => void
}

export function ChainDeleteModal({
  chain,
  repertoire,
  onClose,
  onConfirm,
}: IProps) {
  const lineSans = chain ? [...repertoire.startSans, ...chainMoves(chain.sans)] : []

  return (
    <Modal
      opened={chain !== null}
      onClose={onClose}
      title="Delete chain"
    >
      <Stack>
        <Text>Delete this chain?</Text>
        {chain ? <MoveLine sans={lineSans} /> : null}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button color="red" onClick={onConfirm}>
            Delete chain
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
