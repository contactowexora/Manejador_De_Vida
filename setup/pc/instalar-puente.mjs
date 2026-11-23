#!/usr/bin/env node
// Instala el puente Claude Code → segundo cerebro en tu PC, para TODOS tus proyectos.
// Uso (desde la carpeta del Manejador de Vida):
//   node setup/pc/instalar-puente.mjs mdv_TU_TOKEN
// Qué hace:
//   1. Copia .claude/hooks/segundo-cerebro.mjs a ~/.claude/hooks/
//   2. En ~/.claude/settings.json agrega MANEJADOR_TOKEN y los hooks de «pedido» y «respuesta»
//      (guarda una copia del archivo anterior en settings.json.bak). No borra nada de lo que ya tengas.
//   3. Prueba la conexión.

import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const token = (process.argv[2] ?? '').trim();
if (!/^mdv_[0-9a-f]{32,}$/.test(token)) {
  console.error('Uso: node setup/pc/instalar-puente.mjs mdv_TU_TOKEN');
  process.exit(1);
}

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

console.log(`Listo. Script en ${script}`);
console.log(`Configuración actualizada: ${rutaSettings} (copia anterior en settings.json.bak)`);
if (prueba.stdout?.trim()) {
  console.log('\nConexión con tu segundo cerebro: OK\n');
  console.log(prueba.stdout.trim());
} else {
  console.log('\nNo pude confirmar la conexión:', (prueba.stderr || 'sin respuesta').trim());
}
console.log('\nAbre una sesión nueva de Claude Code: desde ahora cada pedido queda registrado. Empieza con #privado lo que no quieras guardar.');
