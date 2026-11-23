# Registrar pedidos desde los chats de Claude (claude.ai y la app)

Los chats no tienen hooks como Claude Code, así que el registro lo hace Claude con el conector de Supabase siguiendo esta instrucción. Necesitas el conector de Supabase activo en claude.ai (ya lo tienes).

## Dónde pegarla

- **Para todos tus chats:** claude.ai → Ajustes → Perfil → «¿Qué preferencias personales debería tener en cuenta Claude?». Pégala debajo de «Siempre responder en español de Perú».
- **Solo para un tema:** crea un Proyecto en claude.ai (por ejemplo «Trabajo») y pégala en sus instrucciones.

La primera vez que Claude use el conector te pedirá permiso; elige «Permitir siempre» para que no vuelva a preguntar.

## Texto para pegar

```text
Mi segundo cerebro es el Manejador de Vida (Supabase, project_id fggzywyvbnbcgjqtjobs).
Cuando te haga un pedido con sustancia (trabajo, proyectos, estudios, ideas, decisiones; no saludos ni preguntas sueltas), al terminar tu respuesta regístralo con el conector de Supabase:
insert into public.pedidos_claude (origen, proyecto, texto, respuesta, estado, respondido_at)
values ('claude-chat', '<tema en 1 a 3 palabras>', '<mi pedido, máximo 500 caracteres>', '<resumen de tu respuesta, máximo 800 caracteres>', 'respondido', now());
Si de la conversación sale una tarea o un pendiente mío, guárdalo también: select public.capture('<la tarea>', 'claude');
No registres nada si mi mensaje empieza con #privado. Nunca guardes datos sensibles de la empresa: solo un resumen.
```

Lo registrado aparece en la web, sección **Claude**, junto con lo que viene de Claude Code.
