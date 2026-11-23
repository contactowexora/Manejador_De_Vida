import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { Aviso, Boton, Campo, Contador, FilaCheck, Pantalla, Tarjeta, Titulo, Vacio } from '../../components/ui';
import { capturar, marcarTarea, registrarHabito } from '../../lib/data';
import { sincronizar } from '../../lib/sync';
import type { DatosWidgets } from '../../lib/types';
import { fechaLarga, mensajeError } from '../../lib/util';

export default function Hoy() {
  const [datos, setDatos] = useState<DatosWidgets | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [texto, setTexto] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const nuevos = await sincronizar();
      if (nuevos) {
        setDatos(nuevos);
      }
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

  async function guardarCaptura() {
    const limpio = texto.trim();
    if (!limpio) {
      return;
    }
    try {
      await capturar(limpio, 'mobile');
      setTexto('');
      cargar();
    } catch (e) {
      setError(mensajeError(e));
    }
  }

  async function alternarTarea(id: string, hecha: boolean) {
    setDatos((d) =>
      d
        ? { ...d, summary: { ...d.summary, mits: d.summary.mits.map((m) => (m.id === id ? { ...m, done: hecha } : m)) } }
        : d
    );
    try {
      await marcarTarea(id, hecha);
      cargar();
    } catch (e) {
      setError(mensajeError(e));
    }
  }

  async function alternarHabito(id: string, hecho: boolean) {
    if (!datos) {
      return;
    }
    setDatos({
      ...datos,
      summary: {
        ...datos.summary,
        habits: datos.summary.habits.map((h) => (h.id === id ? { ...h, done_today: hecho } : h)),
      },
    });
    try {
      await registrarHabito(id, datos.summary.day, hecho);
      cargar();
    } catch (e) {
      setError(mensajeError(e));
    }
  }

  const resumen = datos?.summary;
  const hechas = resumen?.mits.filter((m) => m.done).length ?? 0;

  return (
    <Pantalla
      titulo="Hoy"
      sobretitulo={resumen ? fechaLarga(resumen.day) : undefined}
      refrescando={cargando}
      onRefrescar={cargar}
    >
      {error ? <Aviso>{error}</Aviso> : null}

      <Tarjeta>
        <Campo
          value={texto}
          onChangeText={setTexto}
          placeholder="Anota lo que tengas en la cabeza…"
          accessibilityLabel="Captura rápida"
          returnKeyType="send"
          onSubmitEditing={guardarCaptura}
        />
        <Boton onPress={guardarCaptura} deshabilitado={!texto.trim()}>
          Guardar en Inbox
        </Boton>
      </Tarjeta>

      <Tarjeta>
        <Titulo detalle={resumen ? `${hechas} de ${resumen.mits.length}` : undefined}>Las 3 de hoy</Titulo>
        {resumen && resumen.mits.length === 0 ? (
          <Vacio>Sin prioridades para hoy. En Claude escribe /hoy y el planificador las elige contigo.</Vacio>
        ) : null}
        {resumen?.mits.map((m) => (
          <FilaCheck
            key={m.id}
            titulo={m.title}
            detalle={[m.area, m.estimate_min ? `${m.estimate_min} min` : null].filter(Boolean).join(' · ') || undefined}
            hecho={m.done}
            onPress={() => alternarTarea(m.id, !m.done)}
          />
        ))}
      </Tarjeta>

      {resumen ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Contador valor={resumen.inbox_count} etiqueta="En el Inbox" />
          <Contador valor={resumen.next_count} etiqueta="Siguientes" />
          <Contador valor={resumen.waiting_count} etiqueta="Esperando" />
          <Contador valor={resumen.work_open} etiqueta="Trabajo abierto" />
          <Contador valor={resumen.cards_due} etiqueta="Por repasar" />
          <Contador
            valor={datos ? datos.week_mits_done : 0}
            etiqueta={`De ${datos?.week_mits_total ?? 0} en la semana`}
          />
        </View>
      ) : null}

      <Tarjeta>
        <Titulo>Hábitos</Titulo>
        {resumen && resumen.habits.length === 0 ? (
          <Vacio>Aún no tienes hábitos. Pídele al coach de hábitos que te ayude a elegir uno.</Vacio>
        ) : null}
        {resumen?.habits.map((h) => (
          <FilaCheck
            key={h.id}
            titulo={h.name}
            hecho={h.done_today}
            onPress={() => alternarHabito(h.id, !h.done_today)}
          />
        ))}
      </Tarjeta>
    </Pantalla>
  );
}
