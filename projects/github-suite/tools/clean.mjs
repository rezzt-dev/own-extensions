// borra dist/ y web-ext-artifacts/; releases/ (en la raiz del repositorio) no se toca nunca: guarda los ficheros firmados
import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const dir of ['dist', 'web-ext-artifacts']) {
  await rm(path.join(root, dir), { recursive: true, force: true });
}
console.log('carpetas dist/ y web-ext-artifacts/ eliminadas (releases/ se conserva)');
