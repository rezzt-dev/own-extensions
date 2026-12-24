// sube la version de una extension en 0.0.1 con acarreo a las cifras de 0 a 9: 0.1.9 -> 0.2.0, 0.9.9 -> 1.0.0
// se ejecuta desde projects/<nombre>; actualiza package.json (y package-lock.json si existe); el manifiesto sale de package.json
//   node ../../scripts/bump-version.mjs               sube siempre
//   node ../../scripts/bump-version.mjs --if-released sube solo si releases/<nombre>/v-<version>/ ya existe con ficheros
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function next(version) {
  const m = version.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) throw new Error(`version no valida: ${version}`);
  let [major, minor, patch] = m.slice(1).map(Number);
  if (++patch > 9) { patch = 0; if (++minor > 9) { minor = 0; major++; } }
  return `${major}.${minor}.${patch}`;
}

const isMain = () => {
  if (!process.argv[1]) return false;
  const a = path.resolve(process.argv[1]);
  const b = path.resolve(fileURLToPath(import.meta.url));
  return process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;
};

if (isMain()) {
  const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const root = process.cwd();
  const file = path.join(root, 'package.json');
  if (!existsSync(file)) {
    console.error('uso (desde projects/<nombre>): node ../../scripts/bump-version.mjs [--if-released]');
    process.exit(2);
  }
  const pkg = JSON.parse(readFileSync(file, 'utf8'));
  const dir = path.join(repo, 'releases', pkg.name, `v-${pkg.version}`);
  if (process.argv.includes('--if-released') && !(existsSync(dir) && readdirSync(dir).length)) {
    console.log(`version ${pkg.version} sin publicar: se mantiene`);
    process.exit(0);
  }
  const to = next(pkg.version);
  const lock = path.join(root, 'package-lock.json');
  const edits = [[file, /("version":\s*")[^"]+(")/]];
  if (existsSync(lock)) edits.push([lock, /("version":\s*")[^"]+(")/]);
  for (const [f, re] of edits) {
    let s = readFileSync(f, 'utf8');
    s = s.replace(re, `$1${to}$2`); // primera aparicion: la del proyecto
    if (f === lock) s = s.replace(/("packages":\s*\{\s*"":\s*\{[^}]*?"version":\s*")[^"]+(")/, `$1${to}$2`);
    writeFileSync(f, s);
  }
  console.log(`version ${pkg.version} -> ${to}`);
}
