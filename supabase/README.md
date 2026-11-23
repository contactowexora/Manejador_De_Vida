# Supabase

- Proyecto: `manejador-de-vida` · ref `fggzywyvbnbcgjqtjobs` · región `us-east-1`
- API: `https://fggzywyvbnbcgjqtjobs.supabase.co` (la llave publicable va en la app; la `service_role` nunca se sube)

## Migraciones

`migrations/` tiene los mismos nombres y versiones que el historial de Supabase:

1. `20261119050529_core_schema.sql`: 22 tablas, índices y `updated_at` automático.
2. `20261119050702_security_and_functions.sql`: seguridad por filas, `capture`, `today_summary`, `stalled_projects`, `search_all`.
3. `20261119050723_seed_defaults.sql`: configuración (Lima, SQL Server) y las 8 áreas.
4. `20261123044703_harden_owner_functions.sql`: corrige los avisos de seguridad (sin borrar nada) y hace que **la primera cuenta que se registre quede como dueña** del sistema, con todas las filas creadas antes.

## Datos cargados

- 8 áreas, configuración (Lima, SQL Server, fórmulas en español con `;`).
- Proyecto **Gofine** en Proyectos personales, con su contexto en `app_projects`.

## Dueño del sistema

Es automático: la primera cuenta que crees desde la app queda como dueña. **Después de crearla**, desactiva el registro público en Supabase (Authentication → Sign In / Providers → «Allow new users to sign up») para que nadie más pueda registrarse.
