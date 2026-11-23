# App móvil (Android)

App de Expo (SDK 58) con 4 widgets para la pantalla de inicio y 2 notificaciones fijas. Lee y escribe en la misma base de Supabase que usan los agentes.

## Qué tiene

| Pantalla | Para qué |
|---|---|
| Hoy | Captura rápida, Las 3 de hoy (se marcan con un toque), contadores y hábitos del día |
| Inbox | Lo capturado sin procesar; se archiva, nunca se borra |
| Trabajo | Nuevo pedido al equipo de Trabajo (SQL, fórmula, cruce, Apps Script, Python, correo, reunión) y su estado |
| Ajustes | Fecha de la cuenta regresiva, notificación de captura, bloque de foco, sincronizar y dispositivos con acceso |

| Widget | Tamaño | Qué hace |
|---|---|---|
| Las 3 de hoy | 4×2 | Tus prioridades; tocas una y queda hecha |
| Semana y hábito | 2×2 | Anillo con el avance de la semana y un botón para el hábito del día |
| Trabajo en curso | 4×2 | Los 3 pedidos abiertos más recientes con su estado |
| Cuenta regresiva | 2×2 | Días hasta la fecha que elijas (cumpleaños, aniversario o entrega) |

| Notificación | Qué hace |
|---|---|
| Capturar algo | Fija en la barra. Al tocarla abre `manejadordevida://capturar` para escribir o dictar. Los widgets de Android no pueden abrir la app; esta notificación cumple ese papel. |
| Bloque de foco | Muestra hasta qué hora dura el bloque y tiene un botón «Terminar». |

## Cómo se sincroniza

1. Lo que tocas en un widget se guarda al instante en el teléfono (el widget cambia de inmediato).
2. La app lo sube a Supabase y repinta los widgets: al abrirla, al volver a ella, cuando tocas un widget con la app abierta y cada 30 minutos en segundo plano (Android decide el momento exacto).
3. El módulo propio `modules/widget-store` lee lo que tocaste en los widgets, porque `expo-widgets` en Android no lo expone.

## Acceso (sin correo ni contraseña)

- La primera vez la app crea una llave secreta para este celular (guardada cifrada por Android) y se autoriza sola con el código de instalación que va dentro del APK. Ese código sirve una sola vez.
- Si reinstalas la app, verás un código de 6 caracteres: apruébalo desde la web (Dispositivos) o en Claude Code («autoriza el dispositivo con el código ABC123»).
- En Ajustes → Dispositivos ves qué aparatos tienen acceso, apruebas uno nuevo o quitas uno perdido.

## Instalar en el teléfono

**Opción rápida:** instala el APK que te pasé (`manejador-de-vida.apk`). Ábrelo en el celular y permite «instalar apps desconocidas» cuando lo pida.

**Para compilarlo tú** necesitas una cuenta gratuita de Expo. Desde la PC:

```bash
cd mobile
npm install
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

Al terminar, EAS te da un enlace y un código QR para descargar el APK. Ábrelo en el teléfono y permite «instalar apps desconocidas» cuando lo pida.

Para que el celular se autorice solo, `mobile/.env` debe tener `EXPO_PUBLIC_CODIGO_INSTALACION` (no se sube a git). Sin él, la app pide vincularse con un código.

## Desarrollo

```bash
npm run typecheck
npm run lint
npx expo export --platform android
```

- Rutas en `src/app/` (Expo Router). Widgets en `src/widgets/`, notificaciones en `src/notifications/`, datos y sincronización en `src/lib/`.
- `android/` no se sube: lo genera `npx expo prebuild` o EAS en cada build.
- `.npmrc` usa `legacy-peer-deps` porque `react-dom` (solo web) pide otra versión de React; la app es solo Android.
- La llave de `src/lib/config.ts` es la publicable de Supabase: es pública por diseño. La seguridad la dan las políticas de la base, que exigen la llave del aparato (`x-llave-dispositivo`). La `service_role` nunca va aquí.
