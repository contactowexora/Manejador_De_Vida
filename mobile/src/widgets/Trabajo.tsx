import { Column, Row, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

export type SolicitudWidget = { id: string; title: string; status: string };

export type TrabajoProps = { items: SolicitudWidget[]; open: number };

const TrabajoWidget = (props: TrabajoProps) => {
  'widget';
  const estados: Record<string, string> = {
    received: 'Recibida',
    in_progress: 'En curso',
    in_review: 'En revisión',
    waiting: 'Esperando',
  };
  const items = props.items ?? [];
  return (
    <Column
      modifiers={[fillMaxSize(), background('#F7F6F4'), cornerRadius(24), paddingAll(14)]}
      verticalArrangement={{ spacedBy: 8 }}
    >
      <Row modifiers={[fillMaxWidth()]} horizontalArrangement="spaceBetween">
        <Text color="#141414" style={{ fontSize: 15, fontWeight: 'bold' }}>
          Trabajo en curso
        </Text>
        <Text color="#3341A8" style={{ fontSize: 13, fontWeight: 'bold' }}>
          {`${props.open ?? 0} abiertas`}
        </Text>
      </Row>
      {items.length === 0 ? (
        <Text color="#55534F" style={{ fontSize: 13 }}>
          Nada pendiente. Pide algo con /sql, /formula o /correo.
        </Text>
      ) : null}
      {items.map((item) => (
        <Row key={item.id} modifiers={[fillMaxWidth()]} horizontalArrangement="spaceBetween">
          <Text color="#141414" maxLines={1} overflow="ellipsis" style={{ fontSize: 13, fontWeight: '600' }}>
            {item.title}
          </Text>
          <Text color="#55534F" style={{ fontSize: 12, fontWeight: 'bold' }}>
            {estados[item.status] ?? item.status}
          </Text>
        </Row>
      ))}
    </Column>
  );
};

export default createWidget<TrabajoProps>('Trabajo', TrabajoWidget, { items: [], open: 0 });
