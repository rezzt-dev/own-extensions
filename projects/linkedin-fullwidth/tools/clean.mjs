// borra las carpetas generadas por la compilacion y el empaquetado
import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const dir of ['dist', 'releases', 'web-ext-artifacts']) {
  await rm(path.join(root, dir), { recursive: true, force: true });
}
console.log('carpetas dist/ y releases/ eliminadas');
