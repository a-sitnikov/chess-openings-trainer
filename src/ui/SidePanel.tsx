import type { ReactNode } from 'react'
import { Group, Paper, Stack } from '@mantine/core'

interface IProps {
  children: ReactNode
  actions?: ReactNode
  actionsGap?: string
  actionsJustify?: string
}

export function SidePanel({
  children,
  actions,
  actionsGap,
  actionsJustify,
}: IProps) {
  return (
    <Paper className="side-panel" p="md" withBorder>
      <Stack className="side-panel-body" gap="sm">
        {children}
        {actions ? (
          <Group className="panel-actions" gap={actionsGap} justify={actionsJustify}>
            {actions}
          </Group>
        ) : null}
      </Stack>
    </Paper>
  )
}
