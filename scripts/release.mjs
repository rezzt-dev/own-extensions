// empaqueta y firma una extension dejando los ficheros en releases/<proyecto>/v-<version>/
// se ejecuta desde la carpeta del proyecto (projects/<nombre>), que es donde esta su package.json:
//   node ../../scripts/release.mjs package   compila y genera <nombre>-chrome-<version>.zip y <nombre>-firefox-<version>.zip
//   node ../../scripts/release.mjs sign      compila firefox, firma en addons.mozilla.org (no listada) y deja <nombre>-firefox-<version>.xpi
// las claves WEB_EXT_API_KEY y WEB_EXT_API_SECRET se leen del entorno o de projects/.env (nunca se imprimen)
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = process.cwd();
const action = process.argv[2];
if (!['package', 'sign'].includes(action) || !existsSync(path.join(root, 'package.json'))) {
  console.error('uso (desde projects/<nombre>): node ../../scripts/release.mjs <package|sign>');
  process.exit(2);
}

const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const name = pkg.name;
const version = pkg.version;
const outDir = path.join(repo, 'releases', name, `v-${version}`);
const tmpDir = path.join(root, 'web-ext-artifacts');

function run(args) {
  const res = spawnSync(process.execPath, args, { stdio: 'inherit', cwd: root });
  if (res.status !== 0) process.exit(res.status ?? 1);
}
const webExt = (...args) => run([path.join(root, 'tools/bin.mjs'), 'web-ext', ...args]);

// carga projects/.env sin sobrescribir lo que ya este en el entorno
function loadEnv() {
  const file = path.join(repo, 'projects', '.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || line.trimStart().startsWith('#')) continue;
    process.env[m[1]] ??= m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

await mkdir(outDir, { recursive: true });

if (action === 'package') {
  run([path.join(root, 'tools/build.mjs')]);
  webExt('build', '-s', 'dist/chrome', '-a', outDir, '-n', `${name}-chrome-${version}.zip`, '-o');
  webExt('build', '-s', 'dist/firefox', '-a', outDir, '-n', `${name}-firefox-${version}.zip`, '-o');
} else {
  loadEnv();
  if (!process.env.WEB_EXT_API_KEY || !process.env.WEB_EXT_API_SECRET) {
    console.error('error: faltan WEB_EXT_API_KEY y WEB_EXT_API_SECRET (entorno o projects/.env)');
    process.exit(1);
  }
  run([path.join(root, 'tools/build.mjs'), 'firefox']);
  await rm(tmpDir, { recursive: true, force: true });
  webExt('sign', '--channel=unlisted', '-s', 'dist/firefox', '-a', tmpDir);
  const xpis = (await readdir(tmpDir)).filter((f) => f.endsWith('.xpi'));
  if (xpis.length !== 1) {
    console.error(`error: se esperaba un .xpi firmado en ${tmpDir} y hay ${xpis.length}`);
    process.exit(1);
  }
  await rename(path.join(tmpDir, xpis[0]), path.join(outDir, `${name}-firefox-${version}.xpi`));
  await rm(tmpDir, { recursive: true, force: true });
}

console.log(`ficheros en releases/${name}/v-${version}/`);
for (const f of await readdir(outDir)) console.log(`  ${f}`);
