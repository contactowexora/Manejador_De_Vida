#!/usr/bin/env node
// Puente Claude Code → segundo cerebro (Supabase).
// Lo ejecutan los hooks de Claude Code:
//   node segundo-cerebro.mjs pedido   (UserPromptSubmit) registra lo que pides
//   node segundo-cerebro.mjs respuesta (Stop)           guarda un resumen de lo que respondió Claude
//   node segundo-cerebro.mjs inicio   (SessionStart)     le cuenta a Claude qué está pendiente
// Sin dependencias: Node 18+ (Windows, Mac o Linux). Nunca bloquea a Claude: ante cualquier error sale en silencio.
// Token: variable MANEJADOR_TOKEN (PC) o encabezado que pone el proxy (nube). Empieza el pedido con «#privado» para no registrarlo.

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const SUPABASE_URL = 'https://fggzywyvbnbcgjqtjobs.supabase.co';
const SUPABASE_KEY = 'sb_publishable_6OSVCjLdiTPzljyWUzpSXA_gs5bPYPJ';
const ESPERA_MS = 4000;

const modo = process.argv[2] ?? 'pedido';

function leerEntrada() {
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

const crudo = leerEntrada();

// En la nube la salida a internet pasa por un proxy; Node solo lo usa con NODE_USE_ENV_PROXY.
if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const hijo = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
    input: crudo,
    env: { ...process.env, NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' },
    stdio: ['pipe', 'inherit', process.env.MANEJADOR_DEBUG ? 'inherit' : 'ignore'],
    timeout: ESPERA_MS + 2000,
  });
  process.exit(hijo.status ?? 0);
}

let entrada = {};
try {
  entrada = crudo ? JSON.parse(crudo) : {};
} catch {
  entrada = {};
}

async function rpc(funcion, cuerpo) {
  const headers = {
    apikey: SUPABASE_KEY,
    'content-type': 'application/json',
  };
  if (process.env.MANEJADOR_TOKEN) {
    headers['x-manejador-token'] = process.env.MANEJADOR_TOKEN;
  }
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${funcion}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(ESPERA_MS),
  });
  const texto = await r.text();
  if (!r.ok) {
    throw new Error(`${r.status} ${texto}`);
  }
  return texto ? JSON.parse(texto) : null;
}

function origen() {
  return process.env.CLAUDE_CODE_REMOTE === 'true' ? 'claude-code-nube' : 'claude-code-pc';
}

function proyecto() {
  return basename(process.env.CLAUDE_PROJECT_DIR || entrada.cwd || process.cwd());
}

/** Último texto de Claude en la transcripción (JSONL). */
function ultimaRespuesta() {
  if (typeof entrada.last_assistant_message === 'string' && entrada.last_assistant_message.trim()) {
    return entrada.last_assistant_message;
  }
  if (!entrada.transcript_path) {
    return '';
  }
  let lineas = [];
  try {
    lineas = readFileSync(entrada.transcript_path, 'utf8').trim().split('\n');
  } catch {
    return '';
  }
  for (let i = lineas.length - 1; i >= 0; i--) {
    try {
      const fila = JSON.parse(lineas[i]);
      if (fila.type !== 'assistant') continue;
      const contenido = fila.message?.content;
      const texto = Array.isArray(contenido)
        ? contenido.filter((c) => c?.type === 'text').map((c) => c.text).join('\n')
        : typeof contenido === 'string'
          ? contenido
          : '';
      if (texto.trim()) return texto;
    } catch {
      // línea incompleta: se ignora
    }
  }
  return '';
}

async function main() {
  if (modo === 'pedido') {
    const texto = String(entrada.prompt ?? '').trim();
    if (!texto || /^#privado/i.test(texto)) return;
    await rpc('claude_registrar', {
      p_texto: texto,
      p_sesion: entrada.session_id ?? null,
      p_proyecto: proyecto(),
      p_origen: origen(),
    });
  } else if (modo === 'respuesta') {
    const texto = ultimaRespuesta().trim();
    if (!texto || !entrada.session_id) return;
    await rpc('claude_responder', { p_sesion: entrada.session_id, p_respuesta: texto });
  } else if (modo === 'inicio') {
    const resumen = await rpc('claude_contexto', {});
    if (typeof resumen === 'string' && resumen.trim()) {
      process.stdout.write(`${resumen.trim()}\n`);
    }
  }
}

main()
  .catch((e) => {
    if (process.env.MANEJADOR_DEBUG) {
      process.stderr.write(`segundo-cerebro: ${e.message}\n`);
    }
  })
  .finally(() => process.exit(0));
