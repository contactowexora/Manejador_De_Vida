---
name: capturar
description: Anota algo en el Inbox del Manejador de Vida y lo clasifica. Úsalo cuando el usuario escriba /capturar o diga 'anota', 'apunta' o 'recuérdame' seguido de algo.
---

# /capturar

1. Guarda el texto tal cual con `select public.capture('<texto>', 'claude');` (usa el conector de Supabase, project_id `fggzywyvbnbcgjqtjobs`).
2. Si son varias cosas (una por línea o separadas por «;»), guarda una captura por cada una.
3. Delega en el agente `capturador` para clasificarlas ahora mismo.
4. Responde con la tabla del capturador. Si algo es «hazla ya» (menos de 2 minutos), destácalo.
