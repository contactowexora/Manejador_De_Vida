# Trabajo

Biblioteca técnica del equipo de Trabajo. **Aquí solo va código genérico, sin datos de la empresa.**

| Carpeta | Qué guarda |
|---|---|
| `sql/` | Queries T-SQL (SQL Server) reutilizables. Nombres de tablas reales solo como `[tabla]`. |
| `formulas/` | Fórmulas de Excel/Sheets reutilizables, con su idioma y separador. |
| `apps-script/<nombre>/` | Un script por carpeta: `Code.gs` + `README.md`. |
| `python/` | Utilidades y notas de revisión de código. |
| `_privado/` | Archivos reales de la empresa. **Está en `.gitignore`: nunca se sube.** |

## Convención para Apps Script

Tu cuenta de Google del trabajo no permite conectar herramientas externas, así que no usamos `clasp`: el script vive aquí y tú lo copias al editor de Apps Script.

```
apps-script/consolidar-formularios/
├── Code.gs      # empieza con un bloque CONFIG con valores de ejemplo
└── README.md    # qué hace, hoja y pestañas, disparadores, permisos, cómo pegarlo, historial de cambios
```

- IDs de hojas, correos y nombres internos van como constantes en `CONFIG`, con valores de ejemplo. Los reales los pones solo en tu editor.
- Lecturas y escrituras en lote (`getValues` / `setValues`), nunca celda por celda.
- Cada cambio se anota en el historial del README para que el agente sepa qué versión tienes pegada.
