import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { addUserInteractionListener } from 'expo-widgets';
import { useEffect } from 'react';
import { AppState, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { revisarAcceso, useAcceso } from '../lib/acceso';
import { activarSincronizacionEnSegundoPlano } from '../lib/background';
import { sincronizar } from '../lib/sync';
import { color } from '../lib/theme';
import { terminarFoco } from '../notifications/Foco';

export default function RootLayout() {
  const acceso = useAcceso();

  useEffect(() => {
    revisarAcceso();
  }, []);

  useEffect(() => {
    if (acceso !== 'listo') {
      return;
    }
    sincronizar().catch(() => {});
    activarSincronizacionEnSegundoPlano().catch(() => {});

    const alVolver = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        sincronizar().catch(() => {});
      }
    });
    // Si la app está viva cuando tocas un widget o la notificación, sincroniza al instante.
    const alTocar = addUserInteractionListener((evento) => {
      if (evento.source === 'Foco') {
        terminarFoco().catch(() => {});
        return;
      }
      sincronizar().catch(() => {});
    });
    return () => {
      alVolver.remove();
      alTocar.remove();
    };
  }, [acceso]);

  if (acceso === 'cargando') {
    return <View style={{ flex: 1, backgroundColor: color.fondo }} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.fondo } }}>
        <Stack.Protected guard={acceso === 'listo'}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="capturar" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={acceso === 'vincular'}>
          <Stack.Screen name="vincular" />
        </Stack.Protected>
      </Stack>
    </SafeAreaProvider>
  );
}
