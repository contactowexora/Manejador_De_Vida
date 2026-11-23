#!/usr/bin/env node
// Instala el puente Claude Code → segundo cerebro en tu PC, para TODOS tus proyectos.
// Uso (desde la carpeta del Manejador de Vida):
//   node setup/pc/instalar-puente.mjs
// Qué hace:
//   1. Copia .claude/hooks/segundo-cerebro.mjs a ~/.claude/hooks/
//   2. Genera un token SOLO en tu PC (o reutiliza el que ya tengas) y lo guarda en ~/.claude/settings.json
//      junto con los hooks de «pedido» y «respuesta» (copia del archivo anterior en settings.json.bak).
//      No borra nada de lo que ya tengas.
//   3. Pide acceso: apruébalo en la web del Manejador de Vida → Claude → Conexiones.

import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';


const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const carpetaClaude = join(homedir(), '.claude');
const carpetaHooks = join(carpetaClaude, 'hooks');
const script = join(carpetaHooks, 'segundo-cerebro.mjs');
const rutaSettings = join(carpetaClaude, 'settings.json');

mkdirSync(carpetaHooks, { recursive: true });
copyFileSync(join(raiz, '.claude', 'hooks', 'segundo-cerebro.mjs'), script);

let settings = {};
if (existsSync(rutaSettings)) {
  const texto = readFileSync(rutaSettings, 'utf8');
  try {
    settings = JSON.parse(texto);
  } catch {
    console.error(`No pude leer ${rutaSettings} (¿tiene comentarios o un error?). Corrígelo y vuelve a correr esto.`);
    process.exit(1);
  }
  writeFileSync(`${rutaSettings}.bak`, texto);
}

// El token se genera aquí y nunca sale de tu PC (salvo que tú lo pegues en el entorno de la nube).
const anterior = settings.env?.MANEJADOR_TOKEN;
const token = /^mdv_[0-9a-f]{32,}$/.test(anterior ?? '') ? anterior : `mdv_${randomBytes(24).toString('hex')}`;
settings.env = { ...(settings.env ?? {}), MANEJADOR_TOKEN: token };
settings.hooks ??= {};

// Ruta con barras normales: funciona igual en Git Bash y en PowerShell.
const comando = (modo) => `node "${script.replace(/\\/g, '/')}" ${modo}`;
function agregar(evento, modo) {
  const lista = (settings.hooks[evento] ??= []);
  const yaEsta = lista.some((g) => (g.hooks ?? []).some((h) => String(h.command ?? '').includes('segundo-cerebro.mjs')));
  if (!yaEsta) {
    lista.push({ hooks: [{ type: 'command', command: comando(modo), timeout: 10, async: true }] });
  }
}
agregar('UserPromptSubmit', 'pedido');
agregar('Stop', 'respuesta');

writeFileSync(rutaSettings, `${JSON.stringify(settings, null, 2)}\n`);

const prueba = spawnSync(process.execPath, [script, 'inicio'], {
  input: '{}',
  encoding: 'utf8',
  env: { ...process.env, MANEJADOR_TOKEN: token, MANEJADOR_DEBUG: '1' },
  timeout: 15000,
});

const salida = (prueba.stdout ?? '').trim();
console.log(`Listo. Script en ${script}`);
console.log(`Configuración actualizada: ${rutaSettings} (copia anterior en settings.json.bak)\n`);
if (/pendiente de aprobación/.test(salida)) {
  console.log('1. Aprueba esta PC: entra a la web del Manejador de Vida → Claude → Conexiones → «Aprobar».');
} else if (salida) {
  console.log('Conexión con tu segundo cerebro: OK\n');
  console.log(salida);
} else {
  console.log('No pude confirmar la conexión:', (prueba.stderr || 'sin respuesta').trim());
}
console.log('2. Abre una sesión nueva de Claude Code: cada pedido quedará registrado. Empieza con #privado lo que no quieras guardar.');
console.log('\nPara la nube (opcional): pega este token en el entorno «Manejador_De_Vida» como secreto de red');
console.log('   host fggzywyvbnbcgjqtjobs.supabase.co, encabezado x-manejador-token, sin prefijo:');
console.log(`   ${token}`);
console.log('   No lo compartas ni lo subas a GitHub.');
