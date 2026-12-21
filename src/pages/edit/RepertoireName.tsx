import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { ActionIcon, Group, Text, TextInput, UnstyledButton } from '@mantine/core'

interface IProps {
  name: string
  onSave: (name: string) => void
}

export function RepertoireName({ name, onSave }: IProps) {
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
      setError('Name is required')
      return
    }
    if (next !== name) onSave(next)
    setEditing(false)
  }

  function keyHandle(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') applyHandle()
  }

  useEffect(() => {
    if (!editing) return

    function outsideHandle(event: PointerEvent) {
      if (!(event.target instanceof Node) || rowRef.current?.contains(event.target)) return
      if (draft.trim() !== name.trim()) return
      setDraft(name)
      setError(null)
      setEditing(false)
    }

    document.addEventListener('pointerdown', outsideHandle)
    return () => document.removeEventListener('pointerdown', outsideHandle)
  }, [draft, editing, name])

  if (!editing) {
    return (
      <div className="repertoire-name-row" ref={rowRef}>
        <UnstyledButton className="repertoire-name" onClick={startEditHandle}>
          <Text className="repertoire-name-text" fw={700}>
            {name}
          </Text>
        </UnstyledButton>
      </div>
    )
  }

  return (
    <div className="repertoire-name-row" ref={rowRef}>
      <Group gap="xs" wrap="nowrap" align="center" w="100%">
        <TextInput
          className="repertoire-name-input"
          aria-label="Name"
          value={draft}
          error={error}
          autoFocus
          onChange={draftHandle}
          onKeyDown={keyHandle}
        />
        <ActionIcon
          className="repertoire-name-apply"
          variant="default"
          aria-label="Apply"
          onClick={applyHandle}
        >
          ✓
        </ActionIcon>
        <ActionIcon
          className="repertoire-name-reset"
          variant="default"
          aria-label="Reset name"
          onClick={resetHandle}
        >
          ✕
        </ActionIcon>
      </Group>
    </div>
  )
}
