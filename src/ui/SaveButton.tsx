import { Button } from '@mantine/core'
import { useState } from 'react'

interface IProps {
  label?: string
  onSave: () => void
  saved?: boolean
}

export function SaveButton({
  label = 'Save',
  onSave,
  saved: savedProp,
}: IProps) {
  const [clicked, setClicked] = useState(false)
  const editor = savedProp !== undefined
  const saved = editor ? savedProp : clicked

  function clickHandle() {
    onSave()
    if (!editor) setClicked(true)
  }

  if (editor && saved) {
    return (
      <Button type="button" disabled>
        Saved
      </Button>
    )
  }

  return (
    <Button type="button" onClick={clickHandle}>
      {label}
    </Button>
  )
}
