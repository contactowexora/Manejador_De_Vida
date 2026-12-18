/*
 * Espía qué columnas pide el CRM a cada hoja mientras corren sus pruebas.
 * Así se sacó esquema/columnas_v93.json.
 *
 * Uso (PowerShell, parado en la carpeta del paquete v93):
 *   $env:ESQ_OUT = "<ruta>\columnas.json"
 *   Get-ChildItem pruebas/t_*.js | ForEach-Object { node -r <ruta>\espia_columnas.js $_.FullName }
 *
 * Envuelve leer_, col_, colOpc_ y hoja_ dentro del contexto de pruebas/mini.js
 * y, al salir, suma lo visto al JSON de ESQ_OUT.
 */
const Module = require('module'); const fs = require('fs'); const path = require('path');
const OUT = process.env.ESQ_OUT;
const log = {}; let parcheado = false;
const orig = Module._load;
Module._load = function (req, parent, isMain) {
  const m = orig.apply(this, arguments);
  if (!parcheado && /mini(\.js)?$/.test(req) && m && m.contexto) {
    parcheado = true; const c = m.contexto;
    const anota = (h, n) => { if (!h) h = '?'; (log[h] = log[h] || {}); log[h][n] = 1; };
    const L = c.leer_;
    c.leer_ = function (nombre) { const t = L.apply(this, arguments); try { Object.defineProperty(t, '_hoja', { value: nombre, configurable: true }); } catch (e) {} anota(nombre, '(leida)'); return t; };
    ['col_', 'colOpc_'].forEach(fn => { const F = c[fn]; c[fn] = function (t, n) { anota(t && t._hoja, n); return F.apply(this, arguments); }; });
    const H = c.hoja_; c.hoja_ = function (n) { anota(n, '(abierta)'); return H.apply(this, arguments); };
  }
  return m;
};
process.on('exit', () => {
  let prev = {}; try { prev = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) {}
  Object.keys(log).forEach(h => { prev[h] = Object.assign(prev[h] || {}, log[h]); });
  fs.writeFileSync(OUT, JSON.stringify(prev, null, 1));
});
