import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton, Campo } from '../components/ui';
import { capturar } from '../lib/data';
import { sincronizar } from '../lib/sync';
import { color } from '../lib/theme';

// Se abre desde la notificación fija «Capturar algo» (manejadordevida://capturar).
export default function Capturar() {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');

  async function guardar() {
    const limpio = texto.trim();
    if (!limpio) {
      return;
    }
    try {
      await capturar(limpio, 'mobile');
      sincronizar().catch(() => {});
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.fondo }}>
      <View style={styles.contenido}>
        <Text style={styles.titulo}>¿Qué tienes en la cabeza?</Text>
        <Text style={styles.sub}>Escríbelo o díctalo con el micrófono del teclado. El capturador lo ordena después.</Text>
        <Campo
          autoFocus
          multiline
          value={texto}
          onChangeText={setTexto}
          placeholder="Una tarea, una idea, un pedido del trabajo…"
          accessibilityLabel="Nueva captura"
          style={{ minHeight: 120, textAlignVertical: 'top' }}
        />
        <Boton onPress={guardar}>Guardar en Inbox</Boton>
        {error ? <Text style={styles.sub}>{error}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 20, gap: 12 },
  titulo: { fontSize: 24, fontWeight: '700', color: color.tinta },
  sub: { fontSize: 14, lineHeight: 20, color: color.tinta2 },
});
