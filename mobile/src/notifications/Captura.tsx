import { Column, Text } from '@expo/ui/jetpack-compose';
import { createCustomNotification } from 'expo-widgets';

export type CapturaProps = { inbox: number };

// Notificación fija: al tocarla abre la app directo en «Capturar».
// En Android los widgets no pueden abrir la app; esta notificación cumple ese papel.
const CapturaNotificacion = createCustomNotification('Captura', (props: CapturaProps) => {
  'widget';
  return {
    collapsed: (
      <Column>
        <Text style={{ fontSize: 15, fontWeight: 'bold' }}>Capturar algo</Text>
        <Text style={{ fontSize: 13 }}>{`Toca para escribir o dictar · ${props.inbox} en el Inbox`}</Text>
      </Column>
    ),
  };
});

export async function mostrarCaptura(inbox: number) {
  return CapturaNotificacion.post(
    { inbox },
    {
      id: 'captura',
      ongoing: true,
      url: 'manejadordevida://capturar',
      title: 'Capturar algo',
      text: 'Toca para escribir o dictar',
    }
  );
}

export async function ocultarCaptura() {
  return CapturaNotificacion.cancelAll();
}
