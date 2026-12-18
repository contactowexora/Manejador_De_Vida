# Plan: CRM de Coordinación en tu Google personal, versión rápida

Estado: **plan aprobado el 18/12/2026.** Todavía no se creó nada en Google. Las decisiones están en la sección 7 y el traspaso a la sesión local, en `TRASPASO.md`.
Base revisada: paquete v93 (11 archivos `.gs`, 2 HTML, la documentación de v1 a v93 y las 23 suites de pruebas).

## En corto

Tus datos son pocos: unos 200 agentes, 12 líderes y una fila por agente y mes. **El CRM no es lento por la cantidad de datos, sino por cómo viajan.** Cada pantalla espera al servidor de Apps Script, las cachés vencen a los pocos minutos, el libro carga hojas ajenas y fórmulas volátiles, y la página espera una librería que viene de un sitio que no es de Google. El plan ataca esas causas sin salir de Google: el CRM se queda en Apps Script y Sheets, y cambia la arquitectura por dentro.

---

## 1. Qué revisé

- **El paquete v93 completo.** Las 23 suites de pruebas corren aquí sin cambios: **23 de 23, 647 comprobaciones, 0 fallas.** Ese banco de pruebas es la red de seguridad de todo el cambio.
- **Tu Drive.** El conector de Drive solo ve 4 archivos tuyos. No encuentra tu sheet personal ni la carpeta de programación, así que necesito sus enlaces.
- **El navegador.** La sesión en la nube no tenía navegador. Se decidió seguir en una **sesión local de Claude Code en tu PC**, que trae el navegador integrado de la app de escritorio y una terminal. Desde ahí Claude maneja todo: crea los libros, crea y publica el Apps Script con `clasp` y prueba el CRM en el navegador. Tú solo inicias sesión en Google y das los permisos (ver `TRASPASO.md`).

---

## 2. Por qué es lento hoy, de mayor a menor impacto

| # | Causa | Dónde está | Efecto |
|---|---|---|---|
| 1 | **Cada pantalla es un viaje a Apps Script** (`google.script.run`), y cada viaje tarda entre 1 y 2 s como mínimo. La caché del navegador dura 2 minutos y solo vive en memoria. | `Index.html` (`api()`, `FRESCO=120000`, línea 927) | Al recargar la página, todo empieza de cero. Volver a una pantalla después de 2 minutos es otro viaje. |
| 2 | **Las cachés del servidor duran poco y tienen tope.** Duran de 5 a 10 minutos, y una respuesta que comprimida pasa de 95 KB **no se guarda nunca**, sin dar aviso. | `Codigo.gs:826` (`cacheEscribir_`), `Codigo.gs:863` (`conCacheComun_`) | Las pantallas pesadas, como la rejilla del mes, se recalculan siempre. El tiempo es corto porque una edición a mano en el Sheets no le avisa al CRM. |
| 3 | **La programación se lee de Drive en vivo.** Cuando la caché está fría, `archivosProgra_` abre cada archivo de la carpeta con `openById` solo para saber de qué semana es. | `Horarios.gs:171` y `Horarios.gs:224` | Cada archivo cuesta de 1 a 3 s. Pasa cada 10 minutos, dentro de la petición de algún líder. |
| 4 | **Un solo libro para todo.** Según el diagnóstico del propio CRM, el 64 % del archivo son hojas ajenas. Además hay 204 `=TODAY()` volátiles, `QUERY` sobre columnas enteras y fórmulas de matriz en DOTACION. ASISTENCIA guarda todos los meses en una hoja de 101 columnas. | Documentación, sección «Lo que hace lento al Sheets» | Cada lectura y cada guardado pagan el recálculo del libro entero, y para ver un mes se lee la hoja completa. |
| 5 | **Librería de Excel desde `cdnjs.cloudflare.com`**, que bloquea la carga en el `<head>`. | `Index.html:7` | Son casi 1 MB de un dominio que no es de Google. Se descargan en cada apertura, antes de pintar nada, para una función que se usa una vez por semana. Si el filtro de la empresa la frena, la página espera hasta que falle. |
| 6 | **Los guardados hacen cola.** Usan el candado del documento y, ya dentro del candado, vuelven a leer todo. | `Mantenimiento.gs:397` (`conBloqueo_` → `refrescar_`) | A las 8 a. m., con 12 líderes marcando, cada uno espera los guardados de los demás. |
| 7 | **Mucho peso.** Son 494 KB de HTML, JS y CSS, más 495 KB de `.gs`, y cerca de la mitad del servidor son comentarios. | Medido aquí | Todo eso se procesa en cada apertura y en cada ejecución. |

> **Hallazgo aparte, importante porque lo van a usar los líderes.** Un web app de una cuenta personal (@gmail) que se ejecuta «como yo» no recibe el correo de quien entra. En ese caso el código usa `getEffectiveUser()` (`Codigo.gs:352`), que es tu correo. **Todos entrarían como tú, con rol ADMIN.** La sección 4.5 lo resuelve.

---

## 3. La restricción de «solo enlaces de Google»

- **Se puede usar:** `script.google.com` y su iframe en `googleusercontent.com`, que es por donde ya funciona hoy el CRM en tu empresa. También `docs.google.com`, `sheets.googleapis.com` y las fuentes de `fonts.googleapis.com` y `fonts.gstatic.com`.
- **Queda descartado:** AppSheet (`appsheet.com`), Firebase Hosting (`web.app`), Vercel y Supabase, porque no son dominios de Google. Looker Studio solo sirve para reportes de lectura, no para marcar asistencia; queda como opción para más adelante.
- **Se elimina:** `cdnjs.cloudflare.com`.

**Conclusión:** el CRM se queda en Apps Script con Google Sheets.

---

## 4. Arquitectura propuesta

Principio: **la pantalla nunca espera al Sheets.**

```
Navegador ──► 1. caché propia del navegador (pinta al instante)
   │
   └─► Apps Script ──► 2. vistas ya calculadas, en caché por versión
                          │
                          └─► 3. Sheets divididos por módulo (solo valores)
                                  ▲
       Activadores (cada 10 min) ─┘  sincronizan Drive y calientan la caché
```

### 4.1 Los libros: se dividen según quién escribe y cada cuánto

| Libro | Pestañas | Quién escribe | Frecuencia | Por qué va aparte |
|---|---|---|---|---|
| **CRM · Base** (tu sheet personal) | DOTACION, DOTACION_BAJAS, BAJAS_LOG, USUARIOS, CONFIG, PARAM_SERVICIO | Altas, bajas y administración | Pocas veces al día | Casi todo lo lee, así que tiene que ser chico y no llevar fórmulas. |
| **CRM · Asistencia 2026** | **Una pestaña por mes** (`2026-12`, `2027-01`…), ASIS_RANGO y ASIS_SIN_MARCAJE | Líderes | Toda la mañana | Es lo que más se escribe. Aparte, una marca no recalcula ni bloquea lo demás. Con una pestaña por mes se lee solo el mes que se mira, y no hace falta purgar: el año siguiente es otro libro. |
| **CRM · Vacaciones** | VACACIONES | Líderes y coordinación | Semanal | Es un módulo independiente y su pantalla no necesita la asistencia. |
| **CRM · Horarios** | HORARIOS_SEMANA (WFM), PROGRAMACION (copiada de Drive), HORARIOS_ESPECIALES, JORNADAS_EXTENDIDAS y GESTION_DIA | Cargas de WFM y el sincronizador | Semanal y diaria | Separa las cargas pesadas. |
| **CRM · Auditoría 2026** | AUDITORIA | El CRM | En cada guardado | Crece sin parar y nadie la lee en el día a día. |
| *(Opcional)* **CRM · Reportes** | Lo que quieras con fórmulas, `QUERY` o tablas dinámicas | Tú | — | Las fórmulas viven aquí y leen con `IMPORTRANGE`. Nunca van en los libros de datos. |

**Reglas para todos los libros de datos:**
- Solo valores, cero fórmulas. Antigüedad, modalidad, días y condición los calcula el script cuando escribe.
- Fechas como texto ISO y horas como `HH:MM` en columnas con formato de texto.
- Se eliminan las filas y columnas sobrantes, y los encabezados quedan fijos.

**¿Por qué no dividir más?** Cada libro adicional es una petición más cuando una pantalla cruza datos. Con cinco libros se separa lo que se escribe de forma distinta sin multiplicar los viajes. Cuando una pantalla necesita dos libros, los pide en paralelo.

### 4.2 Servidor (Apps Script)

1. **Una capa de datos nueva (`Db`).** Lee con la API de Sheets en lote: una sola petición por libro trae todos los rangos que necesita la pantalla. Si la pantalla cruza dos libros, los pide en paralelo con `UrlFetchApp.fetchAll`. Pide los valores sin formato, así que las horas llegan como número y desaparece la «trampa de las 07:52» sin hacer una segunda lectura.
2. **La caché vence cuando algo cambia, no por tiempo.** Cada pestaña tiene su versión. El CRM la sube cuando guarda, y un activador `onEdit`/`onChange` en cada libro la sube cuando alguien edita a mano. Así la caché puede durar 6 horas, el máximo de Apps Script, en vez de 5 minutos.
3. **Sin tope de 95 KB.** Las respuestas grandes se parten en trozos (`putAll`/`getAll`).
4. **Un calentador.** Un activador corre cada 10 minutos entre las 6:00 y las 20:00 y deja calculadas las vistas más usadas: tablero, asistencia de hoy, mes en curso y dotación. Así el primer líder de la mañana no paga el cálculo.
5. **Escrituras quirúrgicas.** Un índice en caché dice en qué fila está cada DNI dentro del mes. El guardado escribe solo las celdas que cambiaron (`batchUpdate`). El candado dura solo esa escritura, sin releer todo, y los conflictos se revisan leyendo solo las filas tocadas.
6. **La auditoría no suma tiempo.** Su fila va en la misma petición que el guardado, a una pestaña `_LOG` del libro escrito. Un activador nocturno pasa esas filas a CRM · Auditoría.
7. **Un solo archivo para pegar.** El servidor se entrega armado en `Servidor.gs`, sin comentarios; el fuente comentado queda en el repo. Se pega una vez, se acaba el problema del orden de los 13 archivos en el editor, y cada ejecución procesa la mitad de código.
8. **Identidad:** cada llamada lleva la llave de sesión de quien la hace (ver la sección 4.5). Todo lo que en el v93 se guardaba «por usuario» con `getUserCache` o `getUserProperties` pasa a guardarse por correo: si el script se ejecuta como tú, esas dos son tuyas para todos.

### 4.3 Navegador

1. **Datos en pantalla al instante.** La última versión de cada pantalla se guarda en el navegador y se muestra de inmediato con el aviso «actualizado hace X min». La versión fresca llega detrás y repinta solo lo que cambió. Si el navegador de la empresa bloquea ese almacenamiento, el CRM funciona igual, solo que sin este atajo.
2. **Arranque sin un viaje extra.** El tablero y los catálogos vienen dentro de la propia página (`doGet`), no en una segunda llamada.
3. **Guardado optimista en todas las pantallas.** Hoy solo lo tiene Asistencia. El cambio se pinta al toque, se manda en tanda y muestra un indicador con opción de reintentar.
4. **Fuera `cdnjs`.** La librería de Excel va dentro del propio proyecto de Apps Script y se carga solo cuando importas o exportas.
5. **Página minificada.** Pasa de 494 KB a unos 354 KB (medido aquí). La precarga en segundo plano revalida las pantallas en el orden en que se usan.
6. **Panel ⏱ de velocidad** en Administrar. Muestra las últimas 50 llamadas con el tiempo del servidor y el tiempo total. Así medimos el antes y el después en tu navegador.

### 4.5 Acceso: tú y los líderes con sus cuentas de la empresa

**Decisión:** el web app se ejecuta **como tú**, y cada persona demuestra quién es con **un código que le llega a su correo**.

**¿Por qué no «ejecutar como el usuario que accede»?** Con esa opción Google sí entrega el correo real, pero:
- habría que compartir los 5 libros con cada líder, y podrían abrirlos y editarlos por fuera del CRM, con los DNI a la vista;
- cada líder tendría que autorizar una app no verificada de una cuenta personal, y es común que la empresa bloquee eso desde su consola de Google;
- no es más rápida que la opción elegida.

**Cómo funciona:**
1. La primera vez, la persona escribe su correo de la empresa. Si figura en USUARIOS, le llega un código de 6 dígitos. El correo no trae enlaces, por la restricción de la empresa.
2. Escribe el código y queda dentro por 30 días en ese navegador. La llave de sesión se guarda en el navegador y en el servidor, y se puede revocar desde Administrar.
3. Cada llamada al servidor lleva esa llave. El servidor sabe quién es y aplica su rol: ADMIN, COORDINADOR, LÍDER o LECTURA.
4. **Quien no figura en USUARIOS no ve nada.** En el v93 cualquiera del dominio de la empresa entraba como lector. Aquí el enlace lo puede abrir cualquier cuenta de Google, así que la puerta se cierra.
5. El código vence a los 10 minutos y admite 5 intentos. Cada ingreso queda en la auditoría.

**Costo en velocidad:** ninguno. Validar la llave es una lectura de caché.

### 4.6 Procesos automáticos

| Cuándo | Qué hace |
|---|---|
| Cada 10 min (de 6:00 a 20:00) | Lee en Drive solo los archivos de programación nuevos o modificados y los copia a PROGRAMACION. Además calienta la caché. Las dos cosas van en un mismo activador corto. |
| Al editar a mano cualquier libro | Sube la versión de esa pestaña. |
| 03:00 | Consolida la auditoría y revisa los índices. |
| 06:00 | Sincroniza el estado de las vacaciones (ya existe). |
| 07:00 | Envía el correo de asistencia pendiente (ya existe). |
| 1 de enero | Crea los libros de Asistencia y Auditoría del año nuevo. |

---

## 5. Metas de velocidad

| Momento | Hoy (según la documentación del CRM) | Meta |
|---|---|---|
| Abrir el CRM, de la 2.ª vez en adelante | Se carga la página y luego hay un viaje con «Cargando…» | **Datos en pantalla en menos de 1 s** (desde el navegador) y frescos en menos de 3 s |
| Abrir el CRM la 1.ª vez del día | Lo mismo, más las cachés frías | Menos de 3 s, porque el calentador ya calculó las vistas |
| Cambiar de pantalla | De 1 a 2 s si pasaron 2 minutos, y más si la caché del servidor está fría | **Inmediato** si ya la viste o se precargó; menos de 2 s si no |
| Marcar o editar | Autoguardado en tanda, solo en Asistencia | 0 s de espera en todas las pantallas y confirmación en menos de 2 s |
| Programación de la semana | Puede abrir N archivos de Drive dentro de tu petición | **0 archivos externos** dentro de la petición |

Lo único que no se puede bajar son los 1 a 2 s de cada viaje a Apps Script cuando hace falta un dato fresco. El plan los esconde detrás de datos que ya están en pantalla.

---

## 6. Fases

| Fase | Quién | Qué se entrega | Cómo se verifica |
|---|---|---|---|
| **0. Línea base** | Tú y yo | Tú cronometras el CRM actual al abrirlo y al entrar a Asistencia, o mandas una captura de *Diagnóstico de velocidad*. Yo agrego al banco de pruebas una medición de peticiones, celdas y KB por operación. | Números del antes |
| **1. Libros** | Yo, con el conector | Los 5 libros con sus pestañas, encabezados, formatos de texto, validaciones desde CONFIG y una hoja ÍNDICE en Base con los ID. Llevan datos de prueba (los inventados del mockup) o los reales que tú cargues. | Reviso la estructura con el conector |
| **2. Servidor** | Yo | La capa `Db`, la caché por versión, el troceo, los índices y el ingreso con código. Los 11 módulos se portan **sin cambiar sus funciones públicas**, así que la interfaz sigue igual. | Las 23 suites adaptadas más una suite de costo que impide que alguna operación empeore |
| **3. Automáticos** | Yo | Sincronizador de Drive, calentador, versión al editar, consolidación de la auditoría, cambio de año y un `instalar()` que deja todo listo. | Pruebas con Drive y activadores simulados |
| **4. Interfaz** | Yo | Caché en el navegador, arranque dentro de la página, guardado optimista general, fuera `cdnjs`, minificado y panel ⏱. Mockup regenerado para revisar el diseño. | `node --check`, las pruebas de nombres repetidos (t_v90) y el mockup |
| **5. Puesta en marcha** | Claude, con el navegador de tu PC | Sube `Servidor.gs`, `Index.html` y `Lib_xlsx.html` con `clasp`, publica el web app y corre `instalar()`. Tú das los permisos de Google. Luego tú o un líder abren el CRM en la red de la empresa y miran el panel ⏱. | Comparación con la fase 0; se ajusta con esos números |

**Dónde queda el código:** `trabajo/apps-script/crm-coordinacion/`
- `src/`: el fuente comentado.
- `pruebas/`: el banco de pruebas.
- `para-pegar/`: los archivos que se pegan en el editor de Apps Script.
- `LEEME.md`: cómo levantarlo.

Nada de eso lleva IDs reales ni datos de la operación. El paquete original v93 se queda fuera de git.

---

## 7. Decisiones que necesito de ti

Todas resueltas el 18/12/2026:

1. **Quién lo usa:** tú y los líderes con sus cuentas de la empresa, con ingreso por código al correo (sección 4.5).
2. **Datos:** primero de prueba (inventados). Tú cargas los reales cuando todo funcione. Esos datos nunca van a git ni a Supabase.
3. **Libros:** se crean **5 libros nuevos** en tu Drive. Tu sheet personal no se usa, para no mezclar sus hojas con las del CRM.
4. **Correos automáticos:** se mantienen todos los del v93, además del código de ingreso. El límite es de 100 destinatarios al día.
5. **Navegador:** la implementación sigue en una sesión local de Claude Code en tu PC (ver `TRASPASO.md`).

Quedan dos preguntas abiertas para la sesión local. Las dos están en `esquema/ESQUEMA.md`:
- Las fórmulas de Modalidad, Dias, Condicion y Xp de DOTACION en el libro original.
- Si HORARIOS_ESPECIALES va por rango de fechas.

---

## 8. Riesgos y cómo se cubren

| Riesgo | Cómo se cubre |
|---|---|
| Límites de una cuenta gratuita: 90 min al día de activadores, 100 correos al día y unas 60 lecturas por minuto de la API de Sheets por usuario | El activador va en una sola tanda corta (unos 30 min al día). La caché va primero, así que la mayoría de pantallas no toca el Sheets. Si la API llega a su límite, `Db` pasa a `SpreadsheetApp` sin que la pantalla lo note. |
| El navegador de la empresa bloquea el almacenamiento local | El CRM funciona igual, solo que sin el atajo de pintar al instante. La sesión no se recuerda: habría que pedir el código en cada visita. Lo verificamos en la fase 5. |
| El correo con el código llega a spam en la cuenta de la empresa | Remitente y asunto fijos («CRM · código de ingreso») para que cada líder lo marque como seguro una vez. Como respaldo, un ADMIN puede generar un código desde Administrar y dárselo en persona. |
| Portar unas 40 mil líneas puede romper algo | Las 647 comprobaciones más las nuevas. En la fase 2 no cambia ninguna función pública. |
| Alguien edita, ordena o borra filas a mano en un libro | El activador al editar mantiene la caché al día. Si el índice no cuadra, se reconstruye leyendo todo: puede ser lento, nunca incorrecto. |
