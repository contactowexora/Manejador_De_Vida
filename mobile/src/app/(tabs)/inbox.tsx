import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Aviso, Boton, Campo, Pantalla, Tarjeta, Titulo, Vacio } from '../../components/ui';
import { archivarCaptura, capturar, listarInbox } from '../../lib/data';
import { sincronizar } from '../../lib/sync';
import { color } from '../../lib/theme';
import type { Captura } from '../../lib/types';
import { haceCuanto, mensajeError } from '../../lib/util';

const FUENTES: Record<string, string> = {
  mobile: 'Móvil',
  voice: 'Voz',
  widget: 'Widget',
  claude: 'Claude',
  web: 'Web',
  email: 'Correo',
  granola: 'Granola',
};

export default function Inbox() {
  const [items, setItems] = useState<Captura[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [texto, setTexto] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setItems(await listarInbox());
      setError('');
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  async function guardar() {
    const limpio = texto.trim();
    if (!limpio) {
      return;
    }
    try {
      await capturar(limpio, 'mobile');
      setTexto('');
      await cargar();
      sincronizar().catch(() => {});
    } catch (e) {
      setError(mensajeError(e));
    }
  }

  async function archivar(id: string) {
    setItems((actuales) => actuales.filter((c) => c.id !== id));
    try {
      await archivarCaptura(id);
      sincronizar().catch(() => {});
    } catch (e) {
      setError(mensajeError(e));
      cargar();
    }
  }

  return (
    <Pantalla titulo="Inbox" sobretitulo="Todo lo que capturaste" refrescando={cargando} onRefrescar={cargar}>
      {error ? <Aviso>{error}</Aviso> : null}

      <Tarjeta>
        <Campo
          value={texto}
          onChangeText={setTexto}
          placeholder="Nueva captura…"
          accessibilityLabel="Nueva captura"
          multiline
        />
        <Boton onPress={guardar} deshabilitado={!texto.trim()}>
          Guardar
        </Boton>
      </Tarjeta>

      <Tarjeta>
        <Titulo detalle={`${items.length} sin procesar`}>Por ordenar</Titulo>
        <Text style={styles.ayuda}>
          En Claude escribe «procesa mi inbox» y el capturador convierte cada nota en tarea, idea o pedido de trabajo.
        </Text>
        {items.length === 0 && !cargando ? <Vacio>Inbox en cero. Bien hecho.</Vacio> : null}
        {items.map((c) => (
          <View key={c.id} style={styles.fila}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.texto}>{c.text}</Text>
              <Text style={styles.meta}>
                {FUENTES[c.source] ?? c.source} · {haceCuanto(c.created_at)}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Archivar: ${c.text}`}
              onPress={() => archivar(c.id)}
              style={({ pressed }) => [styles.archivar, pressed && { opacity: 0.6 }]}
            >
              <Text style={styles.archivarTexto}>Archivar</Text>
            </Pressable>
          </View>
        ))}
      </Tarjeta>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  ayuda: { fontSize: 13, lineHeight: 19, color: color.tinta2 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: color.linea,
    paddingVertical: 10,
  },
  texto: { fontSize: 15, color: color.tinta },
  meta: { fontSize: 12, color: color.tinta2 },
  archivar: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 10,
    justifyContent: 'center',
    backgroundColor: color.blanco,
    borderWidth: 1,
    borderColor: color.linea,
  },
  archivarTexto: { fontSize: 13, fontWeight: '600', color: color.tinta },
});
