# Plan maestro — Manejador de Vida (Segundo Cerebro con agentes Claude)

> Estado: **propuesta v2** · Fecha: 2026-11-19
> Objetivo: un solo lugar donde volcar trabajo, proyectos personales, proyectos de apps, vida amorosa, metas de largo plazo, estudios, salud y procesos regulares, con agentes de Claude que capturan, ordenan, planifican y revisan por ti.
>
> **Cambios en v2:** Trabajo pasa a ser el área foco, con un **equipo técnico propio** (líder en Opus y especialistas en SQL, Apps Script, cruces de Excel y revisión de Python; ver 5.4). **Finanzas personales queda fuera**: se lleva en una app aparte. El diseño sigue tus referencias (dirección «Grafito»).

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
Google Sheets no se usa como base de datos, pero sí como **herramienta de trabajo**: el equipo de Trabajo lee y escribe tus hojas mediante el conector de Google Sheets, y puede exportar reportes para compartir.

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
  │  .claude/agents/  → 17 subagentes (6 en Trabajo)        │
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
| `work_requests` | Solicitudes al equipo de Trabajo | `tipo` (sql/apps_script/excel/python/reunion), `descripcion`, `insumos` (rutas o enlaces, nunca los datos), `agente`, `estado` (recibido/en curso/en revisión/entregado/esperando), `entregable`, `notas_revision`, `entregado_en` |
| `snippets` | Biblioteca de trabajo reutilizable | `tipo`, `titulo`, `descripcion`, `codigo`, `motor_sql`, `tags`, `veces_usado`, `request_id` |
| `agent_runs` | Bitácora de lo que hizo cada agente | `agente`, `accion`, `entidades`, `resumen` |

**Funciones SQL (RPC)** que usan tanto la app como los agentes, para que nadie escriba SQL libre:
`capturar(texto, fuente)`, `procesar_captura(id, tipo, datos)`, `agenda_de_hoy()`, `proyectos_estancados(dias)`, `estado_revision_semanal()`, `tarjetas_pendientes()`, `buscar(texto)`, `nueva_solicitud(tipo, descripcion)`, `buscar_snippet(texto, tipo)`.

**Áreas iniciales (editables):** Trabajo (foco) · Apps y producto · Proyectos personales · Vida amorosa · Familia y amigos · Salud y energía · Estudios · Crecimiento personal. Hogar queda opcional. **Finanzas no entra**: vive en tu app aparte.

---

## 5. Secciones, agentes y modelos

### 5.1 Criterio de modelos

| Modelo | Alias en `.claude/agents` | Precio API (entrada/salida por 1M tokens) | Úsalo para |
|---|---|---|---|
| **Claude Opus 5.5** | `opus` | $4 / $20 | Donde un error silencioso cuesta caro: liderar Trabajo, SQL, revisión de Python, revisiones semanales/trimestrales, arquitectura de apps, orquestación |
| **Claude Sonnet 5.5** | `sonnet` | $2 / $10 | Uso diario con criterio: Apps Script, cruces de Excel, planificación, relaciones, tutoría, investigación |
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
| 4 | **Trabajo** (área foco) | **Equipo de Trabajo:** `lider-trabajo` + 5 especialistas | Opus · high (líder) | SQL, Apps Script, cruces de Excel, revisión de Python, reuniones y pendientes. Detalle en **5.4** | Supabase, Google Sheets, Drive, Gmail, Calendar, Bash (Python) | Cada pedido de trabajo |
| 5 | **Proyectos personales** | `gestor-proyectos` | Sonnet · medium | Definir resultado + fecha, partir en siguientes acciones, detectar proyectos sin próxima acción, archivar terminados | Supabase | Al crear proyecto; revisión semanal |
| 6 | **Apps (lo que construyes ahora)** | `arquitecto-apps` | Opus · high | Idea → validación → PRD → roadmap → backlog; decisiones técnicas; enlazar repos de GitHub; seguimiento por etapa (idea/validación/MVP/beta/lanzada) | Supabase, GitHub, WebSearch | Nueva idea de app; planificación de sprint |
| 7 | **Vida amorosa y personas** | `relaciones` | Sonnet · medium | Rituales de conexión, fechas importantes, ideas de citas y regalos según gustos, preparar el State of the Union, registrar lo que importa a la otra persona | Supabase, Calendar | Semanal; 7 días antes de fechas clave |
| 8 | **Metas de largo plazo** | `estratega-metas` | Opus · high | Visión → metas anuales → ciclo de 12 semanas (OKR); conectar proyectos con metas; rueda de la vida trimestral | Supabase | `/trimestral`; cada 12 semanas |
| 9 | **Estudios** | `tutor-estudios` | Sonnet · medium | Plan de estudio, generar tarjetas desde tus notas, sesiones de active recall, repaso espaciado (FSRS), quizzes | Supabase, WebSearch | Diario (tarjetas pendientes) |
| 10 | **Salud, hábitos y procesos regulares** | `coach-habitos` | Haiku · low | Registrar hábitos y rutinas, rachas, recordatorios, alertar si un proceso regular (pagos, chequeos) se atrasa | Supabase, Calendar | Diario |
| 11 | **Conocimiento (Recursos)** | `bibliotecario` | Sonnet · medium | Destilar notas (resumen progresivo), etiquetar, enlazar, responder “¿qué sé sobre X?”, mover a Archivo | Supabase | Al guardar notas largas; `/buscar` |
| 12 | **Transversal** | `investigador` | Sonnet · medium | Investigar en internet para cualquier sección y guardar hallazgos como Recursos | WebSearch, WebFetch, Supabase | A pedido |

Total: **17 agentes** → Opus 6 (+ el Jefe de Gabinete), Sonnet 9, Haiku 2.

### 5.4 Equipo de Trabajo (área foco)

Trabajo es donde más tiempo pones y donde un error cuesta más: una query que corre pero devuelve números equivocados, o un bug en Python que nadie ve. Por eso Trabajo tiene **un líder en Opus** que recibe todo, reparte entre especialistas y **revisa cada entrega antes de dártela**.

```
Tú → Jefe de Gabinete (Opus) → lider-trabajo (Opus) → especialista → lider-trabajo revisa → tú
```

Claude Code permite que un subagente delegue en otros hasta 3 niveles por debajo de la conversación principal, así que el líder puede usar a los especialistas directamente.

| Agente | Modelo · effort | Qué hace | Qué te pide | Qué te entrega | Herramientas |
|---|---|---|---|---|---|
| `lider-trabajo` | **Opus · high** | Puerta de entrada de todo lo técnico. Entiende el pedido, pregunta lo que falta, reparte, revisa (pruebas, casos borde, explicación) y guarda lo reutilizable en la biblioteca | Contexto del pedido | La entrega final revisada + qué probó | Agent, Read, Write, Edit, Bash, Supabase, Google Sheets, Drive |
| `experto-sql` | **Opus · high** | Genera y optimiza queries. Siempre confirma el motor (BigQuery, SQL Server, Oracle, PostgreSQL, MySQL…). CTEs legibles; cuida NULLs, duplicados por joins, fechas y zonas horarias | Motor, tablas/columnas, ejemplo del resultado esperado | Query + explicación + **query de validación** (conteos antes/después) | Read, Write, Supabase (para probar), Bash |
| `revisor-python` | **Opus · high** | Revisa código: errores de lógica, manejo de errores, rendimiento (pandas vectorizado vs. bucles), seguridad (credenciales en el código, SQL armado con texto), legibilidad | Archivo o carpeta, qué te preocupa, versión de Python | Hallazgos priorizados (crítico/importante/menor) con línea y cambio propuesto; no reescribe todo si no lo pides | Read, Grep, Glob, Bash (correr pruebas) |
| `dev-apps-script` | Sonnet · high | Scripts de Google Apps Script: lee y escribe **en lote** (`getValues`/`setValues`, nunca celda por celda), parte los procesos largos en tramos con disparadores para no pasar el límite de tiempo por ejecución, menús, `onEdit`, disparadores por hora, Gmail/Drive, `LockService` y `PropertiesService` | Hoja, pestañas y rangos; cuándo corre; si envía correos o toca Drive | Código + pasos de instalación + permisos que pedirá | Read, Write, Google Sheets, Drive |
| `analista-excel` | Sonnet · medium | Cruces de Excel/Sheets: normaliza llaves (espacios, mayúsculas, ceros a la izquierda, formatos de fecha y número), detecta duplicados y cruza (pandas/openpyxl, o fórmulas `BUSCARX` si lo prefieres) | Los dos archivos o enlaces, columna llave, qué traer | `.xlsx` con hojas de resultado + resumen: coinciden / solo en A / solo en B / duplicados | Bash (Python), Read, Write, Google Sheets, Drive |
| `asistente-trabajo` | Sonnet · medium | Notas de reunión → acciones con responsable y fecha, lista de “esperando”, preparación de 1:1, reporte semanal y horarios (puede reutilizar tu skill de programación semanal) | Notas, correos o transcripción | Acciones en Supabase + borrador del reporte | Supabase, Gmail (lectura), Calendar, Drive |

**Por qué este reparto de modelos:**
- **SQL y revisión de Python en Opus**: sus errores son silenciosos y caros. Una query mal unida duplica montos sin avisar.
- **Apps Script y cruces en Sonnet**: son trabajos más procedimentales y se verifican al ejecutarse (el analista corre el cruce y reporta los conteos). Además, el líder en Opus los revisa.
- Si prefieres todo en Opus, basta con cambiar `model: sonnet` por `model: opus` en el archivo del agente.

**Comandos (skills) de Trabajo:** `/sql`, `/apps-script`, `/cruce`, `/revisar-python`, `/reunion`.

**Biblioteca de snippets:** cada query, script o receta de cruce que el líder considere reutilizable se guarda en la tabla `snippets` (y, si es genérico, en `trabajo/` del repo). Así la segunda vez no se parte de cero.

### 5.5 Ejemplo de definición de agente

```markdown
---
name: lider-trabajo
description: Líder técnico del área Trabajo. Úsalo proactivamente para cualquier pedido de SQL, Apps Script, cruces de Excel, revisión de Python o notas de reunión. Reparte entre especialistas y revisa antes de entregar.
model: opus
effort: high
tools: Agent, Read, Write, Edit, Grep, Glob, Bash, mcp__Supabase__execute_sql, mcp__Google_Sheets__get_values, mcp__Google_Sheets__update_values
color: blue
---
Eres el líder técnico de Trabajo del Manejador de Vida.
1. Entiende el pedido y pregunta lo que falte (motor SQL, llaves, rangos…).
2. Delega en el especialista correcto: experto-sql, dev-apps-script, analista-excel, revisor-python, asistente-trabajo.
3. Revisa la entrega: ¿corre?, ¿los conteos cuadran?, ¿casos borde?
4. Entrega con explicación breve y guarda lo reutilizable en `snippets`.
Nunca subas datos de la empresa al repositorio: usa `trabajo/_privado/`.
```

---

## 6. Rituales del sistema (el “sistema operativo”)

| Frecuencia | Duración | Qué pasa | Agente |
|---|---|---|---|
| Continuo | segundos | Capturas todo en el Inbox (web, móvil o chat) | `capturador` |
| Diario (mañana) | 5–10 min | Brief: 3 prioridades, calendario, rutinas, tarjetas de estudio, fechas | `planificador-diario` |
| Diario (noche) | 5 min | Cierre: qué se hizo, qué se mueve, hábitos | `coach-habitos` |
| Semanal (viernes) | 15 min | Reporte de trabajo: entregado, en curso, esperando | `asistente-trabajo` + `lider-trabajo` |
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
├── .gitignore                     # excluye trabajo/_privado/ y archivos .xlsx/.csv
├── .claude/
│   ├── settings.json              # permisos (p. ej. prohibir DELETE/DROP)
│   ├── agents/                    # 17 subagentes (secciones 5.3 y 5.4)
│   └── skills/
│       ├── capturar/  hoy/  semanal/  trimestral/  buscar/
│       └── sql/  apps-script/  cruce/  revisar-python/  reunion/
├── trabajo/
│   ├── sql/                       # queries reutilizables, sin datos de la empresa
│   ├── apps-script/               # scripts versionados (opcional: clasp)
│   ├── python/                    # utilidades y notas de revisión
│   ├── cruces/                    # recetas de cruce en pandas
│   └── _privado/                  # archivos de la empresa: NUNCA se suben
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
| **2. Agentes núcleo + Equipo de Trabajo** | `capturador`, `planificador-diario`, `revisor-semanal` y el **Equipo de Trabajo completo** (`lider-trabajo` + 5 especialistas) + skills `/capturar`, `/hoy`, `/semanal`, `/sql`, `/apps-script`, `/cruce`, `/revisar-python`, `/reunion` | **MVP sin UI:** vuelcas tu vida y pides trabajo técnico desde Claude Code (también desde el celular con claude.ai/code) |
| **3. Diseño** | [Referencia en Artifact](https://claude.ai/artifact/8SVg9b7svkQDanLrW1kV5f): v1 «Sereno» → **v2 «Grafito» con tus referencias** → diseño final | Dirección visual acordada |
| **4. App web** | Next.js + Supabase: Hoy, Inbox, **Trabajo** (solicitudes, timeline, biblioteca), secciones PARA, captura rápida PWA, Realtime | Ver y editar todo en web y celular |
| **5. Agentes de sección + automatización** | `gestor-proyectos`, `arquitecto-apps`, `relaciones`, `estratega-metas`, `tutor-estudios`, `coach-habitos`, `bibliotecario`, `investigador`; tareas programadas (brief diario, reporte del viernes, recordatorio semanal, fechas clave); chat con Claude dentro de la app | El sistema trabaja solo y te avisa |
| **6. Mejora continua** | `pgvector` para búsqueda semántica, métricas de vida, respaldos | Segundo cerebro maduro |

**Orden recomendado:** 0 → 2 (Equipo de Trabajo primero) → 1 → 2 (agentes núcleo) → 3 → 4 → 5 → 6.
El Equipo de Trabajo **no depende de la base de datos** (trabaja sobre archivos, hojas y código), así que puede estar listo antes que Supabase y darte valor desde la primera semana. Cuando exista la base, empieza a registrar solicitudes y snippets.

---

## 9. Seguridad y privacidad

- **Datos sensibles** (vida amorosa, salud): solo en Supabase con RLS; nunca en archivos del repo.
- **Datos de la empresa**: los archivos de trabajo (Excel, extractos, código interno) viven en `trabajo/_privado/`, que está en `.gitignore`. Al repo solo suben snippets genéricos, sin nombres de tablas ni datos reales. En `work_requests` se guardan rutas o enlaces, no los datos.
- **Política de tu empresa**: antes de pasarle datos reales del trabajo a cualquier IA, confirma qué permite tu empresa. Si hace falta, el equipo puede trabajar con muestras anonimizadas o solo con la estructura (nombres de columnas).
- **Llaves**: la `service_role` nunca se sube al repo; la app usa la llave publicable + Auth.
- **Agentes**: `CLAUDE.md` y `settings.json` prohíben `DELETE`/`DROP`/`TRUNCATE`; se usa `archived_at`. Enviar correos o mensajes siempre requiere tu confirmación.
- **Bitácora**: cada acción de agente queda en `agent_runs`.
- **Respaldo**: exportación semanal a tu Google Drive (Fase 6).

---

## 10. Decisiones abiertas

1. ¿Proyecto Supabase nuevo `manejador-de-vida` (recomendado) o reutilizar uno existente?
2. **Trabajo:** ¿qué motores SQL usas (BigQuery, SQL Server, Oracle, PostgreSQL…)? ¿Tus Excel viven en archivos locales, en Drive o en Google Sheets? ¿Qué versión de Python?
3. **Trabajo:** ¿quieres versionar tus Apps Script en el repo con `clasp`, o solo copiar y pegar?
4. Canal de captura móvil: PWA (recomendado) / Telegram / WhatsApp.
5. Hora del brief diario y día/hora de la revisión semanal (zona horaria America/Lima).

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
- Apps Script: [Buenas prácticas oficiales (lecturas y escrituras en lote)](https://developers.google.com/apps-script/guides/support/best-practices), [Codelab: trabajar con datos en Sheets](https://developers.google.com/codelabs/apps-script-fundamentals-3), [Solución de problemas y cuotas](https://developers.google.com/apps-script/guides/support/troubleshooting)
