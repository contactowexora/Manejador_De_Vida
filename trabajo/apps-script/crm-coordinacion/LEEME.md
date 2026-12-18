# CRM de Coordinación, versión rápida

Recreación del CRM de Coordinación (v93) en Google personal: Apps Script con cinco libros de Google Sheets, pensado para que abra y responda rápido.

| Archivo | Qué es |
|---|---|
| `PLAN.md` | El plan aprobado: por qué el v93 es lento, la arquitectura nueva, las metas, las fases y las decisiones |
| `TRASPASO.md` | **Por aquí se sigue.** Cómo continuar en la sesión local, el estado y los próximos pasos |
| `esquema/ESQUEMA.md` | Columnas exactas de cada pestaña de los 5 libros |
| `esquema/columnas_v93.json` | Las columnas que el v93 pidió a cada hoja mientras corrían sus pruebas |
| `herramientas/` | `espia_columnas.js` saca ese JSON y `medir_peso.js` mide el peso de la interfaz |

Carpetas que vienen después: `src/` (fuente comentado), `pruebas/` (banco de pruebas) y `para-pegar/` (lo que se publica en Apps Script).

El paquete original v93 no está en git. Va en `trabajo/_privado/CRM_Coordinacion_v93/` porque trae el ID del libro de la empresa y nombres de personas.
