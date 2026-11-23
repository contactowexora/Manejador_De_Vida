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
6. `20261123053705_acceso_por_dispositivo.sql`: prueba de acceso con llave por aparato, sin correo. **Quedó sin uso** (se deshizo con la 7); sus tablas privadas no son accesibles desde la API.
7. `20261123055228_acceso_por_correo.sql`: vuelve al acceso con correo y contraseña. La primera cuenta que se registre queda como dueña.
8. `20261123060508_pedidos_claude.sql`: tabla `pedidos_claude` y las funciones `claude_registrar`, `claude_responder` y `claude_contexto` que usan los hooks de Claude Code con su propio token (en la base solo está su hash, en `private.tokens_claude`).
9. `20261123061021_pedidos_claude_aprobacion.sql`: cada token nuevo queda pendiente hasta que el dueño lo aprueba en la web (`claude_pedir_acceso`, `claude_conexiones`, `claude_aprobar`, `claude_revocar`).

## Datos cargados

- 8 áreas, configuración (Lima, SQL Server, fórmulas en español con `;`).
- Proyecto **Gofine** en Proyectos personales, con su contexto en `app_projects`.

## Dueño del sistema

Es automático: la primera cuenta que crees desde la app queda como dueña. **Después de crearla**, desactiva el registro público en Supabase (Authentication → Sign In / Providers → «Allow new users to sign up») para que nadie más pueda registrarse.
