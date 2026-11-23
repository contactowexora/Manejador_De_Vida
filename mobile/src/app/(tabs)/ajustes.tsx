import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { PermissionsAndroid, Platform, StyleSheet, Text, View } from 'react-native';

import { Aviso, Boton, Campo, Chip, FilaCheck, Pantalla, Tarjeta, Titulo, Vacio } from '../../components/ui';
import { cargarDatos } from '../../lib/data';
import { supabase } from '../../lib/supabase';
import {
  diasHasta,
  guardarCapturaActiva,
  guardarFechaCuenta,
  leerCapturaActiva,
  leerFechaCuenta,
  pintarWidgets,
  sincronizar,
} from '../../lib/sync';
import { color } from '../../lib/theme';
import type { DatosWidgets, FechaImportante } from '../../lib/types';
import { mensajeError } from '../../lib/util';
import { mostrarCaptura, ocultarCaptura } from '../../notifications/Captura';
import { iniciarFoco, terminarFoco } from '../../notifications/Foco';

const MINUTOS = [25, 50, 90];

async function pedirPermisoNotificaciones(): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) {
    return true;
  }
  const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  return r === PermissionsAndroid.RESULTS.GRANTED;
}

const igual = (a: FechaImportante | null, b: FechaImportante) =>
  !!a && a.label === b.label && a.date === b.date && a.person === b.person;

export default function Ajustes() {
  const [datos, setDatos] = useState<DatosWidgets | null>(null);
  const [cuenta, setCuenta] = useState<FechaImportante | null>(null);
  const [captura, setCaptura] = useState(false);
  const [correo, setCorreo] = useState('');
  const [foco, setFoco] = useState('Trabajo profundo');
  const [minutos, setMinutos] = useState(50);
  const [estado, setEstado] = useState('');
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setCuenta(await leerFechaCuenta());
        setCaptura(await leerCapturaActiva());
        const { data } = await supabase.auth.getUser();
        setCorreo(data.user?.email ?? '');
        try {
          setDatos(await cargarDatos());
        } catch (e) {
          setError(mensajeError(e));
        }
      })();
    }, [])
  );

  async function elegirCuenta(fecha: FechaImportante | null) {
    setCuenta(fecha);
    await guardarFechaCuenta(fecha);
    if (datos) {
      await pintarWidgets(datos);
    }
    setEstado(fecha ? `El widget cuenta los días hasta «${fecha.label}».` : 'Widget de cuenta regresiva vacío.');
  }

  async function alternarCaptura() {
    setError('');
    if (captura) {
      await guardarCapturaActiva(false);
      await ocultarCaptura().catch(() => {});
      setCaptura(false);
      setEstado('Notificación de captura apagada.');
      return;
    }
    if (!(await pedirPermisoNotificaciones())) {
      setError('Android no dio permiso para notificaciones. Actívalo en Ajustes del teléfono › Apps › Manejador de Vida.');
      return;
    }
    await guardarCapturaActiva(true);
    await mostrarCaptura(datos?.summary.inbox_count ?? 0);
    setCaptura(true);
    setEstado('Listo: la notificación «Capturar algo» queda fija. Tócala para abrir la captura.');
  }

  async function empezarFoco() {
    setError('');
    if (!(await pedirPermisoNotificaciones())) {
      setError('Sin permiso de notificaciones no se puede mostrar el bloque de foco.');
      return;
    }
    await iniciarFoco(foco.trim() || 'Bloque de foco', minutos);
    setEstado(`Bloque de ${minutos} min en marcha. Lo verás en la barra de notificaciones.`);
  }

  async function sincronizarAhora() {
    setError('');
    try {
      const nuevos = await sincronizar();
      if (nuevos) {
        setDatos(nuevos);
      }
      setEstado('Widgets al día.');
    } catch (e) {
      setError(mensajeError(e));
    }
  }

  const hoy = datos?.summary.day;
  const fechas = datos?.dates ?? [];

  return (
    <Pantalla titulo="Ajustes" sobretitulo="Widgets y notificaciones">
      {error ? <Aviso>{error}</Aviso> : null}
      {estado ? (
        <Text accessibilityLiveRegion="polite" style={styles.estado}>
          {estado}
        </Text>
      ) : null}

      <Tarjeta>
        <Titulo>Cómo agregar los widgets</Titulo>
        <Text style={styles.ayuda}>
          Mantén presionado un espacio vacío de la pantalla de inicio › Widgets › Manejador de Vida. Hay cuatro: Las 3 de
          hoy, Semana y hábito, Trabajo en curso y Cuenta regresiva. Lo que marques en ellos se sube solo cuando abres la
          app o cada 30 minutos en segundo plano.
        </Text>
        <Boton tipo="secundario" onPress={sincronizarAhora}>
          Sincronizar ahora
        </Boton>
      </Tarjeta>

      <Tarjeta>
        <Titulo>Cuenta regresiva</Titulo>
        <Text style={styles.ayuda}>Elige qué fecha muestra el widget rosado.</Text>
        {fechas.length === 0 ? (
          <Vacio>No hay fechas guardadas. Agrégalas en Relaciones o como fecha límite de un proyecto.</Vacio>
        ) : null}
        {fechas.map((f) => {
          const falta = hoy ? diasHasta(f, hoy) : null;
          return (
            <FilaCheck
              key={`${f.label}-${f.date}-${f.person ?? ''}`}
              titulo={f.person ? `${f.label} · ${f.person}` : f.label}
              detalle={falta ? `${falta.dateText} · faltan ${falta.days} días` : f.date}
              hecho={igual(cuenta, f)}
              onPress={() => elegirCuenta(f)}
            />
          );
        })}
        {cuenta ? (
          <Boton tipo="secundario" onPress={() => elegirCuenta(null)}>
            Quitar fecha
          </Boton>
        ) : null}
      </Tarjeta>

      <Tarjeta>
        <Titulo detalle={captura ? 'Activa' : 'Apagada'}>Captura desde la barra</Titulo>
        <Text style={styles.ayuda}>
          Los widgets de Android no pueden abrir la app. Esta notificación fija sí: la tocas y escribes o dictas al
          instante.
        </Text>
        <Boton tipo={captura ? 'secundario' : 'principal'} onPress={alternarCaptura}>
          {captura ? 'Apagar notificación' : 'Activar notificación'}
        </Boton>
      </Tarjeta>

      <Tarjeta>
        <Titulo>Bloque de foco</Titulo>
        <Campo value={foco} onChangeText={setFoco} accessibilityLabel="Nombre del bloque" placeholder="En qué te vas a enfocar" />
        <View style={styles.chips}>
          {MINUTOS.map((m) => (
            <Chip key={m} activo={minutos === m} onPress={() => setMinutos(m)}>
              {`${m} min`}
            </Chip>
          ))}
        </View>
        <Boton onPress={empezarFoco}>Empezar bloque</Boton>
        <Boton tipo="secundario" onPress={() => terminarFoco().then(() => setEstado('Bloque terminado.'))}>
          Terminar bloque
        </Boton>
      </Tarjeta>

      <Tarjeta>
        <Titulo>Cuenta</Titulo>
        {correo ? <Text style={styles.ayuda}>{correo}</Text> : null}
        <Boton tipo="secundario" onPress={() => supabase.auth.signOut()}>
          Cerrar sesión
        </Boton>
      </Tarjeta>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  ayuda: { fontSize: 13, lineHeight: 19, color: color.tinta2 },
  estado: {
    fontSize: 14,
    color: color.verde,
    backgroundColor: color.verdeSuave,
    borderRadius: 12,
    padding: 12,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
