import { Button, Column, Row, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

export type TareaWidget = { id: string; title: string; done: boolean };

export type LasTresProps = {
  tasks: TareaWidget[];
  // Cambios hechos desde el widget que la app todavía no sube a Supabase (id → hecha).
  changes: Record<string, boolean>;
  empty: string;
};

// Todo lo que usa el widget va dentro de la función: corre aislado en Android.
const LasTresWidget = (props: LasTresProps) => {
  'widget';
  const tasks = props.tasks ?? [];
  const changes = props.changes ?? {};
  const done = tasks.filter((t) => t.done).length;
  return (
    <Column
      modifiers={[fillMaxSize(), background('#F7F6F4'), cornerRadius(24), paddingAll(14)]}
      verticalArrangement={{ spacedBy: 6 }}
    >
      <Row modifiers={[fillMaxWidth()]} horizontalArrangement="spaceBetween">
        <Text color="#141414" style={{ fontSize: 15, fontWeight: 'bold' }}>
          Las 3 de hoy
        </Text>
        <Text color="#55534F" style={{ fontSize: 13, fontWeight: 'bold' }}>
          {tasks.length ? `${done} de ${tasks.length}` : ''}
        </Text>
      </Row>
      {tasks.length === 0 ? (
        <Text color="#55534F" style={{ fontSize: 13 }}>
          {props.empty}
        </Text>
      ) : null}
      {tasks.map((t) => (
        <Row key={t.id} modifiers={[fillMaxWidth()]}>
          <Button
            modifiers={[fillMaxWidth()]}
            colors={{
              containerColor: t.done ? '#141414' : '#FFFFFF',
              contentColor: t.done ? '#FFFFFF' : '#141414',
            }}
            onClick={() => ({
              tasks: tasks.map((x) => (x.id === t.id ? { id: x.id, title: x.title, done: !x.done } : x)),
              changes: { ...changes, [t.id]: !t.done },
            })}
          >
            {`${t.done ? '✓' : '○'}  ${t.title}`}
          </Button>
        </Row>
      ))}
    </Column>
  );
};

export default createWidget<LasTresProps>('LasTres', LasTresWidget, {
  tasks: [],
  changes: {},
  empty: 'Abre la app para cargar tu día.',
});
