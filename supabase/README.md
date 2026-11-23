# Supabase

- Proyecto: `manejador-de-vida` · ref `fggzywyvbnbcgjqtjobs` · región `us-east-1`
- API: `https://fggzywyvbnbcgjqtjobs.supabase.co` (la llave publicable va en la app; la `service_role` nunca se sube)

## Migraciones

`migrations/` tiene los mismos nombres y versiones que el historial de Supabase:

1. `20261119050529_core_schema.sql`: 22 tablas, índices y `updated_at` automático.
2. `20261119050702_security_and_functions.sql`: seguridad por filas, `capture`, `today_summary`, `stalled_projects`, `search_all`.
3. `20261119050723_seed_defaults.sql`: configuración (Lima, SQL Server) y las 8 áreas.

Por aplicar: corrige 2 avisos del revisor de seguridad. La aprobaste el 23 nov, pero la confirmación extra de Supabase no te llegó en dos intentos. Hay dos versiones:
- `pending/harden_owner_functions.sql`: elimina `claim_ownership`, por eso pide confirmación.
- `pending/harden_owner_functions_sin_borrar.sql`: le quita el permiso en vez de eliminarla. Logra lo mismo sin confirmación extra.

Al aplicar una de las dos, se mueve a `migrations/` con su versión.

## Datos cargados

- 8 áreas, configuración (Lima, SQL Server, fórmulas en español con `;`).
- Proyecto **Gofine** en Proyectos personales, con su contexto en `app_projects`.

## Dueño del sistema

Cuando exista tu usuario en Supabase Auth, se ejecuta una sola vez (desde Claude o el editor SQL):

```sql
select private.set_owner('<tu-uuid>');
```

Luego se desactiva el registro público en Authentication → Sign In / Providers.
