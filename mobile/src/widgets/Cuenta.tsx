import { Column, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

export type CuentaProps = { label: string; days: number | null; dateText: string };

const CuentaWidget = (props: CuentaProps) => {
  'widget';
  const sinFecha = props.days === null || props.days === undefined;
  return (
    <Column
      modifiers={[fillMaxSize(), background('#FBE4EA'), cornerRadius(24), paddingAll(14)]}
      verticalArrangement="spaceBetween"
    >
      <Text color="#8E2448" maxLines={2} overflow="ellipsis" style={{ fontSize: 13, fontWeight: 'bold' }}>
        {props.label}
      </Text>
      <Text color="#8E2448" style={{ fontSize: 40, fontWeight: 'bold' }}>
        {sinFecha ? '—' : `${props.days}`}
      </Text>
      <Text color="#8E2448" style={{ fontSize: 13, fontWeight: '600' }}>
        {sinFecha ? 'Elige una fecha en Ajustes' : props.days === 1 ? `día · ${props.dateText}` : `días · ${props.dateText}`}
      </Text>
    </Column>
  );
};

export default createWidget<CuentaProps>('Cuenta', CuentaWidget, { label: 'Cuenta regresiva', days: null, dateText: '' });
