// carga y valida variables de entorno desde projects/.env sin sobrescribir el entorno ni imprimir valores
// uso: node scripts/check-env.mjs <VAR_1> [VAR_2...]
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function loadEnv() {
  const file = path.join(repo, 'projects', '.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const m = trimmed.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    const key = m[1];
    if (process.env[key]) continue;
    process.env[key] = m[2].trim().replace(/^(['"])(.*)\1$/, '$2');
  }
}

const isMain = () => {
  if (!process.argv[1]) return false;
  const a = path.resolve(process.argv[1]);
  const b = path.resolve(fileURLToPath(import.meta.url));
  return process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;
};

if (isMain()) {
  const vars = process.argv.slice(2);
  if (!vars.length) {
    console.error('uso: node scripts/check-env.mjs <VAR_1> [VAR_2...]');
    process.exit(2);
  }
  loadEnv();
  const missing = vars.filter((v) => !process.env[v]);
  if (missing.length) {
    console.error(`error: faltan ${missing.join(' y ')} (entorno o projects/.env)`);
    if (missing.some((v) => v.startsWith('WEB_EXT_'))) {
      console.error('crealas en https://addons.mozilla.org/developers/addon/api/key/ y guardalas en projects/.env');
    }
    process.exit(1);
  }
}
