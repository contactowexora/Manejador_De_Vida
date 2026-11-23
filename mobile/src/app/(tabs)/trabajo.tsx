import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Aviso, Boton, Campo, Chip, Pantalla, Pildora, Tarjeta, Titulo, Vacio } from '../../components/ui';
import { crearSolicitud, ESTADOS, listarSolicitudes, TIPOS_SOLICITUD } from '../../lib/data';
import { sincronizar } from '../../lib/sync';
import { color } from '../../lib/theme';
import type { Solicitud } from '../../lib/types';
import { haceCuanto, mensajeError } from '../../lib/util';

const COLOR_ESTADO: Record<string, { fondo: string; tinta: string }> = {
  received: { fondo: color.azulSuave, tinta: color.azul },
  in_progress: { fondo: color.ambarSuave, tinta: color.ambar },
  in_review: { fondo: color.ambarSuave, tinta: color.ambar },
  delivered: { fondo: color.verdeSuave, tinta: color.verde },
  waiting: { fondo: color.hundido, tinta: color.tinta2 },
};

const ETIQUETA_TIPO: Record<string, string> = Object.fromEntries(TIPOS_SOLICITUD.map((t) => [t.kind, t.label]));

export default function Trabajo() {
  const [items, setItems] = useState<Solicitud[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [tipo, setTipo] = useState<string>('sql');
  const [descripcion, setDescripcion] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setItems(await listarSolicitudes());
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

  async function enviar() {
    const limpio = descripcion.trim();
    if (!limpio) {
      return;
    }
    try {
      await crearSolicitud(tipo, limpio);
      setDescripcion('');
      setAviso('Pedido guardado. El líder de Trabajo lo toma la próxima vez que abras Claude Code en el repo.');
      await cargar();
      sincronizar().catch(() => {});
    } catch (e) {
      setError(mensajeError(e));
    }
  }

  const abiertas = items.filter((s) => s.status !== 'delivered');

  return (
    <Pantalla titulo="Trabajo" sobretitulo="Equipo de Trabajo" refrescando={cargando} onRefrescar={cargar}>
      {error ? <Aviso>{error}</Aviso> : null}

      <Tarjeta>
        <Titulo>Nuevo pedido</Titulo>
        <View style={styles.chips}>
          {TIPOS_SOLICITUD.map((t) => (
            <Chip key={t.kind} activo={tipo === t.kind} onPress={() => setTipo(t.kind)}>
              {t.label}
            </Chip>
          ))}
        </View>
        <Campo
          multiline
          value={descripcion}
          onChangeText={(v) => {
            setDescripcion(v);
            setAviso('');
          }}
          placeholder="Qué necesitas. Sin datos reales de la empresa: solo nombres de columnas y la idea."
          accessibilityLabel="Descripción del pedido"
          style={{ minHeight: 96, textAlignVertical: 'top' }}
        />
        <Boton onPress={enviar} deshabilitado={!descripcion.trim()}>
          Enviar al equipo
        </Boton>
        {aviso ? (
          <Text accessibilityLiveRegion="polite" style={styles.ayuda}>
            {aviso}
          </Text>
        ) : null}
      </Tarjeta>

      <Tarjeta>
        <Titulo detalle={`${abiertas.length} abiertos`}>Pedidos</Titulo>
        {items.length === 0 && !cargando ? <Vacio>Todavía no hay pedidos.</Vacio> : null}
        {items.map((s) => {
          const c = COLOR_ESTADO[s.status] ?? COLOR_ESTADO.waiting;
          return (
            <View key={s.id} style={styles.fila}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.titulo}>{s.title}</Text>
                <Text style={styles.meta}>
                  {ETIQUETA_TIPO[s.kind] ?? s.kind} · {haceCuanto(s.created_at)}
                </Text>
              </View>
              <Pildora fondo={c.fondo} tinta={c.tinta}>
                {ESTADOS[s.status] ?? s.status}
              </Pildora>
            </View>
          );
        })}
      </Tarjeta>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ayuda: { fontSize: 13, lineHeight: 19, color: color.tinta2 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: color.linea,
    paddingVertical: 10,
  },
  titulo: { fontSize: 15, fontWeight: '600', color: color.tinta },
  meta: { fontSize: 12, color: color.tinta2 },
});
