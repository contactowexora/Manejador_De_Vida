import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton, Campo, Tarjeta } from '../components/ui';
import { supabase } from '../lib/supabase';
import { color } from '../lib/theme';

export default function Login() {
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function entrar(crear: boolean) {
    if (!correo.trim() || clave.length < 8) {
      setMensaje('Escribe tu correo y una contraseña de al menos 8 caracteres.');
      return;
    }
    setOcupado(true);
    setMensaje('');
    const credenciales = { email: correo.trim(), password: clave };
    const { data, error } = crear
      ? await supabase.auth.signUp(credenciales)
      : await supabase.auth.signInWithPassword(credenciales);
    setOcupado(false);
    if (error) {
      setMensaje(error.message);
    } else if (crear && !data.session) {
      setMensaje('Cuenta creada. Revisa tu correo para confirmarla y luego entra.');
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.fondo }}>
      <KeyboardAvoidingView behavior="height" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          <Text style={styles.marca}>Manejador de Vida</Text>
          <Text style={styles.sub}>Tu segundo cerebro. La primera cuenta que se crea queda como dueña del sistema.</Text>
          <Tarjeta>
            <Campo
              placeholder="Correo"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              value={correo}
              onChangeText={setCorreo}
              accessibilityLabel="Correo"
            />
            <Campo
              placeholder="Contraseña"
              secureTextEntry
              autoComplete="password"
              value={clave}
              onChangeText={setClave}
              accessibilityLabel="Contraseña"
            />
            <Boton onPress={() => entrar(false)} deshabilitado={ocupado}>
              Entrar
            </Boton>
            <Boton tipo="secundario" onPress={() => entrar(true)} deshabilitado={ocupado}>
              Crear cuenta
            </Boton>
            {mensaje ? <Text accessibilityLiveRegion="polite" style={styles.mensaje}>{mensaje}</Text> : null}
          </Tarjeta>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contenido: { flexGrow: 1, justifyContent: 'center', padding: 20, gap: 14 },
  marca: { fontSize: 30, fontWeight: '700', color: color.tinta, letterSpacing: -0.5 },
  sub: { fontSize: 15, lineHeight: 21, color: color.tinta2 },
  mensaje: { fontSize: 14, color: color.tinta2 },
});
