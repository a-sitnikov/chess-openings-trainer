import { Button, CloseButton, Group, Radio, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { SansLine } from 'src/ui/SansLine'
import { SidePanel } from 'src/ui/SidePanel'
import type { Color } from 'src/utils/chess/position'

interface IProps {
  color: Color
  startSans: string[]
  openingName: string | null
  onColor: (color: Color) => void
  onBack: () => void
  onSave: (name: string) => void
}

export function CreatePanel({
  color,
  startSans,
  openingName,
  onColor,
  onBack,
  onSave,
}: IProps) {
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
          <Button variant="default" onClick={onBack} disabled={startSans.length === 0}>
            Back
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
      <SansLine multiline sans={startSans} />
      {openingName ? (
        <Group justify="flex-start">
          <Button variant="default" color="gray" onClick={pickNameHandle}>
            {openingName}
          </Button>
        </Group>
      ) : null}
    </SidePanel>
  )
}
