import { Card, Heading, type Task, TaskList, Text } from '@fansite/design-system'

/** The card Te doen on the start of the admin: what waits, the most urgent first. */
export function TodoCard({ tasks }: { tasks: readonly Task[] }) {
  return (
    <Card aria-labelledby="te-doen-kop" surface="soft">
      <Heading id="te-doen-kop" level={2}>
        Te doen
      </Heading>
      {tasks.length === 0 ? <Text>Niets te doen. Alles is bij.</Text> : <TaskList tasks={tasks} />}
    </Card>
  )
}
