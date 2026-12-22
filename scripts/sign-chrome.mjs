// sube un .zip a Chrome Web Store y lo publica con la API v2
// uso (desde la raiz del repositorio):
//   node scripts/sign-chrome.mjs <nombre-extension>
// lee de projects/.env (o del entorno) sin imprimir valores:
//   CHROME_EXT_API_KEY       client id de OAuth
//   CHROME_EXT_API_SECRET    client secret de OAuth
//   CHROME_EXT_REFRESH_TOKEN refresh token con alcance chromewebstore
//   CHROME_EXT_PUBLISHER_ID  publisher id (uuid) del Chrome Web Store
//   CHROME_EXT_ID_<NOMBRE>   id de la extension (guiones bajos; por ejemplo CHROME_EXT_ID_CLEANER_TWITCH)
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const name = process.argv[2];
if (!name) {
  console.error('uso (desde la raiz): node scripts/sign-chrome.mjs <nombre-extension>');
  process.exit(2);
}

const projectDir = path.join(repo, 'projects', name);
const pkgFile = path.join(projectDir, 'package.json');
if (!existsSync(pkgFile)) {
  console.error(`error: no existe ${pkgFile}`);
  process.exit(2);
}
const pkg = JSON.parse(readFileSync(pkgFile, 'utf8'));
const version = pkg.version;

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
loadEnv();

const clientId = process.env.CHROME_EXT_API_KEY;
const clientSecret = process.env.CHROME_EXT_API_SECRET;
const refreshToken = process.env.CHROME_EXT_REFRESH_TOKEN;
const publisherId = process.env.CHROME_EXT_PUBLISHER_ID;
const idVar = `CHROME_EXT_ID_${name.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`;
const itemId = process.env[idVar] || (process.argv.length === 3 ? process.env.CHROME_EXT_ID : undefined);

if (!clientId || !clientSecret) {
  console.error('error: faltan CHROME_EXT_API_KEY y CHROME_EXT_API_SECRET (entorno o projects/.env)');
  process.exit(1);
}
if (!refreshToken) {
  console.error('error: falta CHROME_EXT_REFRESH_TOKEN (entorno o projects/.env)');
  process.exit(1);
}
if (!publisherId) {
  console.error('error: falta CHROME_EXT_PUBLISHER_ID (entorno o projects/.env)');
  process.exit(1);
}
if (!itemId) {
  console.error(`error: falta ${idVar} (id de la extension ${name} en Chrome Web Store)`);
  process.exit(1);
}

const outDir = path.join(repo, 'releases', name, `v-${version}`);
const zipFile = path.join(outDir, `${name}-chrome-${version}.zip`);

if (!existsSync(zipFile)) {
  console.log(`[chrome] no existe ${path.relative(repo, zipFile)}: se genera`);
  const build = spawnSync(process.execPath, ['tools/build.mjs', 'chrome'], { stdio: 'inherit', cwd: projectDir });
  if (build.status !== 0) process.exit(build.status ?? 1);
  const pack = spawnSync(
    process.execPath,
    ['tools/bin.mjs', 'web-ext', 'build', '-s', 'dist/chrome', '-a', outDir, '-n', path.basename(zipFile), '-o'],
    { stdio: 'inherit', cwd: projectDir },
  );
  if (pack.status !== 0) process.exit(pack.status ?? 1);
}

async function request(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const detail = data?.error?.message || text || res.statusText;
    throw new Error(`HTTP ${res.status} en ${url}: ${detail}`);
  }
  return data;
}

const tokenBody = new URLSearchParams({
  client_id: clientId,
  client_secret: clientSecret,
  refresh_token: refreshToken,
  grant_type: 'refresh_token',
});
const tokenData = await request('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: tokenBody,
});
const accessToken = tokenData.access_token;
if (!accessToken) {
  console.error('error: la respuesta de OAuth no trae access_token');
  process.exit(1);
}

const base = `https://chromewebstore.googleapis.com`;
const itemName = `publishers/${publisherId}/items/${itemId}`;

const upload = await request(`${base}/upload/v2/${itemName}:upload`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/zip',
  },
  body: readFileSync(zipFile),
});
console.log(`[${name}] subida: ${upload.uploadState || 'sin estado'}${upload.crxVersion ? ` (${upload.crxVersion})` : ''}`);
if (upload.uploadState === 'UPLOAD_IN_PROGRESS' || upload.uploadState === 'IN_PROGRESS') {
  for (let i = 0; i < 24; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    const status = await request(`${base}/v2/${itemName}:fetchStatus`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const state = status.lastAsyncUploadState;
    console.log(`[${name}] estado de subida: ${state || 'desconocido'}`);
    if (state === 'SUCCEEDED') break;
    if (state === 'FAILED') {
      console.error(`error: la subida de ${name} fallo`);
      process.exit(1);
    }
  }
} else if (upload.uploadState && upload.uploadState !== 'SUCCEEDED') {
  console.error(`error: la subida de ${name} devolvio ${upload.uploadState}`);
  process.exit(1);
}

const published = await request(`${base}/v2/${itemName}:publish`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    publishType: 'DEFAULT_PUBLISH',
    deployInfos: [{ deployPercentage: 100 }],
    skipReview: false,
    blockOnWarnings: false,
  }),
});
console.log(`[${name}] publicacion: ${published.state || 'enviada'}`);
