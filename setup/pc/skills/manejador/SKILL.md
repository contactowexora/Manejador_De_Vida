---
name: manejador
description: Conecta el proyecto actual con el Manejador de Vida (segundo cerebro del usuario en Supabase). Úsala cuando el usuario quiera anotar algo en su Inbox, ver su resumen del día, registrar el avance o los pendientes del proyecto en el que está, registrar un proyecto nuevo o actualizar su contexto, desde cualquier repositorio o carpeta.
---

# Manejador de Vida desde cualquier proyecto

La base es Supabase, proyecto `manejador-de-vida` (ref `fggzywyvbnbcgjqtjobs`). Úsala con el conector `manejador`; si no está, con el conector de Supabase usando ese `project_id`. Responde siempre en español.

## Qué puedes hacer

1. **Anotar en el Inbox**: `select public.capture('<texto>', 'claude');`. El capturador lo ordena después.
2. **Ver el día**: `select public.today_summary();` y muéstralo corto: las 3 de hoy, Inbox, pendientes y solicitudes abiertas.
3. **Registrar avance del proyecto actual**:
   - Identifica el proyecto: busca por nombre en `public.projects` (por ejemplo `Gofine`) o por `app_projects.metrics->>'local_path'` igual a la carpeta actual.
   - Lo terminado: si existe la tarea, `update public.tasks set status = 'done' where id = …`; si no, créala con `status = 'done'`.
   - Lo que sigue: `insert into public.tasks (project_id, area_id, title, status, priority) values (…, 'next', …)`. Redacta cada una como siguiente acción concreta (verbo + objeto).
   - Ajusta `projects.progress` solo si el usuario te da o confirma el porcentaje.
4. **Actualizar el contexto del proyecto**: lee `CLAUDE.md`, `README.md` y la estructura principal del repo. Escribe en `app_projects.prd_md` un resumen de 40 líneas como máximo: qué es, stack, módulos, estado y pendientes. En `app_projects.metrics` actualiza `local_path`, la base de datos y las plataformas.
5. **Registrar un proyecto nuevo**: pregunta el área (`select name, slug from public.areas order by sort_order;`) antes de crearlo. Crea la fila en `projects` y, si es una app, también en `app_projects`.
6. **Dejar huella**: después de escribir, agrega una fila en `public.agent_runs` (`agent = 'manejador-skill'`, `action`, `entity_type`, `entity_id`, `summary`).

## Reglas

- Nunca `DELETE`, `DROP` ni `TRUNCATE`. Para quitar algo, `update … set archived_at = now()`.
- No guardes secretos, llaves, datos reales de las apps (por ejemplo transacciones de Gofine) ni datos de la empresa: solo resúmenes y acciones.
- Antes de escribir, muestra en una lista corta lo que vas a registrar y pide confirmación.
- Si una consulta falla por permisos o porque el conector no está, explica cómo agregarlo (ver `docs/PROYECTOS.md` del Manejador de Vida) en lugar de improvisar.
