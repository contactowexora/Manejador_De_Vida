import { Button, Column, Row, Text } from '@expo/ui/jetpack-compose';
import { createCustomNotification } from 'expo-widgets';

export type FocoProps = { title: string; until: string; ended: boolean };

// Bloque de foco: notificación fija con un botón para terminar.
const FocoNotificacion = createCustomNotification('Foco', (props: FocoProps) => {
  'widget';
  return {
    collapsed: (
      <Row horizontalArrangement="spaceBetween">
        <Column>
          <Text style={{ fontSize: 15, fontWeight: 'bold' }}>{props.title}</Text>
          <Text style={{ fontSize: 13 }}>{props.ended ? 'Bloque terminado' : `Hasta las ${props.until}`}</Text>
        </Column>
        {props.ended ? null : <Button onClick={() => ({ ended: true })}>Terminar</Button>}
      </Row>
    ),
  };
});

export async function iniciarFoco(title: string, minutos: number) {
  const fin = new Date(Date.now() + minutos * 60 * 1000);
  const until = `${String(fin.getHours()).padStart(2, '0')}:${String(fin.getMinutes()).padStart(2, '0')}`;
  return FocoNotificacion.post(
    { title, until, ended: false },
    { id: 'foco', ongoing: true, timeoutAfter: minutos * 60 * 1000, title, text: `Hasta las ${until}` }
  );
}

export async function terminarFoco() {
  return FocoNotificacion.cancelAll();
}
