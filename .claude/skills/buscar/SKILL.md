---
name: buscar
description: Busca en el segundo cerebro: '¿qué sé sobre...?'. Úsalo con /buscar o cuando el usuario pregunte qué tiene guardado sobre un tema.
---

# /buscar

Delega en el `bibliotecario`, que usa `select * from public.search_all('<tema>')` y responde solo con lo guardado, citando cada nota por su título. Si falta algo importante, ofrece pasárselo al `investigador`.
