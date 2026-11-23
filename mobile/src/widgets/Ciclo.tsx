import { Button, CircularProgressIndicator, Column, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, paddingAll, size } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

export type HabitoWidget = { id: string; name: string; done: boolean };

export type CicloProps = {
  percent: number;
  label: string;
  habit: HabitoWidget | null;
  // Cambio del hábito hecho desde el widget, pendiente de subir.
  changes: { habit?: boolean };
};

const CicloWidget = (props: CicloProps) => {
  'widget';
  const habit = props.habit;
  const changes = props.changes ?? {};
  return (
    <Column
      modifiers={[fillMaxSize(), background('#F7F6F4'), cornerRadius(24), paddingAll(12)]}
      horizontalAlignment="center"
      verticalArrangement={{ spacedBy: 4 }}
    >
      <Text color="#55534F" style={{ fontSize: 12, fontWeight: 'bold' }}>
        {props.label}
      </Text>
      <CircularProgressIndicator
        progress={Math.max(0, Math.min(1, (props.percent ?? 0) / 100))}
        color="#141414"
        trackColor="#DEDCD8"
        modifiers={[size(56, 56)]}
      />
      <Text color="#141414" style={{ fontSize: 18, fontWeight: 'bold' }}>
        {`${props.percent ?? 0} %`}
      </Text>
      {habit ? (
        <Button
          modifiers={[fillMaxWidth()]}
          colors={{
            containerColor: habit.done ? '#141414' : '#FFFFFF',
            contentColor: habit.done ? '#FFFFFF' : '#141414',
          }}
          onClick={() => ({
            habit: { id: habit.id, name: habit.name, done: !habit.done },
            changes: { ...changes, habit: !habit.done },
          })}
        >
          {`${habit.done ? '✓' : '+'} ${habit.name}`}
        </Button>
      ) : (
        <Text color="#55534F" style={{ fontSize: 12 }}>
          Sin hábitos activos
        </Text>
      )}
    </Column>
  );
};

export default createWidget<CicloProps>('Ciclo', CicloWidget, {
  percent: 0,
  label: 'Esta semana',
  habit: null,
  changes: {},
});
