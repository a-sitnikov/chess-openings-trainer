import { Text } from '@mantine/core'

interface IProps {
  name: string
}

export function TrainTitle({ name }: IProps) {
  return <Text fw={700}>{name}</Text>
}
