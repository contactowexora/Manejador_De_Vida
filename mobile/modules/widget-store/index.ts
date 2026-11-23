import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

type WidgetStoreModule = { getProps(name: string): string | null };

const Native = Platform.OS === 'android' ? requireOptionalNativeModule<WidgetStoreModule>('WidgetStore') : null;

/** Lee las props guardadas de un widget, incluidos los cambios hechos desde la pantalla de inicio. */
export function leerPropsWidget<T>(name: string): T | null {
  const raw = Native?.getProps(name);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
