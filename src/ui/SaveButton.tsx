import { Button } from '@mantine/core'
import { useState } from 'react'

export function SaveButton({
  label = 'Save',
  onSave,
  saved: savedProp,
}: {
  label?: string
  onSave: () => void
  saved?: boolean
}) {
  const [clicked, setClicked] = useState(false)
  const editor = savedProp !== undefined
  const saved = editor ? savedProp : clicked

  if (editor && saved) {
    return (
      <Button type="button" disabled>
        Saved
      </Button>
    )
  }

  return (
    <Button
      type="button"
      onClick={() => {
        onSave()
        if (!editor) setClicked(true)
      }}
    >
      {label}
    </Button>
  )
}
