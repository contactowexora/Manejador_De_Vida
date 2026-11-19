# Supabase

- Proyecto: `manejador-de-vida` · ref `fggzywyvbnbcgjqtjobs` · región `us-east-1`
- API: `https://fggzywyvbnbcgjqtjobs.supabase.co` (la llave publicable va en la app; la `service_role` nunca se sube)

## Migraciones

`migrations/` tiene los mismos nombres y versiones que el historial de Supabase:

1. `20261119050529_core_schema.sql`: 22 tablas, índices y `updated_at` automático.
2. `20261119050702_security_and_functions.sql`: seguridad por filas, `capture`, `today_summary`, `stalled_projects`, `search_all`.
3. `20261119050723_seed_defaults.sql`: configuración (Lima, SQL Server) y las 8 áreas.

`pending/harden_owner_functions.sql` está **por aprobar**: corrige 2 avisos del revisor de seguridad y elimina una función, por eso Supabase pide confirmación. Al aplicarla, se mueve a `migrations/` con su versión.

## Dueño del sistema

Cuando exista tu usuario en Supabase Auth, se ejecuta una sola vez (desde Claude o el editor SQL):

```sql
select private.set_owner('<tu-uuid>');
```

Luego se desactiva el registro público en Authentication → Sign In / Providers.
