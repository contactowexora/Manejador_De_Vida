# Plan maestro — Manejador de Vida (Segundo Cerebro con agentes Claude)

> Estado: **propuesta v1** · Fecha: 2026-11-19
> Objetivo: un solo lugar donde volcar trabajo, proyectos personales, proyectos de apps, vida amorosa, metas de largo plazo, estudios, salud y procesos regulares, con agentes de Claude que capturan, ordenan, planifican y revisan por ti.

---

## 1. Qué dice la investigación (y cómo lo aplicamos)

| Método | Idea clave | Cómo se traduce en el sistema |
|---|---|---|
| **CODE** (Tiago Forte) — Capturar, Organizar, Destilar, Expresar | Capturar solo lo que resuena; el valor está en *recuperar y reutilizar*, no en almacenar. | Un solo **Inbox**; un agente destila notas largas en resúmenes progresivos; búsqueda “¿qué sé sobre X?”. |
| **PARA** — Proyectos, Áreas, Recursos, Archivo | Organizar por *accionabilidad*, no por tema. Proyecto = resultado + fecha. Área = responsabilidad continua. | Es la columna vertebral de la base de datos: `projects`, `areas`, `notes` (recursos) y `archived_at` en todo. |
| **GTD** (David Allen) — Capturar, Clarificar, Organizar, Reflexionar, Ejecutar | Separar *capturar* de *clarificar*. La **revisión semanal** (Get Clear → Get Current → Get Creative, ~60 min) es donde el sistema vive o muere. | Captura cruda (`captures`) → agente clasificador → tareas con “siguiente acción”. Ritual semanal guiado por agente. |
| **Rueda de la vida** | Calificar 1–10 cada área (8–12 segmentos) para ver desequilibrios. | Puntaje por área en cada revisión trimestral; gráfico radar en el dashboard. |
| **12 Week Year / OKRs** | Ciclos de 12 semanas, pocas metas, plan semanal y puntaje de ejecución (≥85 %). OKR = objetivo + resultados medibles. | Jerarquía Visión → Metas anuales → Ciclo de 12 semanas → Proyectos → Tareas. Puntaje semanal automático. |
| **Gottman** (relaciones) | “6 horas a la semana”: rituales de conexión diarios, cita semanal y la reunión **State of the Union** (~1 h, empezar por lo positivo, cerrar con “¿qué puedo hacer para que te sientas conectada/o esta semana?”). | Sección Vida amorosa con rituales, fechas importantes, ideas de citas/regalos y preparación del State of the Union. |
| **Aprendizaje basado en evidencia** | *Práctica de recuperación* (active recall) + *repetición espaciada* superan a releer. | Sección Estudios con tarjetas (flashcards) y algoritmo de repaso espaciado (FSRS); el agente tutor genera preguntas desde tus notas. |
| **Hábitos** (diseño de sistemas) | Hábitos pequeños, visibles y medidos; rutinas encadenadas. | `routines` + `habit_logs` para tus **procesos regulares** (rutina de mañana, pagos mensuales, chequeos, etc.). |
| **Segundo cerebro con Claude Code** (patrón 2026) | Repo con `CLAUDE.md` como “constitución”, subagentes especializados y skills estrechas; la memoria vive en datos, el método vive en skills. | Este repositorio: `CLAUDE.md` + `.claude/agents/` + `.claude/skills/` + Supabase como memoria estructurada. |

**Principios de diseño que salen de todo esto**

1. **Captura en 1 paso, desde cualquier lugar** (web, celular, chat con Claude). Clarificar viene después.
2. **Todo pertenece a un Área**; los Proyectos tienen resultado y fecha; si no, son Áreas o Recursos.
3. **Rituales > herramientas**: diario (10 min), semanal (60 min), trimestral (2 h), anual.
4. **Los agentes proponen, tú decides**: nada se borra ni se envía hacia afuera (correos, mensajes) sin tu confirmación.
5. **Rápido o no sirve**: UI optimista + base de datos real (no hojas de cálculo).

---

## 2. Decisión de base de datos: **Supabase** (Google Sheets solo como exportación)

| Criterio | Supabase (Postgres) | Google Sheets |
|---|---|---|
| Velocidad | Consultas en ms, índices, sin cuotas prácticas para uso personal | API limitada a **60 lecturas/min por usuario** y 300/min por proyecto; se pone lenta con unos miles de filas |
| Relaciones (tarea → proyecto → área → meta) | Nativas (llaves foráneas) | Manuales y frágiles |
| Tiempo real (el agente escribe y la UI se actualiza sola) | Sí (Realtime) | No |
| Seguridad | Auth + Row Level Security | Compartir hoja |
| Conexión con Claude | **Supabase MCP ya conectado** en tu cuenta | MCP de Sheets también conectado, pero sin esquema |
| Búsqueda | Full-text en español (`tsvector`) y luego `pgvector` | Básica |

**Recomendación:** proyecto nuevo de Supabase llamado `manejador-de-vida`, separado de `gofine`. Tu organización tiene hoy 1 proyecto activo y 1 inactivo, así que hay espacio en el plan gratuito.
**Ojo:** en el plan gratuito, un proyecto sin actividad por 7 días se pausa. El brief diario automático (Fase 5) lo mantiene activo.
Google Sheets queda como **exportación opcional** (por ejemplo, finanzas o reportes para compartir).

---

## 3. Arquitectura

```
                     ┌──────────────────────────────┐
  Tú (web / móvil) → │  App web (Next.js en Vercel) │ ← UI optimista + Realtime
                     └──────────────┬───────────────┘
                                    │ supabase-js (RLS)
                     ┌──────────────▼───────────────┐
                     │   Supabase (Postgres)        │  ← fuente de verdad
                     │   tablas PARA + funciones SQL│
                     └──────────────▲───────────────┘
                                    │ Supabase MCP
  Tú (Claude Code / claude.ai/code) │
        │                           │
  ┌─────▼───────────────────────────┴───────────────────────┐
  │ Este repo: CLAUDE.md (Jefe de Gabinete / orquestador)   │
  │  .claude/agents/  → 12 subagentes especializados        │
  │  .claude/skills/  → /capturar /hoy /semanal /trimestral │
  │  MCP: Supabase · Google Calendar · Gmail · Drive        │
  └─────────────────────────────────────────────────────────┘
        │
  Tareas programadas (brief diario, recordatorios, revisión semanal)
```

- **Frontend:** Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, desplegado en Vercel (MCP de Vercel conectado), instalable como PWA en el celular.
- **Backend:** Supabase (Postgres 17, Auth, Realtime, Edge Functions).
- **Cerebro:** Claude Code en este repo. El orquestador principal corre con el modelo de la sesión; los subagentes declaran su propio modelo.
- **Chat dentro de la app (Fase 5):** ruta API con el SDK de Anthropic (`@anthropic-ai/sdk`) que usa las mismas funciones SQL como herramientas.

---

## 4. Modelo de datos (núcleo)

Todas las tablas llevan `id uuid`, `user_id`, `created_at`, `updated_at`, `archived_at` (archivo PARA = borrado suave).

| Tabla | Para qué | Campos clave |
|---|---|---|
| `areas` | Áreas de responsabilidad (PARA) y segmentos de la rueda de la vida | `nombre`, `icono`, `color`, `orden` |
| `goals` | Visión → metas anuales → metas del ciclo de 12 semanas (OKR) | `horizonte` (vida/3a/año/ciclo), `parent_id`, `area_id`, `metrica`, `valor_objetivo`, `valor_actual`, `ciclo_id` |
| `cycles` | Ciclos de 12 semanas | `inicio`, `fin`, `tema` |
| `projects` | Proyectos (resultado + fecha) | `area_id`, `goal_id`, `tipo` (trabajo/personal/app/estudio/relación), `estado` (idea/activo/en pausa/hecho), `fecha_objetivo`, `resultado_esperado` |
| `app_projects` | Extensión para proyectos de apps | `project_id`, `etapa` (idea/validación/MVP/beta/lanzada), `repo_url`, `stack`, `prd_md`, `metricas` |
| `captures` | Inbox GTD crudo | `texto`, `fuente` (web/móvil/claude/correo), `procesado_en`, `convertido_a` |
| `tasks` | Acciones | `project_id`, `area_id`, `estado` (inbox/siguiente/esperando/algún día/hecha), `contexto`, `energia`, `minutos`, `vence`, `programada_para`, `delegada_a` |
| `notes` | Recursos y notas (markdown) | `titulo`, `cuerpo_md`, `resumen` (destilado), `tags`, `area_id`, `project_id`, `busqueda tsvector` |
| `routines` / `habit_logs` | Procesos regulares y hábitos | `frecuencia` (RRULE), `pasos`, `area_id` / `fecha`, `hecho`, `valor` |
| `people` / `interactions` | CRM personal (pareja, familia, amigos, trabajo) | `relacion`, `fechas_importantes`, `lenguaje_amor`, `gustos` / `tipo`, `fecha`, `notas` |
| `relationship_rituals` | Rituales Gottman, citas, ideas de regalo | `tipo` (cita/ritual/regalo/SOTU), `fecha`, `estado`, `notas` |
| `study_items` / `flashcards` | Cursos, libros, certificaciones / tarjetas de repaso | `tipo`, `progreso` / `pregunta`, `respuesta`, `due`, `stability`, `difficulty` (FSRS) |
| `reviews` | Revisiones diaria/semanal/trimestral | `tipo`, `periodo`, `respuestas jsonb`, `rueda jsonb`, `puntaje_ejecucion` |
| `agent_runs` | Bitácora de lo que hizo cada agente | `agente`, `accion`, `entidades`, `resumen` |

**Funciones SQL (RPC)** que usan tanto la app como los agentes, para que nadie escriba SQL libre:
`capturar(texto, fuente)`, `procesar_captura(id, tipo, datos)`, `agenda_de_hoy()`, `proyectos_estancados(dias)`, `estado_revision_semanal()`, `tarjetas_pendientes()`, `buscar(texto)`.

**Áreas iniciales sugeridas (editables):** Trabajo · Apps y producto · Proyectos personales · Vida amorosa · Familia y amigos · Salud y energía · Estudios · Finanzas · Crecimiento personal · Hogar.

---

## 5. Secciones, agentes y modelos

### 5.1 Criterio de modelos

| Modelo | Alias en `.claude/agents` | Precio API (entrada/salida por 1M tokens) | Úsalo para |
|---|---|---|---|
| **Claude Opus 5.5** | `opus` | $4 / $20 | Razonamiento estratégico, revisiones semanales/trimestrales, arquitectura de apps, orquestación |
| **Claude Sonnet 5.5** | `sonnet` | $2 / $10 | Agentes de uso diario con criterio: planificación, trabajo, relaciones, tutoría, investigación |
| **Claude Haiku 5.5** | `haiku` | $0.10 / $0.50 | Alto volumen y baja complejidad: clasificar capturas, registrar hábitos, generar tarjetas en lote |

> Dentro de Claude Code con tu suscripción, estos agentes consumen tu plan. Los precios importan solo para automatizaciones que llamen a la API directamente (chat dentro de la app, Edge Functions).
> El campo `effort` del subagente afina profundidad: `low` en Haiku, `medium` en Sonnet, `high` en Opus para revisiones.

### 5.2 Orquestador — “Jefe de Gabinete”

- **Dónde vive:** `CLAUDE.md` (sesión principal, **Opus 5.5**).
- **Qué hace:** recibe todo lo que le cuentas, decide a qué subagente delegar, mantiene la coherencia entre secciones y nunca borra/envía sin confirmación.
- **Comandos (skills):** `/capturar`, `/hoy`, `/semanal`, `/trimestral`, `/buscar`.

### 5.3 Agentes por sección

| # | Sección | Agente (`.claude/agents/…`) | Modelo · effort | Responsabilidades | Herramientas / MCP | Disparadores |
|---|---|---|---|---|---|---|
| 1 | **Inbox** (GTD: clarificar) | `capturador` | Haiku · low | Clasificar cada captura: tarea / nota / evento / idea / persona; asignar área y proyecto; extraer fechas; redactar como *siguiente acción*; regla de 2 minutos | Supabase | Cada `/capturar`; lote cada hora |
| 2 | **Hoy** (planificación diaria) | `planificador-diario` | Sonnet · medium | Armar el día: 3 tareas más importantes, bloques de tiempo según calendario y energía, recordar rutinas y fechas | Supabase, Google Calendar | `/hoy`, brief 7:00 a. m. |
| 3 | **Revisión semanal** | `revisor-semanal` | Opus · high | Guiar Get Clear / Get Current / Get Creative; detectar proyectos estancados, “esperando”, hábitos caídos; puntaje del ciclo de 12 semanas; recordatorio State of the Union | Supabase, Calendar | `/semanal`, domingo |
| 4 | **Trabajo** | `asistente-trabajo` | Sonnet · medium | Notas de reunión → acciones, lista de “esperando respuesta”, preparación de 1:1, reporte de estado semanal, horarios | Supabase, Gmail (lectura), Calendar, Drive | Al pegar notas/correos; viernes |
| 5 | **Proyectos personales** | `gestor-proyectos` | Sonnet · medium | Definir resultado + fecha, partir en siguientes acciones, detectar proyectos sin próxima acción, archivar terminados | Supabase | Al crear proyecto; revisión semanal |
| 6 | **Apps (lo que construyes ahora)** | `arquitecto-apps` | Opus · high | Idea → validación → PRD → roadmap → backlog; decisiones técnicas; enlazar repos de GitHub; seguimiento por etapa (idea/validación/MVP/beta/lanzada) | Supabase, GitHub, WebSearch | Nueva idea de app; planificación de sprint |
| 7 | **Vida amorosa y personas** | `relaciones` | Sonnet · medium | Rituales de conexión, fechas importantes, ideas de citas y regalos según gustos, preparar el State of the Union, registrar lo que importa a la otra persona | Supabase, Calendar | Semanal; 7 días antes de fechas clave |
| 8 | **Metas de largo plazo** | `estratega-metas` | Opus · high | Visión → metas anuales → ciclo de 12 semanas (OKR); conectar proyectos con metas; rueda de la vida trimestral | Supabase | `/trimestral`; cada 12 semanas |
| 9 | **Estudios** | `tutor-estudios` | Sonnet · medium | Plan de estudio, generar tarjetas desde tus notas, sesiones de active recall, repaso espaciado (FSRS), quizzes | Supabase, WebSearch | Diario (tarjetas pendientes) |
| 10 | **Salud, hábitos y procesos regulares** | `coach-habitos` | Haiku · low | Registrar hábitos y rutinas, rachas, recordatorios, alertar si un proceso regular (pagos, chequeos) se atrasa | Supabase, Calendar | Diario |
| 11 | **Conocimiento (Recursos)** | `bibliotecario` | Sonnet · medium | Destilar notas (resumen progresivo), etiquetar, enlazar, responder “¿qué sé sobre X?”, mover a Archivo | Supabase | Al guardar notas largas; `/buscar` |
| 12 | **Transversal** | `investigador` | Sonnet · medium | Investigar en internet para cualquier sección y guardar hallazgos como Recursos | WebSearch, WebFetch, Supabase | A pedido |

Fase posterior (opcional): `finanzas` (Sonnet) con exportación a Google Sheets.

### 5.4 Ejemplo de definición de agente

```markdown
---
name: capturador
description: Clasifica capturas crudas del Inbox en tareas, notas, eventos o personas siguiendo GTD. Úsalo proactivamente cada vez que el usuario vuelque información sin estructura.
model: haiku
effort: low
tools: mcp__Supabase__execute_sql, Read
color: cyan
---
Eres el clasificador del Inbox del Manejador de Vida...
(reglas GTD, catálogo de áreas, formato de salida, nunca borrar)
```

---

## 6. Rituales del sistema (el “sistema operativo”)

| Frecuencia | Duración | Qué pasa | Agente |
|---|---|---|---|
| Continuo | segundos | Capturas todo en el Inbox (web, móvil o chat) | `capturador` |
| Diario (mañana) | 5–10 min | Brief: 3 prioridades, calendario, rutinas, tarjetas de estudio, fechas | `planificador-diario` |
| Diario (noche) | 5 min | Cierre: qué se hizo, qué se mueve, hábitos | `coach-habitos` |
| Semanal (domingo) | ~60 min | Revisión GTD + puntaje 12WY + preparar State of the Union + plan de la semana | `revisor-semanal` (+ `relaciones`) |
| Trimestral (cada 12 semanas) | ~2 h | Rueda de la vida, cierre de ciclo, nuevas metas, archivar | `estratega-metas` |
| Anual | medio día | Visión, valores, metas del año | `estratega-metas` |

---

## 7. Estructura del repositorio

```
Manejador_De_Vida/
├── CLAUDE.md                      # constitución: reglas, áreas, cómo delegar, seguridad
├── README.md
├── .mcp.json                      # Supabase MCP apuntando al proyecto nuevo
├── .claude/
│   ├── settings.json              # permisos (p. ej. prohibir DELETE/DROP)
│   ├── agents/                    # 12 subagentes (sección 5.3)
│   └── skills/
│       ├── capturar/SKILL.md
│       ├── hoy/SKILL.md
│       ├── semanal/SKILL.md
│       ├── trimestral/SKILL.md
│       └── buscar/SKILL.md
├── supabase/
│   ├── migrations/                # esquema versionado
│   └── seed.sql                   # áreas iniciales
├── web/                           # app Next.js
├── plantillas/                    # guiones de revisión semanal, SOTU, PRD de apps
└── docs/
    ├── PLAN.md                    # este documento
    └── modelo-datos.md
```

---

## 8. Fases de construcción

| Fase | Entregable | Resultado usable |
|---|---|---|
| **0. Fundaciones** | `CLAUDE.md`, estructura del repo, convenciones, plantillas de rituales | El repo “sabe” cómo es tu vida y cómo trabajar |
| **1. Base de datos** | Proyecto Supabase nuevo, migraciones del esquema (sección 4), RLS, funciones RPC, búsqueda en español, semilla de áreas | Datos con estructura y rápidos |
| **2. Agentes núcleo** | `capturador`, `planificador-diario`, `revisor-semanal` + skills `/capturar`, `/hoy`, `/semanal` | **MVP sin UI:** ya puedes volcar tu vida desde Claude Code (también desde el celular con claude.ai/code) |
| **3. Diseño** | [Referencia en Artifact — dirección «Sereno»](https://claude.ai/artifact/8SVg9b7svkQDanLrW1kV5f) → tus referencias → diseño final | Dirección visual acordada |
| **4. App web** | Next.js + Supabase: Dashboard, Inbox, Hoy, secciones PARA, captura rápida PWA, Realtime | Ver y editar todo en web y celular |
| **5. Agentes de sección + automatización** | Agentes 4–12, tareas programadas (brief diario, recordatorio semanal, fechas clave), chat con Claude dentro de la app | El sistema trabaja solo y te avisa |
| **6. Mejora continua** | `pgvector` para búsqueda semántica, finanzas, métricas de vida, exportación a Sheets, respaldos | Segundo cerebro maduro |

**Orden recomendado:** 0 → 1 → 2 (ya usable) → 3 → 4 → 5 → 6. Las fases 2 y 3 pueden avanzar en paralelo.

---

## 9. Seguridad y privacidad

- **Datos sensibles** (vida amorosa, salud, finanzas): solo en Supabase con RLS; nunca en archivos del repo.
- **Llaves**: la `service_role` nunca se sube al repo; la app usa la llave publicable + Auth.
- **Agentes**: `CLAUDE.md` y `settings.json` prohíben `DELETE`/`DROP`/`TRUNCATE`; se usa `archived_at`. Enviar correos o mensajes siempre requiere tu confirmación.
- **Bitácora**: cada acción de agente queda en `agent_runs`.
- **Respaldo**: exportación semanal a tu Google Drive (Fase 6).

---

## 10. Decisiones abiertas

1. ¿Proyecto Supabase nuevo `manejador-de-vida` (recomendado) o reutilizar uno existente?
2. ¿Qué áreas quieres activar al inicio? (lista sugerida en la sección 4)
3. Canal de captura móvil: PWA (recomendado) / Telegram / WhatsApp.
4. Hora del brief diario y día/hora de la revisión semanal (zona horaria America/Lima).

---

## Fuentes

- Building a Second Brain / PARA / CODE: [mmapped.blog](https://mmapped.blog/posts/16-building-a-second-brain), [Forte Labs — Second Brain con IA](https://optin.fortelabs.co/posts/how-my-second-brain-evolved-with-ai-and-yours-can-too), [PKM Insights](https://pkm-insights.pages.dev/posts/how-to-build-a-second-brain/)
- GTD y revisión semanal: [FacileThings — Reflect](https://facilethings.com/blog/en/the-reflect-stage-of-gtd-explained), [Asian Efficiency — Weekly Review](https://www.asianefficiency.com/productivity/gtd-weekly-review/), [Crucial Learning](https://cruciallearning.com/blog/get-clear-with-a-gtd-weekly-review/)
- Segundo cerebro con Claude Code: [Kenneth Reitz — Obsidian vaults and Claude Code](https://kennethreitz.org/essays/2026-03-06-obsidian_vaults_and_claude_code.pdf), [realtonypark — Second brain](https://realtonypark.github.io/2026/05/09/second-brain/), [frankx.ai — Agentic second brain](https://frankx.ai/guides/agentic-obsidian-second-brain)
- Subagentes de Claude Code: [Documentación oficial](https://code.claude.com/docs/en/sub-agents)
- Rueda de la vida: [Quenza](https://quenza.com/blog/wheel-of-life-diagram/), [dsebastien — Wheel of Life](https://concepts.dsebastien.net/concept/wheel-of-life/)
- 12 Week Year / OKRs: [Asian Efficiency — 12 Week Year](https://www.asianefficiency.com/productivity/revisiting-the-12-week-year/), [Goals and Progress — OKRs vs quarterly](https://goalsandprogress.com/okrs-vs-quarterly-planning/)
- Relaciones (Gottman): [State of the Union](https://www.gottman.com/blog/state-of-the-union-meeting/), [Cómo hacerla](https://www.gottman.com/blog/how-to-have-a-state-of-the-union-meeting/), [6 horas a la semana — CU Anschutz](https://news.cuanschutz.edu/news-stories/how-six-hours-a-week-can-build-a-healthy-loving-relationship)
- Aprendizaje: [Nature Reviews Psychology 2022 (PDF)](https://www.teachertoolkit.co.uk/wp-content/uploads/2022/10/s44159-022-00089-1.pdf), [Meta-análisis de práctica espaciada (White Rose)](https://eprints.whiterose.ac.uk/id/eprint/229807/1/Accepted_Manuscript_EM.docx)
- Base de datos: [Límites de la API de Google Sheets](https://developers.google.com/sheets/api/limits), [Discusión de rendimiento Sheets vs BD](https://yomotherboard.com/question/what-should-i-use-after-google-sheets-for-better-database-performance/)
