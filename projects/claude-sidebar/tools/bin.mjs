// ejecuta el binario de una dependencia sin pasar por node_modules/.bin
// en discos exFAT/FAT32 no hay enlaces simbolicos y npm no puede crear .bin (se instala con bin-links=false)
// uso: node tools/bin.mjs <paquete> [bin] [argumentos...]   ejemplo: node tools/bin.mjs web-ext lint -s dist/firefox
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [pkgName, ...rest] = process.argv.slice(2);
if (!pkgName) {
  console.error('uso: node tools/bin.mjs <paquete> [argumentos...]');
  process.exit(2);
}

const pkgJson = path.join(root, 'node_modules', pkgName, 'package.json');
if (!existsSync(pkgJson)) {
  console.error(`error: "${pkgName}" no esta instalado (ejecuta el script setup de scripts/)`);
  process.exit(1);
}
const pkg = JSON.parse(readFileSync(pkgJson, 'utf8'));
const bin = typeof pkg.bin === 'string' ? pkg.bin : (pkg.bin?.[pkgName] ?? Object.values(pkg.bin ?? {})[0]);
if (!bin) {
  console.error(`error: "${pkgName}" no declara ningun binario`);
  process.exit(1);
}

const res = spawnSync(process.execPath, [path.join(path.dirname(pkgJson), bin), ...rest], {
  stdio: 'inherit',
  cwd: root,
});
process.exit(res.status ?? 1);
