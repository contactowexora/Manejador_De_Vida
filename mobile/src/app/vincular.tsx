import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Aviso, Boton, Tarjeta } from '../components/ui';
import { errorAcceso, nombreDispositivo, revisarAcceso } from '../lib/acceso';
import { pedirVinculo } from '../lib/data';
import { color } from '../lib/theme';
import { mensajeError } from '../lib/util';

// Solo aparece si este celular aún no está autorizado (por ejemplo, tras reinstalar la app).
export default function Vincular() {
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState(errorAcceso());

  useEffect(() => {
    let vivo = true;
    const pedir = () =>
      pedirVinculo(nombreDispositivo())
        .then((nuevo) => {
          if (vivo) {
            setCodigo(nuevo);
            setError('');
          }
        })
        .catch((e) => {
          if (vivo) {
            setError(mensajeError(e));
          }
        });
    pedir();
    // Revisa cada 4 s si ya lo aprobaste; el código se renueva solo antes de vencer.
    const revisar = setInterval(() => {
      revisarAcceso();
    }, 4000);
    const renovar = setInterval(pedir, 60000);
    return () => {
      vivo = false;
      clearInterval(revisar);
      clearInterval(renovar);
    };
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.fondo }}>
      <ScrollView contentContainerStyle={styles.contenido}>
        <Text accessibilityRole="header" style={styles.titulo}>
          Conecta este celular
        </Text>
        <Text style={styles.sub}>
          No hay correo ni contraseña. Este celular tiene su propia llave y solo falta aprobarla una vez.
        </Text>
        {error ? <Aviso>{error}</Aviso> : null}
        <Tarjeta style={{ alignItems: 'center' }}>
          <Text style={styles.etiqueta}>Tu código</Text>
          <Text accessibilityLabel={`Código ${codigo.split('').join(' ')}`} selectable style={styles.codigo}>
            {codigo || '······'}
          </Text>
          <Text style={styles.sub}>Vence en 15 minutos; se renueva solo.</Text>
        </Tarjeta>
        <Tarjeta>
          <Text style={styles.paso}>Apruébalo de una de estas formas:</Text>
          <Text style={styles.sub}>• En la web, ya conectada: Dispositivos → Conectar otro dispositivo → escribe el código.</Text>
          <Text style={styles.sub}>• En Claude Code: «autoriza el dispositivo con el código {codigo || '…'}».</Text>
          <Text style={styles.sub}>En cuanto lo apruebes, la app entra sola.</Text>
        </Tarjeta>
        <Boton tipo="secundario" onPress={() => revisarAcceso()}>
          Ya lo aprobé
        </Boton>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contenido: { flexGrow: 1, justifyContent: 'center', padding: 20, gap: 14 },
  titulo: { fontSize: 28, fontWeight: '700', color: color.tinta, letterSpacing: -0.5 },
  sub: { fontSize: 14, lineHeight: 20, color: color.tinta2 },
  etiqueta: { fontSize: 13, fontWeight: '600', color: color.tinta2 },
  codigo: { fontSize: 40, fontWeight: '700', letterSpacing: 6, color: color.tinta, fontFamily: 'monospace' },
  paso: { fontSize: 15, fontWeight: '700', color: color.tinta },
});
