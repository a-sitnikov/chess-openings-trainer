import { Button, Group, Modal, Stack, Text } from '@mantine/core'
import { SansLine } from 'src/ui/SansLine'
import { chainMoves } from 'src/utils/repertoire/chains'
import type { Chain, RepertoireMeta } from 'src/utils/repertoire/types'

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
  return (
    <Modal
      opened={chain !== null}
      onClose={onClose}
      title="Delete chain"
    >
      <Stack>
        <Text>Delete this chain?</Text>
        {chain ? (
          <SansLine sans={[...repertoire.startSans, ...chainMoves(chain.sans)]} />
        ) : null}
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
