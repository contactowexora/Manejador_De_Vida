import type { Session } from '@supabase/supabase-js';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { addUserInteractionListener } from 'expo-widgets';
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { activarSincronizacionEnSegundoPlano } from '../lib/background';
import { supabase } from '../lib/supabase';
import { sincronizar } from '../lib/sync';
import { color } from '../lib/theme';
import { terminarFoco } from '../notifications/Foco';

export default function RootLayout() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => setSession(nueva));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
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
  }, [session]);

  if (session === undefined) {
    return <View style={{ flex: 1, backgroundColor: color.fondo }} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.fondo } }}>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="capturar" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </SafeAreaProvider>
  );
}
