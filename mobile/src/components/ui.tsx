import type { ReactNode } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { color, radio } from '../lib/theme';

export function Pantalla({
  titulo,
  sobretitulo,
  children,
  refrescando,
  onRefrescar,
}: {
  titulo: string;
  sobretitulo?: string;
  children: ReactNode;
  refrescando?: boolean;
  onRefrescar?: () => void;
}) {
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: color.fondo }}>
      <ScrollView
        contentContainerStyle={styles.pantalla}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefrescar ? (
            <RefreshControl refreshing={!!refrescando} onRefresh={onRefrescar} colors={[color.tinta]} />
          ) : undefined
        }
      >
        <View style={{ gap: 2 }}>
          {sobretitulo ? <Text style={styles.sobretitulo}>{sobretitulo}</Text> : null}
          <Text accessibilityRole="header" style={styles.h1}>
            {titulo}
          </Text>
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Contador({ valor, etiqueta }: { valor: number; etiqueta: string }) {
  return (
    <View style={styles.contador} accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
      <Text style={styles.contadorValor}>{valor}</Text>
      <Text style={styles.detalle}>{etiqueta}</Text>
    </View>
  );
}

export function Aviso({ children }: { children: string }) {
  return (
    <Text accessibilityLiveRegion="polite" style={styles.aviso}>
      {children}
    </Text>
  );
}

export function Tarjeta({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.tarjeta, style]}>{children}</View>;
}

export function Titulo({ children, detalle }: { children: ReactNode; detalle?: string }) {
  return (
    <View style={styles.tituloFila}>
      <Text style={styles.titulo}>{children}</Text>
      {detalle ? <Text style={styles.detalle}>{detalle}</Text> : null}
    </View>
  );
}

export function Boton({
  children,
  onPress,
  tipo = 'principal',
  deshabilitado,
}: {
  children: string;
  onPress: () => void;
  tipo?: 'principal' | 'secundario';
  deshabilitado?: boolean;
}) {
  const principal = tipo === 'principal';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.boton,
        principal ? styles.botonPrincipal : styles.botonSecundario,
        (pressed || deshabilitado) && { opacity: 0.6 },
      ]}
    >
      <Text style={[styles.botonTexto, { color: principal ? color.blanco : color.tinta }]}>{children}</Text>
    </Pressable>
  );
}

export function Campo(props: TextInputProps) {
  return <TextInput placeholderTextColor={color.tinta3} {...props} style={[styles.campo, props.style]} />;
}

export function Chip({ children, activo, onPress }: { children: string; activo?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!activo }}
      onPress={onPress}
      style={[styles.chip, activo ? { backgroundColor: color.tinta } : { backgroundColor: color.blanco }]}
    >
      <Text style={[styles.chipTexto, { color: activo ? color.blanco : color.tinta }]}>{children}</Text>
    </Pressable>
  );
}

export function FilaCheck({
  titulo,
  detalle,
  hecho,
  onPress,
}: {
  titulo: string;
  detalle?: string;
  hecho: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: hecho }}
      onPress={onPress}
      style={styles.fila}
    >
      <View style={[styles.check, hecho ? { backgroundColor: color.tinta, borderColor: color.tinta } : null]}>
        {hecho ? <Text style={styles.checkMarca}>✓</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.filaTitulo, hecho && { color: color.tinta3, textDecorationLine: 'line-through' }]}>
          {titulo}
        </Text>
        {detalle ? <Text style={styles.detalle}>{detalle}</Text> : null}
      </View>
    </Pressable>
  );
}

export function Pildora({ children, fondo, tinta }: { children: string; fondo: string; tinta: string }) {
  return (
    <View style={[styles.pildora, { backgroundColor: fondo }]}>
      <Text style={[styles.pildoraTexto, { color: tinta }]}>{children}</Text>
    </View>
  );
}

export function Vacio({ children }: { children: string }) {
  return <Text style={[styles.detalle, { paddingVertical: 8 }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  pantalla: { padding: 16, paddingBottom: 32, gap: 14 },
  sobretitulo: { fontSize: 13, fontWeight: '600', color: color.tinta2, textTransform: 'capitalize' },
  h1: { fontSize: 28, fontWeight: '700', color: color.tinta, letterSpacing: -0.5 },
  contador: {
    flexGrow: 1,
    flexBasis: '30%',
    backgroundColor: color.blanco,
    borderRadius: radio.control,
    padding: 12,
    gap: 2,
  },
  contadorValor: { fontSize: 22, fontWeight: '700', color: color.tinta },
  aviso: {
    fontSize: 14,
    color: color.rojo,
    backgroundColor: color.blanco,
    borderRadius: radio.control,
    padding: 12,
  },
  tarjeta: {
    backgroundColor: color.tarjeta,
    borderRadius: radio.tarjeta,
    borderWidth: 1,
    borderColor: color.blanco,
    padding: 16,
    gap: 10,
  },
  tituloFila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  titulo: { fontSize: 17, fontWeight: '700', color: color.tinta },
  detalle: { fontSize: 13, color: color.tinta2 },
  boton: { minHeight: 48, borderRadius: radio.control, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  botonPrincipal: { backgroundColor: color.tinta },
  botonSecundario: { backgroundColor: color.blanco, borderWidth: 1, borderColor: color.linea },
  botonTexto: { fontSize: 15, fontWeight: '600' },
  campo: {
    minHeight: 48,
    borderRadius: radio.control,
    borderWidth: 1,
    borderColor: color.linea,
    backgroundColor: color.blanco,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: color.tinta,
  },
  chip: { minHeight: 40, paddingHorizontal: 12, borderRadius: 10, justifyContent: 'center', borderWidth: 1, borderColor: color.linea },
  chipTexto: { fontSize: 13, fontWeight: '600' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderTopWidth: 1, borderTopColor: color.linea, paddingVertical: 8 },
  check: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: '#8B8984', alignItems: 'center', justifyContent: 'center' },
  checkMarca: { color: color.blanco, fontSize: 14, fontWeight: '700' },
  filaTitulo: { fontSize: 15, fontWeight: '600', color: color.tinta },
  pildora: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  pildoraTexto: { fontSize: 12, fontWeight: '700' },
});
