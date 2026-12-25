import { Button, CloseButton, Group, Radio, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { useShallow } from 'zustand/react/shallow'
import { SansLine } from 'src/ui/SansLine'
import { SidePanel } from 'src/ui/SidePanel'
import { useContextBoardStore } from 'src/utils/board/useContextBoardStore'
import type { Color } from 'src/utils/chess/position'

interface IProps {
  color: Color
  openingName: string | null
  onColor: (color: Color) => void
  onSave: (name: string) => void
  onCancel: () => void
}

export function CreatePanel({
  color,
  openingName,
  onColor,
  onSave,
  onCancel,
}: IProps) {
  const { sans, canBack, back } = useContextBoardStore(
    useShallow((state) => ({
      sans: state.sans,
      canBack: state.canBack,
      back: state.back,
    })),
  )
  const form = useForm({
    initialValues: { name: '' },
    validate: {
      name: (value) => (value.trim() ? null : 'Name is required'),
    },
  })

  function colorHandle(value: string) {
    if (value === 'white' || value === 'black') onColor(value)
  }

  function pickNameHandle() {
    if (!openingName) return
    form.setFieldValue('name', openingName)
  }

  function clearNameHandle() {
    form.setFieldValue('name', '')
  }

  function submitHandle(values: { name: string }) {
    onSave(values.name.trim())
  }

  return (
    <SidePanel
      actions={
        <>
          <Button variant="default" onClick={back} disabled={!canBack}>
            Back
          </Button>
          <Button variant="default" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" form="create-repertoire">
            Save
          </Button>
        </>
      }
    >
      <form id="create-repertoire" onSubmit={form.onSubmit(submitHandle)}>
        <Stack gap="md">
          <TextInput
            label="Name"
            {...form.getInputProps('name')}
            rightSection={
              form.values.name ? (
                <CloseButton aria-label="Clear name" onClick={clearNameHandle} />
              ) : null
            }
          />
          <Radio.Group label="Color" value={color} onChange={colorHandle}>
            <Group mt="xs">
              <Radio value="white" label="White" />
              <Radio value="black" label="Black" />
            </Group>
          </Radio.Group>
        </Stack>
      </form>
      <SansLine multiline sans={sans} />
      {openingName ? (
        <Group justify="flex-start" wrap="nowrap" w="100%" className="create-opening-name-row">
          <Button
            className="create-opening-name"
            variant="default"
            color="gray"
            onClick={pickNameHandle}
          >
            <span className="create-opening-name-label">{openingName}</span>
          </Button>
        </Group>
      ) : null}
    </SidePanel>
  )
}
