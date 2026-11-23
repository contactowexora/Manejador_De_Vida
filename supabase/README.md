# Supabase

- Proyecto: `manejador-de-vida` · ref `fggzywyvbnbcgjqtjobs` · región `us-east-1`
- API: `https://fggzywyvbnbcgjqtjobs.supabase.co` (la llave publicable va en la app; la `service_role` nunca se sube)

## Migraciones

`migrations/` tiene los mismos nombres y versiones que el historial de Supabase:

1. `20261119050529_core_schema.sql`: 22 tablas, índices y `updated_at` automático.
2. `20261119050702_security_and_functions.sql`: seguridad por filas, `capture`, `today_summary`, `stalled_projects`, `search_all`.
3. `20261119050723_seed_defaults.sql`: configuración (Lima, SQL Server) y las 8 áreas.
4. `20261123044703_harden_owner_functions.sql`: corrige los avisos de seguridad (sin borrar nada) y hace que **la primera cuenta que se registre quede como dueña** del sistema, con todas las filas creadas antes.
5. `20261123045733_widget_data.sql`: `widget_data()` devuelve en una sola llamada lo que pintan los widgets de Android (resumen del día, avance de la semana, trabajo abierto y fechas importantes).
6. `20261123053705_acceso_por_dispositivo.sql`: **acceso sin correo ni contraseña**. Cada aparato tiene su propia llave; las políticas solo responden a llaves autorizadas. El celular se autoriza solo con el código de instalación del APK (un solo uso) y los demás aparatos con un código de 6 caracteres. Ya no se usan cuentas de Supabase Auth.

## Datos cargados

- 8 áreas, configuración (Lima, SQL Server, fórmulas en español con `;`).
- Proyecto **Gofine** en Proyectos personales, con su contexto en `app_projects`.

## Acceso

- No hay cuentas ni contraseñas: la app y la web mandan la llave del aparato en `x-llave-dispositivo`.
- Sin llave autorizada no se ve ni se escribe nada (probado con la API: sin llave y con llave no aprobada devuelve vacío; borrar no está permitido).
- Aprobar un aparato: desde otro ya autorizado (app: Ajustes → Dispositivos; web: Dispositivos) o desde Claude Code con `select private.autorizar_codigo('ABC123');`.
- El código de instalación del celular vive en `mobile/.env` (fuera de git); en la base solo está su hash y sirve una sola vez.
