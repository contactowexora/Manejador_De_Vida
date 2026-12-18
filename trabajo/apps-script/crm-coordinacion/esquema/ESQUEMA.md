# Esquema de los 5 libros

Borrador listo para crear. Sale del código v93: las constantes `COLS_*` y lo que el CRM pidió a cada hoja mientras corrían sus 23 suites de pruebas (`columnas_v93.json`, sacado con `herramientas/espia_columnas.js`). Los encabezados se escriben **exactamente así**, porque el CRM busca las columnas por nombre (sin distinguir mayúsculas ni tildes).

Reglas para todas las pestañas:
- La fila 1 lleva los encabezados y queda congelada.
- Solo valores, sin fórmulas.
- Formato de texto (`@`) en todas las columnas, salvo las numéricas marcadas con *(número)*.
- Fechas como texto `aaaa-mm-dd` y horas como texto `HH:MM`.
- Sin filas ni columnas sobrantes.
- Cada libro lleva una pestaña `_LOG` con las mismas columnas que AUDITORIA (ver «Auditoría» en la sección 4.2 del plan).

## 1. CRM · Base

**DOTACION**: un agente por fila.

`Servicio | Cargo | Status | Dni | Nombre Y Apellido | Lider | Certificacion | Puede apoyar | Fecha Inicio | Fecha Fin | Fecha De Baja | Condicion | Modalidad | Dias | Xp | Cola a Programar | Fte | Ingreso | Salida | Franco | Modalidad Horario | Correo Contractor | Usuario_Pure | Ingreso Pool Con Bono | Observaciones Op | Observaciones internas`

- Los valores siguen la forma del v93: Servicio `01. Tarjetas`, Cargo `4. Representante`, `3. Lider` o Back office, y Status `1. Activo`. Una baja es cualquier Status que empiece con `8.`.
- **Pendiente:** Modalidad, Dias, Condicion y Xp eran fórmulas de matriz en el libro original. Aquí las tiene que calcular el script al escribir, y para eso hacen falta esas fórmulas. Hay que pedírselas al usuario: abrir el libro original, ver la fórmula de la fila 2 de cada una y pegarla.

**DOTACION_BAJAS**: las mismas columnas que DOTACION, más `MOVIDA_EL`.

**BAJAS_LOG**

`ID_BAJA | FECHA_REGISTRO | FECHA_BAJA | ANIO | MES | DNI | NOMBRE | SERVICIO | LIDER | COLA | MODALIDAD | CONDICION | DIAS | HORARIO | TIPO | MOTIVO_GENERAL | MOTIVO_ESPECIFICO | MOTIVO_DETALLE | SERVICIO_DESTINO | LIDER_DESTINO | RAZON_SOCIAL | CUENTA | SUB_AREA | RETENCION | MEDIDA_RETENCION | CC | CARTA_URL | REGISTRADO_POR | ORIGEN`

**USUARIOS**

`CORREO_GOOGLE | NOMBRE | ROL | ALCANCE_LIDER | ALCANCE_SERVICIO | CORREO_NOTIFICACION | ACTIVO`

ROL puede ser ADMIN, COORDINADOR, LIDER o LECTURA. ACTIVO es `SI` o `NO`. El ingreso con código (sección 4.5 del plan) usa CORREO_GOOGLE como el correo al que llega el código.

**SESIONES** (nueva, para el ingreso con código)

`HASH | CORREO | CREADA | VENCE | ULTIMO_USO | NAVEGADOR | REVOCADA`

Solo se guarda el hash de la llave, nunca la llave. Un ADMIN revoca una sesión desde Administrar.

**CONFIG**: dos columnas útiles y un interruptor. Una fila por valor; un catálogo con varios valores ocupa varias filas.

`CATALOGO | VALOR | ACTIVO`

| Catálogo o parámetro | Para qué |
|---|---|
| `STATUS_DOTACION`, `MOTIVO_BAJA`, `MOTIVO_MIGRACION`, `MOTIVO_SIN_CARTA`, `TIPO_AUSENCIA`, `SUB_AREA`, `MEDIDA_RETENCION`, `ROL`, `SERVICIO` | Listas de las pantallas |
| `PARAM_CORREO_COORDINADOR`, `PARAM_CORREO_ASISTENCIA_LIDERES`, `PARAM_URL_CRM` | Correos automáticos (se mantienen todos) |
| `PARAM_CARPETA_PROGRAMACION`, `PARAM_CARPETA_DRIVE_HORARIOS`, `PARAM_CARPETA_DRIVE_CARTAS` | Carpetas de Drive |
| `PARAM_RAZON_SOCIAL`, `PARAM_CUENTA` | Reporte de bajas |
| `SL_OBJETIVO`, `SL_SEGUNDOS`, `SHRINKAGE`, `TOLERANCIA_TARDANZA_MIN` | Proyecciones y asistencia |
| `PARAM_LIBRO_ASISTENCIA_2026`, `PARAM_LIBRO_VACACIONES`, `PARAM_LIBRO_HORARIOS`, `PARAM_LIBRO_AUDITORIA_2026` | **Nuevos:** los ID de los otros libros |

**PARAM_SERVICIO**

`SERVICIO | NOMBRE_PLANIFICADO | NS_OBJETIVO (número) | ASA_SEGUNDOS (número) | SHRINKAGE (número) | ACTIVO | ACTUALIZADO_POR | FECHA_ACTUALIZACION | EN_GESTION | EN_ASISTENCIA`

## 2. CRM · Asistencia 2026

**Una pestaña por mes**, con nombre `2026-12`, `2027-01` y así. Lleva una fila por agente y 3 columnas por día (101 columnas):

`ID | PERIODO | DNI | NOMBRE | SERVICIO | LIDER | REGISTRADO_POR | FECHA_REGISTRO | D01_ESTADO | D01_SAL | D01_MOTIVO | … | D31_ESTADO | D31_SAL | D31_MOTIVO`

Los estados posibles son ASISTIO, TARDANZA, SALIDA ANTICIPADA, ABANDONO, FALTA INJUSTIFICADA, FALTA JUSTIFICADA, DESCANSO MEDICO, LICENCIA, VACACIONES, SUSPENSION y FRANCO.

**ASIS_RANGO**

`ID | DNI | NOMBRE | SERVICIO | LIDER | DESDE | HASTA | ESTADO | MOTIVO | ACTIVO | REGISTRADO_POR | FECHA_REGISTRO`

**ASIS_SIN_MARCAJE**

`DNI | NOMBRE | MOTIVO | REGISTRADO_POR | FECHA_REGISTRO | ACTIVO`

## 3. CRM · Vacaciones

**VACACIONES**

`ID_SOLICITUD | FECHA_SOLICITUD | SOLICITADO_POR | DNI | NOMBRE | SERVICIO | LIDER | TIPO | CLASE | FECHA_INICIO | FECHA_FIN | DIAS (número) | ESTADO | IMPACTO | MOTIVO_RECHAZO | APROBADO_POR | FECHA_APROBACION | OBSERVACIONES`

## 4. CRM · Horarios

**HORARIOS_SEMANA** (turnos de WFM; 61 columnas)

`SEMANA_INI | SEMANA_FIN | DNI | NOMBRE | SERVICIO | LIDER | MODALIDAD | CARGO | JORNADA | SITE | DIAS_PROGRAMADOS | LUNES_ESTADO | LUNES_ING | LUNES_SAL | LUNES_ALM | LUNES_MOTIVO | …igual para MARTES, MIERCOLES, JUEVES, VIERNES, SABADO y DOMINGO… | CARGADO_POR | FECHA_CARGA | EN_DOTACION | NOMBRE_PPP | SERVICIO_PPP | LIDER_PPP | LUNES_OJT | MARTES_OJT | MIERCOLES_OJT | JUEVES_OJT | VIERNES_OJT | SABADO_OJT | DOMINGO_OJT`

**PROGRAMACION** (nueva). La llena el sincronizador desde los archivos «Programacion Semanal …» de Drive, hoja «Programación Final». Lleva una fila por agente y semana.

`SEMANA_INI | SEMANA_FIN | ARCHIVO_ID | ARCHIVO | ACTUALIZADO | CUENTA | SUB_AREA | SERVICIO | DNI | NOMBRE | LUNES_ING | LUNES_SAL | MARTES_ING | MARTES_SAL | MIERCOLES_ING | MIERCOLES_SAL | JUEVES_ING | JUEVES_SAL | VIERNES_ING | VIERNES_SAL | SABADO_ING | SABADO_SAL | DOMINGO_ING | DOMINGO_SAL | DESCANSO | OBSERVACIONES`

`FRA` en un día significa franco, como en el archivo de origen.

**HORARIOS_ESPECIALES**

`Dni | Nombre Y Apellido | Lunes Ingreso | Lunes Salida | Martes Ingreso | Martes Salida | Miercoles Ingreso | Miercoles Salida | Jueves Ingreso | Jueves Salida | Viernes Ingreso | Viernes Salida | Sabado Ingreso | Sabado Salida | Domingo Ingreso | Domingo Salida`

El v93 solo lee `Dni` y los pares por día. Según el LEEME del v93 estos horarios van «por rango de fechas», pero el código no lee ninguna fecha. Hay que confirmarlo con el usuario antes de agregar `Desde` y `Hasta`.

**JORNADAS_EXTENDIDAS**

`FECHA | DNI | NOMBRE | ACCION | INGRESO | SALIDA | FRANCO | OBSERVACION`

El v93 toma la **última** columna INGRESO, SALIDA o FRANCO de la hoja, porque el original tenía dos bloques. Aquí queda un solo bloque: el horario final.

**GESTION_DIA**

`ID | FECHA | SERVICIO | INTERVALO | PRON_RECIBIDAS (número) | PRON_TMO (número) | RQ_PLAN (número) | BREAK_PLAN (número) | RECIBIDAS_REAL (número) | TMO_REAL (número) | NS_REAL (número) | BREAK_ENVIAR (número) | HHEE | APOYOS | OJT | DESCONEXIONES | OBSERVACION | REGISTRADO_POR | FECHA_REGISTRO`

Se escribe ordenada por FECHA, SERVICIO e INTERVALO, para poder leer un día de un servicio con un solo rango (técnica del v42).

## 5. CRM · Auditoría 2026

**AUDITORIA**

`ID | FECHA | CORREO | ROL | MODULO | ACCION | ENTIDAD | ENTIDAD_ID | CAMPO | ANTES | DESPUES | OBS`

Un activador nocturno trae aquí las filas de los `_LOG` de los demás libros.
