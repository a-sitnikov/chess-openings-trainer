import { useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { ActionIcon, Group, Text, TextInput, UnstyledButton } from '@mantine/core'
import { useClickOutside } from 'src/utils/hooks/useClickOutside'

interface IProps {
  name: string
  label: string
  requiredError: string
  onSave: (name: string) => void
}

export function EditableText({ name, label, requiredError, onSave }: IProps) {
  const rowRef = useRef<HTMLDivElement>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(name)
  const [error, setError] = useState<string | null>(null)

  function startEditHandle() {
    setDraft(name)
    setError(null)
    setEditing(true)
  }

  function resetHandle() {
    setDraft(name)
    setError(null)
    setEditing(false)
  }

  function draftHandle(event: ChangeEvent<HTMLInputElement>) {
    setDraft(event.currentTarget.value)
    setError(null)
  }

  function applyHandle() {
    const next = draft.trim()
    if (!next) {
      setError(requiredError)
      return
    }
    if (next !== name) onSave(next)
    setEditing(false)
  }

  function keyHandle(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') applyHandle()
  }

  function outsideHandle() {
    if (draft.trim() !== name.trim()) return
    resetHandle()
  }

  useClickOutside(rowRef, outsideHandle, editing)

  if (!editing) {
    return (
      <div className="editable-text-row" ref={rowRef}>
        <UnstyledButton className="editable-text" onClick={startEditHandle}>
          <Text className="editable-text-text" fw={700}>
            {name}
          </Text>
          <span className="editable-text-pen" aria-hidden="true">
            ✐
          </span>
        </UnstyledButton>
      </div>
    )
  }

  return (
    <div className="editable-text-row" ref={rowRef}>
      <Group gap="xs" wrap="nowrap" align="center" w="100%">
        <TextInput
          className="editable-text-input"
          aria-label={label}
          value={draft}
          error={error}
          autoFocus
          onChange={draftHandle}
          onKeyDown={keyHandle}
        />
        <ActionIcon
          className="editable-text-apply"
          variant="default"
          aria-label="Apply"
          onClick={applyHandle}
        >
          ✓
        </ActionIcon>
        <ActionIcon
          className="editable-text-reset"
          variant="default"
          aria-label={`Reset ${label.toLowerCase()}`}
          onClick={resetHandle}
        >
          ✕
        </ActionIcon>
      </Group>
    </div>
  )
}
