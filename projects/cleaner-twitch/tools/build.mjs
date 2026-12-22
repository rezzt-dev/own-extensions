// compila la extensión para chrome y firefox en dist/<navegador>
// uso: node tools/build.mjs [chrome|firefox] [--watch] [--dev]
import * as esbuild from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const watch = args.includes('--watch');
const dev = args.includes('--dev') || watch;
const picked = args.filter((a) => a === 'chrome' || a === 'firefox');
const targets = picked.length ? picked : ['chrome', 'firefox'];
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

// único origen donde trabaja la extensión (ver README, sección de permisos)
const TWITCH = 'https://www.twitch.tv/*';
// dominios de anuncios y analítica que bloquea la hoja de reglas estáticas `rules.json`
const TRACKING = [
  'https://spade.twitch.tv/*',
  'https://countess.twitch.tv/*',
  'https://client-event-reporter.twitch.tv/*',
  'https://*.amazon-adsystem.com/*',
  'https://*.doubleclick.net/*',
  'https://*.googlesyndication.com/*',
];

function manifest(target) {
  const m = {
    manifest_version: 3,
    name: '__MSG_extName__',
    short_name: 'Cleaner Twitch',
    description: '__MSG_extDescription__',
    version: pkg.version,
    default_locale: 'en',
    icons: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png', 48: 'icons/icon-48.png', 128: 'icons/icon-128.png' },
    action: {
      default_title: '__MSG_extName__',
      default_popup: 'popup.html',
      default_icon: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png' },
    },
    permissions: ['storage', 'declarativeNetRequest'],
    host_permissions: [TWITCH, ...TRACKING],
    // reglas estáticas que bloquean telemetría y anuncios de Twitch y de sus proveedores
    declarative_net_request: {
      rule_resources: [{ id: 'cleaner-network', enabled: true, path: 'rules.json' }],
    },
    // twitch.css lo aplica el navegador; content.js marca <html> con las piezas activas
    // y pone atributos propios en los elementos que dependen del texto o de la estructura
    content_scripts: [
      {
        matches: [TWITCH],
        css: ['twitch.css'],
        js: ['content.js'],
        run_at: 'document_start',
      },
    ],
  };
  if (target === 'chrome') {
    m.minimum_chrome_version = '120';
  } else {
    m.browser_specific_settings = {
      gecko: {
        id: 'cleaner-twitch@rezzt.dev',
        strict_min_version: '128.0',
        data_collection_permissions: { required: ['none'] },
      },
    };
  }
  return m;
}

async function copyStatic(outdir, target) {
  await cp(path.join(root, 'src/_locales'), path.join(outdir, '_locales'), { recursive: true });
  await mkdir(path.join(outdir, 'icons'), { recursive: true });
  for (const n of [16, 32, 48, 128]) {
    await cp(path.join(root, `src/icons/icon-${n}.png`), path.join(outdir, `icons/icon-${n}.png`));
  }
  await cp(path.join(root, 'src/popup/popup.html'), path.join(outdir, 'popup.html'));
  await cp(path.join(root, 'src/rules.json'), path.join(outdir, 'rules.json'));
  await writeFile(path.join(outdir, 'manifest.json'), JSON.stringify(manifest(target), null, 2));
}

async function build(target) {
  const outdir = path.join(root, 'dist', target);
  await rm(outdir, { recursive: true, force: true });
  await mkdir(outdir, { recursive: true });
  const options = {
    entryPoints: {
      content: path.join(root, 'src/content/index.ts'),
      twitch: path.join(root, 'src/content/twitch.css'),
      popup: path.join(root, 'src/popup/main.tsx'),
    },
    outdir,
    bundle: true,
    format: 'iife',
    target: ['chrome120', 'firefox128'],
    minify: !dev,
    sourcemap: dev ? 'inline' : false,
    legalComments: 'none',
    jsx: 'automatic',
    jsxImportSource: 'preact',
    define: { __TARGET__: JSON.stringify(target) },
    logLevel: 'info',
  };
  if (watch) {
    const ctx = await esbuild.context(options);
    await copyStatic(outdir, target);
    await ctx.watch();
    console.log(`[${target}] vigilando cambios en src/ (ctrl+c para salir)`);
  } else {
    await esbuild.build(options);
    await copyStatic(outdir, target);
    console.log(`[${target}] listo en dist/${target}`);
  }
}

await Promise.all(targets.map(build));
