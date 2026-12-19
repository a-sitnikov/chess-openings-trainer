import { useState } from 'react'

export function SaveButton({
  label = 'Save',
  onSave,
}: {
  label?: string
  onSave: () => void
}) {
  const [saved, setSaved] = useState(false)

  return (
    <span className="save-wrap">
      <button
        className={saved ? 'primary active' : 'primary'}
        type="button"
        style={{ cursor: 'pointer' }}
        title={saved ? 'saved' : undefined}
        onClick={() => {
          onSave()
          setSaved(true)
        }}
      >
        {label}
      </button>
      {saved ? (
        <span className="save-tooltip" role="tooltip">
          saved
        </span>
      ) : null}
    </span>
  )
}
