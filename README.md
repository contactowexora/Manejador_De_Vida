# Manejador de Vida

Organizador de vida personal y **segundo cerebro** conectado a agentes de Claude.

- Trabajo (área foco), proyectos personales, proyectos de apps, vida amorosa, metas de largo plazo, estudios, salud y procesos regulares en un solo lugar.
- Equipo técnico de Trabajo: líder en Opus + especialistas en SQL Server, Excel/Sheets, Apps Script, revisión de Python, correos y reuniones de Granola.
- Base de datos: Supabase (`manejador-de-vida`, ver `supabase/`). Agentes: Claude Code (18 en total).
- App móvil con widgets (Expo) y app web (Next.js).
- Basado en PARA + CODE, GTD, ciclos de 12 semanas, rueda de la vida y rituales de Gottman.

📄 Plan completo: [`docs/PLAN.md`](docs/PLAN.md) · 🎨 Diseño: [referencia en Artifact](https://claude.ai/artifact/8SVg9b7svkQDanLrW1kV5f) · 🌐 Web: https://manejador-de-vida.vercel.app

## Primeros pasos

1. **Instala la app en tu Android** (`mobile/README.md`) y **crea tu cuenta** desde ella: la primera cuenta queda como dueña de todo.
2. **Cierra el registro**: en Supabase, Authentication → Sign In / Providers → desactiva «Allow new users to sign up».
3. **Agrega los widgets**: mantén presionada la pantalla de inicio → Widgets → Manejador de Vida.
4. **Entra a la web** con la misma cuenta.
5. **Trabaja con los agentes** abriendo Claude Code en este repo: `/capturar`, `/hoy`, `/sql`, `/formula`, `/cruce`, `/apps-script`, `/revisar-python`, `/correo`, `/reunion`, `/semanal`, `/trimestral`, `/buscar`.

| Carpeta | Qué hay |
|---|---|
| `.claude/agents/` | 18 agentes (líder de Trabajo en Opus) |
| `.claude/skills/` | 12 comandos |
| `mobile/` | App Android con 4 widgets y 2 notificaciones fijas |
| `web/` | App web (Next.js en Vercel) |
| `supabase/` | Migraciones de la base |
| `trabajo/` | SQL, fórmulas, Apps Script y Python reutilizables (sin datos de la empresa) |
| `plantillas/` | Revisión semanal, State of the Union y PRD de apps |
| `setup/pc/` | Cómo conectar tus otros proyectos en la PC y el registro automático de pedidos |
| `setup/claude-ai/` | Instrucción para que los chats de Claude también registren tus pedidos |
| `.claude/hooks/` | Puente con Claude: registra cada pedido y su respuesta en tu segundo cerebro |
