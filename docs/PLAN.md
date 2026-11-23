# Plan maestro — Manejador de Vida (Segundo Cerebro con agentes Claude)

> Estado: **v3.1** · Actualizado: 2026-11-23
>
> **Actualización del 23 nov**
> - Tu celular es **Android**: los widgets se diseñan primero para Android. No hace falta cuenta de Apple.
> - Tu Granola es el **plan gratuito**: se usa el conector, que trae las notas de los últimos 30 días sin transcripción, y copiar y pegar como respaldo.
> - Fórmulas: en español, con `;` por defecto y la versión con `,` cuando tu hoja la pida.
> - **Gofine** quedó registrado en Proyectos personales.
> - Los proyectos de tu PC se conectan al Manejador de Vida (`docs/PROYECTOS.md`).
> - La migración de seguridad sigue pendiente porque la confirmación de Supabase no te llegó.
>
> Fecha de la versión 3: 2026-11-19
> Objetivo: un solo lugar donde volcar trabajo, proyectos personales, proyectos de apps, vida amorosa, metas de largo plazo, estudios, salud y procesos regulares, con agentes de Claude que capturan, ordenan, planifican y revisan por ti.
>
> **Cambios en v3**
> - **Base de datos creada** en Supabase (proyecto `manejador-de-vida`), con 22 tablas, seguridad por filas y las 8 áreas iniciales (sección 2).
> - Trabajo con **SQL Server**, **fórmulas para tu Sheet de trabajo** (que no se puede conectar), **correos pegados** y un agente nuevo para **reuniones de Granola** (5.4 y 5.5).
> - **Apps Script se guarda en el repositorio** (5.6).
> - **App móvil con widgets** para iPhone y Android, como prioridad (sección 6).
> - Diseño: la dirección **v2 «Grafito»** queda elegida.
>
> **Cambios en v2:** Trabajo como área foco con equipo técnico propio. Finanzas personales queda fuera (se lleva en una app aparte).

---

## 1. Qué dice la investigación (y cómo lo aplicamos)

| Método | Idea clave | Cómo se traduce en el sistema |
|---|---|---|
| **CODE** (Tiago Forte) — Capturar, Organizar, Destilar, Expresar | Capturar solo lo que resuena; el valor está en *recuperar y reutilizar*, no en almacenar. | Un solo **Inbox**; un agente destila notas largas en resúmenes; búsqueda “¿qué sé sobre X?”. |
| **PARA** — Proyectos, Áreas, Recursos, Archivo | Organizar por *accionabilidad*. Proyecto = resultado + fecha. Área = responsabilidad continua. | Columna vertebral de la base: `projects`, `areas`, `notes` y `archived_at` en todo. |
| **GTD** (David Allen) | Separar *capturar* de *clarificar*. La **revisión semanal** (~60 min) es donde el sistema vive o muere. | Captura cruda (`captures`) → agente clasificador → tareas con “siguiente acción”. |
| **Rueda de la vida** | Calificar 1–10 cada área para ver desequilibrios. | Puntaje por área en cada revisión trimestral. |
| **12 Week Year / OKRs** | Ciclos de 12 semanas, pocas metas, puntaje semanal (≥85 %). | Visión → año → ciclo → proyectos → tareas, con puntaje automático. |
| **Gottman** (relaciones) | “6 horas a la semana”: rituales diarios, cita semanal y **State of the Union**. | Vida amorosa con rituales, fechas, ideas de citas y preparación del State of the Union. |
| **Aprendizaje basado en evidencia** | Práctica de recuperación + repetición espaciada. | Tarjetas con repaso espaciado (FSRS) generadas desde tus notas. |
| **Hábitos** | Pequeños, visibles y medidos. | `routines` + `habit_logs` para tus procesos regulares. |
| **Segundo cerebro con Claude Code** | `CLAUDE.md` como constitución, subagentes y skills estrechas. | Este repo + Supabase como memoria estructurada. |

**Principios:** captura en 1 paso desde cualquier lugar · todo pertenece a un Área · rituales antes que herramientas · los agentes proponen, tú decides (nada se borra ni se envía sin tu confirmación) · rápido o no sirve.

---

## 2. Base de datos: Supabase — **creada**

| Dato | Valor |
|---|---|
| Proyecto | `manejador-de-vida` (organización Wexora.Backends) |
| Ref | `fggzywyvbnbcgjqtjobs` · región `us-east-1` · Postgres 17 |
| URL de la API | `https://fggzywyvbnbcgjqtjobs.supabase.co` |
| Migraciones aplicadas | `core_schema`, `security_and_functions`, `seed_defaults` (en `supabase/migrations/`) |
| Pendiente | `supabase/pending/harden_owner_functions.sql`: corrige 2 avisos del revisor de seguridad. La aprobaste, pero Supabase pide una confirmación extra porque elimina una función, y esa confirmación no te ha llegado en dos intentos. Opciones: pegarla tú en el editor SQL de Supabase, o que la aplique en una versión que no borra nada (retira el permiso en lugar de eliminar la función) |
| Datos cargados | 8 áreas · configuración (Lima, SQL Server, fórmulas en español con `;`) · proyecto **Gofine** con su contexto |

**Por qué Supabase y no Google Sheets:** la API de Sheets permite 60 lecturas por minuto por usuario y se pone lenta con unos miles de filas. Además no tiene relaciones, tiempo real ni seguridad por filas. Google Sheets queda como herramienta de trabajo, no como base de datos.

**Dueño del sistema:** cuando crees tu usuario en Supabase Auth (al construir la app), se ejecuta una vez `select private.set_owner('<tu-uuid>');` desde Claude. Eso te asigna todas las filas que los agentes hayan creado antes. Después se desactiva el registro público.

**Ojo:** en el plan gratuito, un proyecto sin actividad por 7 días se pausa. El brief diario (fase 6) lo mantiene activo.

---

## 3. Arquitectura

```
  Tú (celular + widgets) ─┐        ┌─ Tú (web)
     App Expo             │        │   App Next.js en Vercel
     expo-widgets         ▼        ▼
                 ┌────────────────────────────┐
                 │  Supabase (Postgres)       │ ← fuente de verdad
                 │  tablas + funciones (RPC)  │   today_summary(), capture(), search_all()…
                 └─────────────▲──────────────┘
                               │ Supabase MCP
  ┌────────────────────────────┴───────────────────────────────┐
  │ Este repo: CLAUDE.md (Jefe de Gabinete, Opus)              │
  │  .claude/agents/ → 18 subagentes (7 en Trabajo)            │
  │  .claude/skills/ → /capturar /hoy /semanal /sql /formula…  │
  │  MCP: Supabase · Granola · Google Calendar · Drive         │
  └────────────────────────────────────────────────────────────┘
        │
  Tareas programadas (brief diario, reporte del viernes, revisión semanal)
```

- **Móvil (prioridad):** Expo (React Native + TypeScript) con `expo-widgets`, para iPhone y Android desde un solo código.
- **Web:** Next.js + Tailwind en Vercel.
- **Ambas** leen las mismas funciones de Supabase, así que comparten tipos y consultas.
- **Cerebro:** Claude Code en este repo. El orquestador corre con el modelo de la sesión y cada subagente declara el suyo.
- **Proyectos conectados** (detalle en `docs/PROYECTOS.md`). Cada proyecto conserva su repo y su `CLAUDE.md`. En la PC se conectan con cuatro piezas:
  - una memoria personal (`~/.claude/CLAUDE.md`);
  - la skill personal `/manejador`, que funciona desde cualquier carpeta;
  - el conector de Supabase del Manejador de Vida a nivel de usuario;
  - `additionalDirectories`, para que el Manejador de Vida lea las carpetas de los otros proyectos.
  En la nube, un proyecto solo se ve si está en GitHub.

---

## 4. Modelo de datos (aplicado)

Los identificadores van en inglés y los textos en español. Todas las tablas llevan `id`, `user_id`, `created_at`, `updated_at` y `archived_at` (archivar = borrado suave; no hay borrado desde la app).

| Grupo | Tablas |
|---|---|
| Configuración | `app_config` (zona horaria Lima, motor SQL Server, idioma y separador de fórmulas, `store_raw_work_content`) |
| PARA | `areas`, `cycles`, `goals`, `projects`, `app_projects`, `notes` (con búsqueda en español) |
| GTD | `captures`, `tasks` (`mit_on` = una de “Las 3 de hoy”; `meeting_id` y `email_id` para saber de dónde salió) |
| Trabajo | `work_requests` (sql, apps_script, excel_cross, excel_formula, python_review, email, meeting), `snippets`, `meetings`, `emails` |
| Vida | `routines`, `habit_logs`, `people`, `interactions`, `relationship_rituals`, `study_items`, `flashcards`, `reviews` |
| Bitácora | `agent_runs` |

**Funciones disponibles para la app, los widgets y los agentes:**

| Función | Qué hace |
|---|---|
| `capture(texto, fuente)` | Guarda algo en el Inbox |
| `today_summary(día)` | Devuelve “Las 3 de hoy”, Inbox, pendientes, solicitudes abiertas, tarjetas y hábitos. Alimenta Hoy y **los widgets** |
| `stalled_projects(días)` | Proyectos sin siguiente acción o sin movimiento (revisión semanal) |
| `search_all(texto)` | Búsqueda en español en notas, snippets, tareas y reuniones |

**Privacidad del trabajo:** con `store_raw_work_content = false` (valor por defecto), de los correos y las reuniones solo se guardan el resumen, las decisiones y las acciones. El texto completo y la transcripción no se guardan.

**Áreas iniciales:** Trabajo (foco) · Apps y producto · Proyectos personales · Vida amorosa · Familia y amigos · Salud y energía · Estudios · Crecimiento personal.

---

## 5. Agentes y modelos

### 5.1 Criterio de modelos

| Modelo | Alias | Precio API (entrada/salida por 1M tokens) | Úsalo para |
|---|---|---|---|
| **Claude Opus 5.5** | `opus` | $4 / $20 | Donde un error silencioso cuesta caro: liderar Trabajo, SQL, revisión de Python, revisiones, metas, arquitectura de apps |
| **Claude Sonnet 5.5** | `sonnet` | $2 / $10 | Uso diario con criterio: Excel/Sheets, Apps Script, correos, reuniones, planificación, relaciones, estudio, investigación |
| **Claude Haiku 5.5** | `haiku` | $0.10 / $0.50 | Alto volumen: clasificar capturas, registrar hábitos |

> En Claude Code con tu suscripción no pagas por token; los precios aplican solo a automatizaciones por API.

### 5.2 Orquestador — “Jefe de Gabinete”

Vive en `CLAUDE.md` con **Opus 5.5**. Recibe todo lo que le cuentas, delega en el agente correcto y nunca borra ni envía nada sin tu confirmación. Comandos: `/capturar`, `/hoy`, `/semanal`, `/trimestral`, `/buscar`.

### 5.3 Agentes por sección

| Sección | Agente | Modelo · effort | Qué hace |
|---|---|---|---|
| Inbox | `capturador` | Haiku · low | Clasifica cada captura (GTD) y manda lo técnico al equipo de Trabajo |
| Hoy | `planificador-diario` | Sonnet · medium | Arma el día con calendario y energía |
| Revisión semanal | `revisor-semanal` | Opus · high | Guía la revisión GTD y mide el ciclo |
| **Trabajo** | **Equipo de Trabajo** (7 agentes) | líder en Opus | Ver 5.4 |
| Proyectos personales | `gestor-proyectos` | Sonnet · medium | Resultado, fecha y siguiente acción |
| Apps | `arquitecto-apps` | Opus · high | De idea a lanzamiento |
| Vida amorosa | `relaciones` | Sonnet · medium | Rituales, fechas, citas, State of the Union |
| Metas | `estratega-metas` | Opus · high | Visión, ciclos de 12 semanas, rueda de la vida |
| Estudios | `tutor-estudios` | Sonnet · medium | Tarjetas y repaso espaciado |
| Salud y hábitos | `coach-habitos` | Haiku · low | Hábitos, rachas y procesos regulares |
| Conocimiento | `bibliotecario` | Sonnet · medium | Resume, etiqueta, responde “¿qué sé sobre…?” |
| Transversal | `investigador` | Sonnet · medium | Investiga en internet con fuentes |

Total: **18 agentes**. Opus 6 (+ el Jefe de Gabinete), Sonnet 10, Haiku 2.

### 5.4 Equipo de Trabajo (área foco)

```
Tú → Jefe de Gabinete (Opus) → lider-trabajo (Opus) → especialista → lider-trabajo revisa → tú
```

| Agente | Modelo · effort | Qué hace | Qué te entrega |
|---|---|---|---|
| `lider-trabajo` | **Opus · high** | Recibe todo lo técnico, pregunta lo que falta, reparte, revisa (pruebas, casos borde) y guarda lo reutilizable | La entrega revisada + qué probó |
| `experto-sql` | **Opus · high** | Queries en **T-SQL para SQL Server**: CTEs legibles, funciones de ventana, `NULLIF`/`ISNULL`, cuidado con duplicados por joins, fechas y planes de ejecución. No ejecuta contra tu base del trabajo: tú corres la query | Query + explicación + **query de validación** (conteos antes/después) |
| `revisor-python` | **Opus · high** | Errores de lógica, rendimiento (pandas vectorizado), seguridad (credenciales, SQL armado con texto) | Hallazgos priorizados con línea y cambio propuesto |
| `analista-excel` | Sonnet · medium | **Dos modos.** *Fórmula:* como tu Sheet de trabajo no se puede conectar, le describes pestañas y columnas y te devuelve la mejor fórmula lista para pegar (BUSCARX, INDICE/COINCIDIR, FILTRAR, QUERY, ARRAYFORMULA…), con alternativas. Va en español con `;` y, cuando hace falta, también la versión con `,`. En Google Sheets el separador depende de la configuración regional de cada archivo (Archivo › Configuración › Configuración regional), por eso a veces cambia entre tus hojas. *Cruce:* con tus archivos locales normaliza llaves, detecta duplicados y cruza con pandas | Fórmula + por qué + alternativa, o `.xlsx` con resumen: coinciden / solo en A / solo en B / duplicados |
| `dev-apps-script` | Sonnet · high | Scripts con lecturas y escrituras en lote, disparadores, `LockService`/`PropertiesService`. Los guarda en el repo (5.6) | Código + pasos para pegarlo + permisos que pedirá |
| `asistente-trabajo` | Sonnet · medium | **Correos pegados:** resumen, acciones, “esperando” y borrador de respuesta. También el reporte del viernes y los horarios (puede reutilizar tu skill de programación semanal) | Acciones en Supabase + borrador listo para copiar |
| `secretario-reuniones` | Sonnet · medium | **Reuniones de Granola** (5.5): resumen, decisiones, acciones tuyas y de otros, preguntas abiertas y correo de seguimiento. Convierte tus acciones en solicitudes para el equipo | Resumen + acciones creadas + correo de seguimiento |

**Por qué este reparto:** SQL y revisión de Python fallan en silencio y caro, por eso van en Opus. Lo demás se verifica al ejecutarse y además lo revisa el líder en Opus. Para cambiar un agente a Opus basta editar su línea `model:`.

**Comandos de Trabajo:** `/sql`, `/formula`, `/cruce`, `/apps-script`, `/revisar-python`, `/correo`, `/reunion`.

### 5.5 Reuniones con Granola

| Vía | Cómo funciona | Cuándo usarla |
|---|---|---|
| **1. Conector de Granola en Claude** (la que usarás) | Conector oficial (MCP) lanzado en febrero de 2026. Con tu **plan gratuito** Claude lista tus reuniones y lee las notas de los **últimos 30 días**, sin transcripción. Alcanza para el resumen, las decisiones y las acciones, que es lo que se guarda | Procesa cada reunión antes de que pasen 30 días; lo ideal es el mismo día |
| **2. API de Granola** | Sincronización automática hacia `meetings` | No disponible en tu plan (requiere Business o Enterprise) |
| **3. Copiar y pegar** | Copias las notas en Granola y las pegas en Reuniones o con `/reunion` | Siempre disponible, aunque tu empresa bloquee todo lo demás |

**Lo que hace el secretario con cada reunión:**
1. Resumen.
2. Decisiones.
3. Tus acciones, que se convierten en tareas o solicitudes al equipo de Trabajo.
4. Acciones de otros, que pasan a la lista “esperando”.
5. Preguntas abiertas.
6. Correo de seguimiento listo para copiar.

La transcripción completa no se guarda salvo que lo actives.

### 5.6 Apps Script en el repositorio — **sí, conviene**

Como tu cuenta de Google del trabajo no permite conectar herramientas externas, no se puede usar `clasp` para sincronizar. Igual vale la pena guardarlos en el repo:
- **Historial:** si algo se rompe, vuelves a la versión anterior.
- **Contexto para el agente:** lee la versión vigente antes de corregir o extender, en vez de empezar de cero.
- **Reutilización:** lo que sirve se vuelve snippet.

**Cómo:** `trabajo/apps-script/<nombre>/Code.gs` + `README.md` (qué hace, en qué hoja, disparadores, permisos y cómo pegarlo). Los IDs de hojas, correos y nombres internos van como constantes `CONFIG` al inicio del archivo, con valores de ejemplo; los reales los pones solo en tu editor de Apps Script. El repo es privado, pero confirma que tu empresa permite guardar ese código fuera de sus sistemas.

### 5.7 Ejemplo de definición de agente

```markdown
---
name: lider-trabajo
description: Líder técnico del área Trabajo. Úsalo proactivamente para cualquier pedido de SQL Server, fórmulas o cruces de Excel/Sheets, Apps Script, revisión de Python, correos o reuniones. Reparte entre especialistas y revisa antes de entregar.
model: opus
effort: high
tools: Agent, Read, Write, Edit, Grep, Glob, Bash, mcp__Supabase__execute_sql
color: blue
---
Eres el líder técnico de Trabajo del Manejador de Vida.
1. Entiende el pedido y pregunta lo que falte (tablas, llaves, pestañas, idioma de fórmulas…).
2. Delega: experto-sql, analista-excel, dev-apps-script, revisor-python, asistente-trabajo, secretario-reuniones.
3. Revisa la entrega: ¿corre?, ¿los conteos cuadran?, ¿casos borde?
4. Entrega con explicación breve; guarda lo reutilizable en `snippets` y los Apps Script en `trabajo/apps-script/`.
Nunca subas datos de la empresa al repositorio: usa `trabajo/_privado/`.
```

---

## 6. App móvil y widgets (prioridad · **Android**)

**Tecnología:** Expo (React Native) con [`expo-widgets`](https://docs.expo.dev/versions/latest/sdk/widgets/) (estable desde el SDK 56). En Android los widgets se dibujan con Jetpack Compose y se escriben en TypeScript, sin código nativo. Es el mismo stack que ya usas en Gofine (Expo + EAS), así que reutilizas lo aprendido.

**Construido** (código en `mobile/`, detalle en `mobile/README.md`):

| Widget (Android) | Tamaño | Qué muestra / hace |
|---|---|---|
| **Las 3 de hoy** | 4×2 | Tus prioridades; **las marcas como hechas desde el widget** |
| **Semana y hábito** | 2×2 | Anillo con la ejecución de la semana; un toque registra el hábito del día |
| **Trabajo en curso** | 4×2 | Los 3 pedidos abiertos más recientes con su estado |
| **Cuenta regresiva** | 2×2 | La fecha que eliges en la app: aniversario, cumpleaños o una entrega |
| **Capturar algo** | Notificación fija | La tocas y abre la app directo en la captura, para escribir o dictar |
| **Bloque de foco** | Notificación fija | Hasta qué hora dura el bloque, con botón «Terminar» |

Cambios frente al diseño, por límites reales de `expo-widgets` en Android:
- **Captura rápida pasó a ser una notificación fija:** en Android un widget de `expo-widgets` no puede abrir la app (sus botones solo envían eventos). La notificación sí puede.
- **«Ahora y siguiente» queda para después:** necesita los bloques del calendario, que llegan con el conector de Google Calendar.
- El bloque de foco tiene «Terminar», pero no «Pausar»: la notificación no tiene temporizador propio.

En Android no hay widgets en la pantalla de bloqueo. La fecha de la cuenta regresiva se elige dentro de la app, porque los widgets configurables desde la pantalla de inicio son solo de iOS.

**Cómo se mueven los datos:**
1. La app llama a `widget_data()` (resumen del día, semana, trabajo y fechas en una sola llamada) y repinta los widgets.
2. Lo que tocas en un widget cambia al instante en el widget y queda guardado en el teléfono.
3. La app lo sube a Supabase al abrirse, al volver a primer plano, al tocar un widget con la app abierta y con una tarea en segundo plano cada ~30 minutos (Android decide el momento exacto). Para leerlo, la app usa un módulo nativo propio (`mobile/modules/widget-store`).

**Requisitos:**
- Development build: no funciona en Expo Go.
- Builds con EAS (el conector de Expo ya está en tu cuenta).
- Para usarla tú basta un APK. No hace falta Google Play ni cuenta de Apple.

---

## 7. Rituales del sistema

| Frecuencia | Duración | Qué pasa | Agente |
|---|---|---|---|
| Continuo | segundos | Capturas en el Inbox (widget, app, chat) | `capturador` |
| Diario (mañana) | 5–10 min | Brief: 3 prioridades, calendario, rutinas, fechas | `planificador-diario` |
| Después de cada reunión | 2 min | Resumen, acciones y seguimiento | `secretario-reuniones` |
| Diario (noche) | 5 min | Cierre y hábitos | `coach-habitos` |
| Semanal (viernes) | 15 min | Reporte de trabajo: entregado, en curso, esperando | `asistente-trabajo` + `lider-trabajo` |
| Semanal (domingo) | ~60 min | Revisión GTD + puntaje del ciclo + State of the Union | `revisor-semanal` (+ `relaciones`) |
| Trimestral | ~2 h | Rueda de la vida, cierre de ciclo, nuevas metas | `estratega-metas` |

---

## 8. Estructura del repositorio

```
Manejador_De_Vida/
├── CLAUDE.md                      # constitución: reglas, dónde está todo, proyectos conectados (creado)
├── README.md
├── setup/pc/                      # plantillas para conectar tus proyectos en la PC (skill /manejador, memoria, carpetas)
├── .gitignore                     # excluye trabajo/_privado/, .env y archivos de datos
├── .claude/
│   ├── settings.json              # permisos (prohibir DELETE/DROP)
│   ├── agents/                    # 18 subagentes
│   └── skills/                    # /capturar /hoy /semanal /sql /formula /cruce /apps-script /revisar-python /correo /reunion
├── supabase/
│   └── migrations/                # esquema aplicado (mismas versiones que en Supabase)
├── trabajo/
│   ├── sql/                       # queries T-SQL reutilizables, sin datos reales
│   ├── formulas/                  # fórmulas de Excel/Sheets reutilizables
│   ├── apps-script/<nombre>/      # Code.gs + README.md por script
│   ├── python/                    # utilidades y notas de revisión
│   └── _privado/                  # archivos de la empresa: NUNCA se suben
├── mobile/                        # app Expo + widgets
├── web/                           # app Next.js
└── docs/
    ├── PLAN.md                    # este documento
    └── PROYECTOS.md               # registro de proyectos y cómo conectarlos
```

---

## 9. Fases

| Fase | Entregable | Estado |
|---|---|---|
| **0. Fundaciones** | `CLAUDE.md`, proyectos conectados (`docs/PROYECTOS.md`, `setup/pc/`), `.claude/settings.json`, plantillas de rituales | **Hecha** |
| **1. Base de datos** | Proyecto Supabase, esquema, seguridad por filas, funciones, áreas, Gofine registrado, dueño automático, `widget_data()` | **Hecha** |
| **2. Agentes núcleo + equipo de Trabajo** | Los 18 agentes (`.claude/agents/`) y 12 comandos (`.claude/skills/`) | **Hecha** |
| **3. Diseño** | [Referencia en Artifact](https://claude.ai/artifact/8SVg9b7svkQDanLrW1kV5f): v2 «Grafito», 10 pantallas incluidos los widgets | **Hecha** |
| **4. App móvil y widgets (Android)** | Expo SDK 58: Hoy, Inbox, Trabajo, Ajustes, 4 widgets y 2 notificaciones fijas (`mobile/`) | **Hecha** (instalación: `mobile/README.md`) |
| **5. App web** | Next.js en Vercel: Hoy, Inbox, Trabajo, Reuniones, Proyectos, Relaciones, Metas y Buscar (`web/`) | **Hecha** · https://manejador-de-vida.vercel.app |
| **6. Automatización** | Tareas programadas: brief diario (lun–vie 6:48), reporte del viernes (16:42) y preparación de la revisión semanal (dom 17:44), hora de Lima | **Creadas** · falta darles el conector de Supabase |
| **7. Mejora continua** | «Ahora y siguiente» con Google Calendar, búsqueda semántica, métricas de vida, respaldos | Pendiente |

---

## 10. Seguridad y privacidad

- **Datos de la empresa:** archivos en `trabajo/_privado/` (excluido de git). En Supabase solo se guardan rutas, resúmenes y acciones. El texto completo de correos y reuniones, únicamente si activas `store_raw_work_content`.
- **Política de tu empresa:** antes de pasar datos reales del trabajo a una IA, a Granola o a este repositorio, confirma qué permite tu empresa. El equipo puede trabajar con muestras anonimizadas o solo con nombres de columnas.
- **Supabase:**
  - Seguridad por filas en todas las tablas.
  - El rol anónimo no tiene acceso.
  - No hay borrado desde la app: se archiva.
  - **Sin correo ni contraseña:** cada aparato tiene su propia llave y las políticas solo responden a llaves autorizadas. El celular se autoriza solo la primera vez; los demás aparatos, con un código de 6 caracteres aprobado desde uno ya autorizado o desde Claude Code.
  - La llave `service_role` nunca va al repo; la app y la web usan la llave publicable + la llave del aparato.
- **Agentes:** `CLAUDE.md` y `settings.json` prohíben `DELETE`, `DROP` y `TRUNCATE`. Enviar correos o mensajes siempre requiere tu confirmación. Cada acción queda en `agent_runs`.

---

## 11. Decisiones abiertas

Resueltas: celular **Android** · Granola **plan gratuito** · fórmulas **en español, con `;` y a veces `,`** · migración de seguridad **aplicada** · horarios de las automatizaciones **definidos** (se cambian en claude.ai/code → tareas programadas).

1. **Gofine en GitHub:** ¿lo subimos a un repositorio privado para que también lo vean las sesiones en la nube y el celular?
2. **Granola y tu empresa:** confirma que puedes conectar el conector de Granola a Claude. Si no, queda copiar y pegar.

---

## Fuentes

- Building a Second Brain / PARA / CODE: [mmapped.blog](https://mmapped.blog/posts/16-building-a-second-brain), [Forte Labs — Second Brain con IA](https://optin.fortelabs.co/posts/how-my-second-brain-evolved-with-ai-and-yours-can-too)
- GTD: [FacileThings — Reflect](https://facilethings.com/blog/en/the-reflect-stage-of-gtd-explained), [Asian Efficiency — Weekly Review](https://www.asianefficiency.com/productivity/gtd-weekly-review/)
- Segundo cerebro con Claude Code: [Kenneth Reitz](https://kennethreitz.org/essays/2026-03-06-obsidian_vaults_and_claude_code.pdf), [Subagentes de Claude Code](https://code.claude.com/docs/en/sub-agents)
- Rueda de la vida y 12 Week Year: [Quenza](https://quenza.com/blog/wheel-of-life-diagram/), [Asian Efficiency — 12 Week Year](https://www.asianefficiency.com/productivity/revisiting-the-12-week-year/)
- Gottman: [State of the Union](https://www.gottman.com/blog/state-of-the-union-meeting/), [6 horas a la semana — CU Anschutz](https://news.cuanschutz.edu/news-stories/how-six-hours-a-week-can-build-a-healthy-loving-relationship)
- Aprendizaje: [Nature Reviews Psychology 2022 (PDF)](https://www.teachertoolkit.co.uk/wp-content/uploads/2022/10/s44159-022-00089-1.pdf)
- Base de datos: [Límites de la API de Google Sheets](https://developers.google.com/sheets/api/limits)
- Apps Script: [Buenas prácticas oficiales](https://developers.google.com/apps-script/guides/support/best-practices), [Codelab: datos en Sheets](https://developers.google.com/codelabs/apps-script-fundamentals-3)
- Granola: [Conector para Claude (blog de Granola)](https://www.granola.ai/blog/granola-mcp-claude-chatgpt-cursor), [Ayuda: MCP de Granola](https://docs.granola.ai/help-center/sharing/integrations/mcp), [Granola en el directorio de conectores de Claude](https://claude.com/connectors/granola), [Granola MCP vs API](https://www.scalekit.com/blog/granola-mcp-vs-api)
- Widgets: [Documentación de expo-widgets](https://docs.expo.dev/versions/latest/sdk/widgets/), [Widgets y Live Activities estables en Expo SDK 56](https://expo.dev/blog/ios-widgets-and-live-activities-in-expo)
