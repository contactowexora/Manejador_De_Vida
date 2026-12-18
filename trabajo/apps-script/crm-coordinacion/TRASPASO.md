# Traspaso a la sesión local

La sesión en la nube (18/12/2026) hizo el análisis y el plan. La implementación sigue en una **sesión local de Claude Code en tu PC**, porque ahí Claude tiene el navegador integrado de la app de escritorio y una terminal para manejarlo todo.

## 1. Lo que haces tú en tu PC (una vez)

1. **Actualiza la app de escritorio de Claude.**
2. **Trae esta rama** a tu copia del repo:

   ```powershell
   cd "$env:USERPROFILE\OneDrive\Wexora\Manejador_De_Vida"
   git fetch origin claude/wizardly-volta-vr727j
   git checkout claude/wizardly-volta-vr727j
   ```

   Si todavía no tienes el repo en la PC, clónalo directo en esa rama:

   ```powershell
   git clone -b claude/wizardly-volta-vr727j https://github.com/contactowexora/Manejador_De_Vida "$env:USERPROFILE\OneDrive\Wexora\Manejador_De_Vida"
   ```

3. **Deja el paquete original donde la sesión lo busca.** Descomprime `CRM_Coordinacion_v93.zip` en `trabajo\_privado\CRM_Coordinacion_v93\` dentro del repo. Esa carpeta no se sube a git porque el paquete trae el ID del libro de la empresa y nombres de personas.
4. **Revisa que tengas Node.js** (v18 o más):

   ```powershell
   node -v
   ```

5. **Abre en la app de escritorio una sesión de Claude Code** en la carpeta `Manejador_De_Vida` y pega el mensaje de la sección 2.

Durante el trabajo, lo único que Claude te va a pedir es que **inicies sesión en tu cuenta personal de Google** en el navegador de Claude y que hagas clic en **«Permitir»** en las pantallas de autorización de Google. Claude no escribe contraseñas ni códigos de verificación.

## 2. Mensaje para empezar la sesión local

```text
Sigue la implementación del CRM de Coordinación rápido. Lee primero
trabajo/apps-script/crm-coordinacion/TRASPASO.md, PLAN.md y esquema/ESQUEMA.md,
y el LEEME y la documentación del v93 en trabajo/_privado/CRM_Coordinacion_v93/.
El plan está aprobado y las decisiones están en la sección 7 de PLAN.md.
Maneja todo, incluido el navegador: yo solo inicio sesión en Google y doy los permisos.
Empieza por los pasos de la sección 4 de TRASPASO.md, en orden.
```

## 3. Estado al 18/12/2026

| Qué | Estado |
|---|---|
| Análisis del v93 y causas de la lentitud | Hecho: `PLAN.md`, sección 2 |
| Plan y decisiones | Hecho y aprobado: `PLAN.md`, secciones 4 a 8 |
| Esquema de los 5 libros | Borrador listo: `esquema/ESQUEMA.md`, con dos preguntas abiertas |
| Columnas que lee el v93, sacadas de sus pruebas | `esquema/columnas_v93.json` |
| Herramientas de medición | `herramientas/espia_columnas.js` y `herramientas/medir_peso.js` |
| Banco de pruebas del v93 | Verificado en Linux con Node 22: 23 suites, 647 comprobaciones, 0 fallas |
| Libros en Google | **No creados** |
| Datos de prueba | **No generados** |
| Código nuevo | **No empezado** |

## 4. Siguientes pasos, en orden

1. **Leer** `PLAN.md`, `esquema/ESQUEMA.md` y, del paquete v93, su `LEEME.md` y las secciones de velocidad de `documentacion/CRM_Documentacion.md` (buscar «Velocidad», «v42» y «Lo que hace lento al Sheets»).
2. **Correr las 23 suites del v93** en la PC para confirmar que el banco funciona en Windows:

   ```powershell
   cd trabajo\_privado\CRM_Coordinacion_v93
   Get-ChildItem pruebas/t_*.js | ForEach-Object { node $_.FullName }
   ```

3. **Hacer al usuario las dos preguntas abiertas** de `esquema/ESQUEMA.md`: las fórmulas de Modalidad, Dias, Condicion y Xp, y si HORARIOS_ESPECIALES va por rango de fechas.
4. **Fase 0.** Agregar al banco una suite de costo que cuente peticiones, celdas y KB por operación. Pedir al usuario los tiempos del CRM actual.
5. **Fase 1.** Armar un generador determinista de datos inventados. Puede reusar los nombres y la plantilla del mockup: `PILA_NOM`, `PILA_AP`, `PILA_AP2` y `DOTACION_MOCK` en `mock_asistencia.js`, unos 191 agentes en 7 servicios. Después, crear los 5 libros con el conector de Google Sheets (o en el navegador) según `ESQUEMA.md` y cargarles los datos de prueba. Los ID de los libros van en CONFIG del libro Base y en `trabajo/_privado/crm-ids.json`, nunca en git.
6. **Fases 2 a 4.** Servidor, procesos automáticos e interfaz, según `PLAN.md`. El fuente comentado va en `src/`, las pruebas en `pruebas/` y lo que se publica en `para-pegar/`. La carpeta no se llama `dist/` porque `dist/` está en el `.gitignore` del repo.
7. **Fase 5.** Publicar con `clasp` y probar en el navegador (sección 5).

## 5. Cómo publicar con clasp (fase 5)

Los comandos son los de clasp 2. Si se instala la versión 3, revisar `clasp --help`, porque cambió algunos nombres.

1. Instalar clasp:

   ```powershell
   npm i -g @google/clasp
   ```

2. En el navegador integrado, con la sesión de Google ya iniciada por el usuario, activar la «API de Google Apps Script» en `https://script.google.com/home/usersettings`.
3. Iniciar sesión en clasp. Se abre una pantalla de Google y **el usuario** hace clic en «Permitir»:

   ```powershell
   clasp login
   ```

4. Crear el proyecto ligado al libro Base:

   ```powershell
   clasp create --type sheets --parentId <ID del libro Base> --title "CRM Coordinación" --rootDir para-pegar
   ```

5. Configurar `appsscript.json` con `"timeZone": "America/Lima"` y el web app con `"executeAs": "USER_DEPLOYING"` y `"access": "ANYONE"`. ANYONE es cualquier persona con cuenta de Google, y la puerta la cierra el ingreso con código (sección 4.5 del plan). Agregar el servicio avanzado de Sheets.
6. Subir y publicar:

   ```powershell
   clasp push
   ```

   ```powershell
   clasp deploy --description "v100"
   ```

7. Correr `instalar()` una vez desde el editor, en el navegador. Google pide permisos y **el usuario** hace clic en «Permitir».
8. Abrir el CRM, entrar con el código (que llegue solo al correo del usuario) y medir con el panel ⏱.
9. Una prueba final desde la red de la empresa, hecha por el usuario o un líder.

## 6. Reglas que no cambian

- Ningún dato real de la operación va a git ni a Supabase. Los ID de los libros van en `trabajo/_privado/`.
- Claude no escribe contraseñas ni códigos de verificación de Google: eso lo hace el usuario.
- Mientras se prueba, no se manda ningún correo a los líderes sin confirmación del usuario. El código de ingreso de prueba va solo a su correo.
- Los commits van en la rama `claude/wizardly-volta-vr727j`.

## 7. Hallazgos técnicos que no hay que perder

- **Identidad:** en una cuenta @gmail, con el web app ejecutándose «como yo», `Session.getActiveUser()` llega vacío para los demás, y el v93 cae a `getEffectiveUser()` (`Codigo.gs:352`). Todos entrarían como el dueño, con rol ADMIN. Por eso se entra con código por correo.
- **Caché por usuario:** ejecutando como el dueño, `CacheService.getUserCache()` y `PropertiesService.getUserProperties()` son del dueño para todos. Hay que guardar por correo de sesión (las preferencias, `guardarPrefs`, también).
- **Tope de caché silencioso:** `cacheEscribir_` y `conCacheComun_` (`Codigo.gs:826` y `Codigo.gs:863`) no guardan nada que comprimido pase de 95 KB, y no avisan.
- **SheetJS desde cdnjs** bloquea el `<head>` (`Index.html:7`). Se usa en `Index.html` (exportar, alrededor de la línea 3447; importar, alrededor de 4634) y en `Asistencia_js.html` (alrededor de 3803).
- **Drive en vivo:** `archivosProgra_` (`Horarios.gs:171`) abre cada archivo de la carpeta con `openById` cuando la caché está fría.
- **La trampa de las horas:** una hora de Sheets leída con `getValues()` sale corrida (08:00 se lee 07:52). Se resuelve leyendo con `getDisplayValues()` o, con la API de Sheets, con `UNFORMATTED_VALUE` y el número de serie.
- **El orden importa en Apps Script:** los `.gs` se evalúan en el orden del editor (lo prueba `t_v88`), y los dos bloques de HTML comparten ámbito, así que un `const` repetido mata el segundo bloque (lo prueba `t_v90`). Entregar un solo `Servidor.gs` evita lo primero.
- **Límites de una cuenta gratuita:** 90 min al día de activadores, 100 destinatarios de correo al día y unas 60 lecturas por minuto de la API de Sheets por usuario. Ejecutando como el dueño, todos cuentan como el mismo usuario, así que hace falta la caché primero y la vuelta a `SpreadsheetApp` si la API llega a su límite.
- **Volumen real:** unos 200 agentes, 12 líderes y ASISTENCIA con 101 columnas por agente y mes. La lentitud no viene del volumen.
