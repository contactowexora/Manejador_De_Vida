# Proyectos conectados al Manejador de Vida

El Manejador de Vida es el **centro**: sabe qué proyectos tienes, dónde vive su código, en qué etapa van y qué sigue. Cada proyecto conserva su propio repositorio y su propio `CLAUDE.md`.

## Registro

| Proyecto | Área | Dónde vive el código | Base de datos | Etapa | Cómo trabajas en él |
|---|---|---|---|---|---|
| **Manejador de Vida** | Apps y producto | GitHub privado `contactowexora/Manejador_De_Vida` | Supabase `manejador-de-vida` (`fggzywyvbnbcgjqtjobs`) | MVP | Claude Code en la nube y en la PC |
| **Gofine** (finanzas personales) | Proyectos personales | Solo en la PC: `C:\Users\elias\OneDrive\Wexora\Finance\` | Supabase `gofine` (`rxuvqvtiuanwfzkuvssy`) | Beta (Google Play en preparación) | Claude Code en VS Code |

La misma información vive en Supabase (`projects` + `app_projects`): `prd_md` guarda el contexto resumido y `metrics` la ruta local, la base de datos y las plataformas.

> El Manejador de Vida guarda **contexto**, nunca datos reales de tus otras apps. De Gofine sabe qué módulos tiene y qué falta, pero no lee tus transacciones.

## Cómo conectarlos

### En tu PC (recomendado)

Claude Code en tu PC puede abrir cualquier carpeta, así que ahí todo se conecta con cuatro piezas:

| Pieza | Dónde | Para qué |
|---|---|---|
| Memoria personal | `C:\Users\elias\.claude\CLAUDE.md` | Se carga en **todos** tus proyectos: idioma, quién eres y dónde está tu segundo cerebro |
| Skill `/manejador` | `C:\Users\elias\.claude\skills\manejador\SKILL.md` | Desde **cualquier** proyecto: anotar en el Inbox, ver tu día, registrar avance y actualizar el contexto del proyecto |
| Conector `manejador` | `claude mcp add --scope user …` | Da acceso a la base del Manejador de Vida desde cualquier carpeta |
| Carpetas adicionales | `.claude/settings.local.json` del Manejador de Vida | Al abrir el Manejador de Vida, Claude también puede leer Gofine y tus otros proyectos |

Las plantillas están en `setup/pc/`. Pasos en PowerShell:

1. Clona el Manejador de Vida junto a tus otros proyectos:

   ```powershell
   git clone -b claude/peaceful-hawking-991tze https://github.com/contactowexora/Manejador_De_Vida "$env:USERPROFILE\OneDrive\Wexora\Manejador_De_Vida"
   ```

2. Instala la skill y suma la memoria personal. Si ya tienes un `CLAUDE.md` personal, el texto se agrega al final, no lo reemplaza:

   ```powershell
   cd "$env:USERPROFILE\OneDrive\Wexora\Manejador_De_Vida"
   New-Item -ItemType Directory -Force "$env:USERPROFILE\.claude\skills\manejador" | Out-Null
   Copy-Item "setup\pc\skills\manejador\SKILL.md" "$env:USERPROFILE\.claude\skills\manejador\SKILL.md"
   Get-Content "setup\pc\CLAUDE.md" | Add-Content "$env:USERPROFILE\.claude\CLAUDE.md"
   ```

3. Agrega el conector de la base del Manejador de Vida para todos tus proyectos. Después, dentro de Claude Code, abre `/mcp` e inicia sesión con tu cuenta de Supabase:

   ```powershell
   claude mcp add --scope user --transport http manejador "https://mcp.supabase.com/mcp?project_ref=fggzywyvbnbcgjqtjobs"
   ```

4. Deja que el Manejador de Vida vea tus otros proyectos. Este archivo no se sube a GitHub porque las rutas son de tu PC:

   ```powershell
   Copy-Item "setup\pc\settings.local.json.ejemplo" ".claude\settings.local.json"
   ```

5. Activa el **registro automático de pedidos** en todos tus proyectos: cada cosa que le pidas a Claude Code queda en tu segundo cerebro al instante, con un resumen de la respuesta. El instalador genera un token **solo en tu PC** (nunca pasa por el chat) y pide acceso:

   ```powershell
   node setup\pc\instalar-puente.mjs
   ```

   Luego entra a la web → **Claude** → Conexiones y toca **Aprobar**. Desde ahí lo ves todo en esa misma sección. Empieza un pedido con `#privado` para que no se guarde.

Con eso:
- **Desde el Manejador de Vida:** «revisa cómo va Gofine» lee su código en `Finance\` y actualiza su contexto y sus siguientes acciones.
- **Desde Gofine o cualquier proyecto:** `/manejador registra lo que avanzamos` deja el avance en tu segundo cerebro, y aparece en Hoy, en Proyectos y en tus widgets.
- **Proyecto nuevo:** agrega su ruta a `.claude/settings.local.json` y pide `/manejador registra este proyecto`.

### En la nube y en el celular (claude.ai/code)

Una sesión en la nube solo ve repositorios de GitHub. Para que vea Gofine tienes dos caminos:
1. **Subir Gofine a un repositorio privado de GitHub** (recomendado). Después cualquier sesión, incluida esta, lo puede adjuntar. Revisa antes que `.env` y las llaves estén en su `.gitignore`.
2. **Compartir la carpeta con Control remoto:** en la app de escritorio de Claude, Ajustes → Claude Code → Control remoto. Una sesión en la nube puede usar solo una carpeta a la vez, y esta función todavía no está disponible para todas las cuentas.

Aunque no hagas ninguno de los dos, el contexto resumido de Gofine ya está en Supabase, así que desde aquí sé de qué se trata y qué falta.

## Puente con Claude: registro automático de pedidos

| Dónde le pides algo a Claude | Cómo se registra | Cuándo |
|---|---|---|
| Claude Code en la nube, en este repo | Hooks de `.claude/settings.json`. El token de tu PC se guarda una vez como secreto de red del entorno «Manejador_De_Vida» (menú del entorno en la barra de la sesión → Editar → Network secrets: host `fggzywyvbnbcgjqtjobs.supabase.co`, encabezado `x-manejador-token`, sin prefijo), o pídele a Claude que te abra el formulario seguro | Al instante |
| Claude Code en tu PC, en **cualquier** proyecto | Hooks globales que instala `setup/pc/instalar-puente.mjs` | Al instante |
| Chats de claude.ai y la app de Claude | Claude usa el conector de Supabase siguiendo `setup/claude-ai/instrucciones.md` | Al terminar cada respuesta |

- **Qué se guarda** (tabla `pedidos_claude`): el pedido (máximo 500 caracteres), un resumen de la respuesta (máximo 800), el proyecto, el origen y la hora.
- **Al revés también:** cada vez que abres Claude Code en este repo, Claude recibe al inicio el Inbox pendiente, Las 3 de hoy y los pedidos de trabajo abiertos, incluidos los que hiciste desde el celular.
- **Privacidad:** empieza con `#privado` lo que no quieras guardar. El token solo sirve para registrar pedidos y leer ese resumen. Cada equipo nuevo queda pendiente hasta que lo apruebas en la web, y desde ahí mismo lo revocas si lo pierdes.
- **Usa tu plan de Claude:** nada de esto consume una API aparte. Las sesiones y las tareas programadas usan tu suscripción.
