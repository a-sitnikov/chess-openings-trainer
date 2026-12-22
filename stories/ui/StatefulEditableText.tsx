import { useState } from 'react'
import { EditableText } from 'src/ui/EditableText'

interface IProps {
  name: string
  label: string
  requiredError: string
}

export function StatefulEditableText({ name, label, requiredError }: IProps) {
  const [current, setCurrent] = useState(name)

  return (
    <EditableText
      name={current}
      label={label}
      requiredError={requiredError}
      onSave={setCurrent}
    />
  )
}
