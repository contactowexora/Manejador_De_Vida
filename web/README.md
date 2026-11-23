# App web

Next.js 16 + Tailwind 4 con el diseño «Grafito». Lee y escribe en la misma base de Supabase que la app móvil y los agentes.

**Acceso sin correo ni contraseña:** la primera vez, el navegador muestra un código de 6 caracteres. Apruébalo en el celular (Ajustes → Dispositivos) o en Claude Code y queda conectado. Si borras los datos del navegador, se vuelve a pedir el código.

| Sección | Qué tiene |
|---|---|
| Hoy | Captura rápida, Las 3 de hoy, contadores, avance de la semana, hábitos, fechas que se acercan, trabajo en curso y proyectos sin avance |
| Inbox | Lo capturado sin procesar; archivar no borra |
| Trabajo | Nuevo pedido al equipo (SQL, fórmula, cruce, Apps Script, Python, correo, reunión), filtros por estado, entregable y revisión del líder, biblioteca de snippets |
| Reuniones | Reuniones de Granola procesadas: resumen, decisiones, acciones, preguntas abiertas y correo de seguimiento para copiar |
| Proyectos | Apps en construcción con su etapa y stack, y todos los proyectos con su avance |
| Relaciones | Fechas importantes, rituales (Gottman) y personas |
| Metas | Ciclo de 12 semanas y metas por horizonte |
| Buscar | Búsqueda en español en notas, snippets, tareas y reuniones |
| Dispositivos | Aparatos con acceso: aprobar uno nuevo con su código o quitar uno |

## Desarrollo

```bash
cd web
npm install
npm run dev
```

```bash
npm run typecheck
npm run build
```

Todo corre en el navegador. Cada pedido lleva la llave del navegador (`x-llave-dispositivo`) y la base solo responde si está autorizada. La llave de `src/lib/supabase.ts` es la publicable; la `service_role` nunca va aquí.

## Despliegue

Vercel con la carpeta raíz `web/`. Cada push a la rama principal del repo publica una versión nueva.
