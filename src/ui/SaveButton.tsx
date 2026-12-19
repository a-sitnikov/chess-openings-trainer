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
      <button type="button" disabled>
        Saved
      </button>
    )
  }

  return (
    <button
      className={saved ? 'primary active' : 'primary'}
      type="button"
      style={{ cursor: 'pointer' }}
      onClick={() => {
        onSave()
        if (!editor) setClicked(true)
      }}
    >
      {label}
    </button>
  )
}
