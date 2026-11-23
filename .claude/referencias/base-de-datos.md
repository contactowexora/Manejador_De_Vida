# Referencia de la base de datos (para todos los agentes)

Supabase, proyecto `manejador-de-vida`, **project_id `fggzywyvbnbcgjqtjobs`**. Usa el conector de Supabase que tengas disponible (`mcp__Supabase__execute_sql` en la nube, `mcp__manejador__execute_sql` en la PC) siempre con ese `project_id`.

## Reglas
- **Nunca** `DELETE`, `DROP`, `TRUNCATE` ni `ALTER` sobre datos del usuario. Para quitar algo: `update … set archived_at = now()`.
- Los cambios de estructura (DDL) no los hace ningún agente: se proponen como migración en `supabase/migrations/` y los aplica el Jefe de Gabinete.
- `user_id` se llena solo (`default public.current_owner()`): no lo pongas a mano.
- Cada escritura deja una fila en `agent_runs (agent, model, action, entity_type, entity_id, summary)`.
- Datos de la empresa: solo resúmenes, acciones y rutas. Nunca el texto completo de correos o reuniones, salvo que `app_config.store_raw_work_content = true`.
- Textos en español. Fechas en zona `America/Lima`.

## Funciones listas para usar
| Función | Uso |
|---|---|
| `select public.capture('<texto>', '<fuente>')` | Guarda en el Inbox. Fuentes: web, mobile, widget, voice, claude, email, granola, other |
| `select public.today_summary()` | Resumen del día (Las 3 de hoy, Inbox, pendientes, solicitudes, tarjetas, hábitos) |
| `select * from public.stalled_projects(7)` | Proyectos sin siguiente acción o sin movimiento |
| `select * from public.search_all('<texto>')` | Búsqueda en español en notas, snippets, tareas y reuniones |

## Acceso por dispositivo
- La app y la web no usan cuentas: cada aparato manda su llave en el encabezado `x-llave-dispositivo` y las políticas exigen `public.dispositivo_confiable()`.
- Tú (Claude, por el conector) entras como dueño de la base y no pasas por esas políticas.
- Autorizar un aparato con el código que muestra: `select private.autorizar_codigo('ABC123');`
- Aparatos: `private.dispositivos` (nombre, visto_at, revocado_at). Quitar = poner `revocado_at`, nunca borrar.
- `user_id` queda vacío en las filas nuevas: el sistema es de un solo dueño.

## Tablas y valores permitidos
| Tabla | Columnas clave | Valores |
|---|---|---|
| `app_config` (1 fila) | timezone, sql_engine, formula_locale, formula_separator, store_raw_work_content | sql_engine `sqlserver`; fórmulas `es` + `;` (dar también la versión con `,` cuando se pida) |
| `areas` | name, slug, color, is_focus | slugs: trabajo, apps, personal, amor, familia, salud, estudios, crecimiento |
| `cycles` | name, starts_on, ends_on, theme | 12 semanas |
| `goals` | parent_id, area_id, cycle_id, horizon, title, metric, target_value, current_value, unit, status | horizon: vision, three_years, year, cycle · status: active, achieved, dropped |
| `projects` | area_id, goal_id, kind, title, expected_outcome, status, priority, progress, due_on | kind: work, personal, app, study, relationship, health, other · status: idea, active, paused, done · priority: high, medium, low |
| `app_projects` | project_id, stage, repo_url, stack[], prd_md, metrics | stage: idea, validation, mvp, beta, launched · metrics: local_path, supabase_ref, platforms |
| `captures` | text, source, processed_at, result_kind, result_id | result_kind: task, note, event, idea, person, work_request, discarded |
| `tasks` | area_id, project_id, capture_id, meeting_id, email_id, title, notes, status, priority, context, energy, estimate_min, due_on, scheduled_on, mit_on, waiting_on | status: inbox, next, waiting, someday, done · energy: low, medium, high · `mit_on` = día en que es una de “Las 3 de hoy” |
| `notes` | area_id, project_id, meeting_id, title, body_md, summary_md, tags[], source_url | búsqueda en español automática |
| `routines` / `habit_logs` | name, kind, rrule, steps, target_per_week, is_active / routine_id, logged_on, done, value | kind: habit, routine, recurring_task · un log por rutina y día |
| `people` / `interactions` | name, relation, important_dates (jsonb), love_language, likes[] / person_id, kind, happened_at | relation: partner, family, friend, work, other |
| `relationship_rituals` | person_id, kind, title, status, happened_on | kind: parting, reunion, appreciation, affection, date, state_of_union, date_idea, gift_idea · status: idea, planned, done, skipped |
| `study_items` / `flashcards` | kind, title, progress / question, answer, state, due_at, stability, difficulty, reps, lapses | kind: course, book, certification, topic · state: new, learning, review, relearning |
| `reviews` | kind, period_start, period_end, answers, wheel, execution_score | kind: daily, weekly, quarterly, annual |
| `meetings` | source, external_id, title, started_at, attendees[], summary_md, decisions, open_questions, follow_up_md, processed_at | source: granola, manual, other |
| `emails` | subject, from_name, received_at, summary_md, reply_draft_md, status | status: new, processed, replied, archived |
| `work_requests` | kind, title, description, inputs, agent, status, deliverable_md, deliverable_path, review_notes, due_on, delivered_at, meeting_id, email_id | kind: sql, apps_script, excel_cross, excel_formula, python_review, email, meeting, other · status: received, in_progress, in_review, delivered, waiting |
| `snippets` | kind, title, description, code, sql_engine, formula_locale, tags[], times_used, repo_path, request_id | kind: sql, apps_script, python, pandas, excel_formula, sheets_formula |
| `agent_runs` | agent, model, action, entity_type, entity_id, summary | bitácora |
