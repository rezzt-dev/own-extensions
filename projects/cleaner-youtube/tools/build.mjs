// compila la extension para chrome y firefox en dist/<navegador>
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

// unico origen donde trabaja la extension (ver README, seccion de permisos)
const YOUTUBE = 'https://www.youtube.com/*';
// el chat de los directos se carga en un iframe
const LIVE_CHAT = 'https://www.youtube.com/live_chat*';
// dominios de anuncios y analitica que bloquea la hoja de reglas estaticas `rules.json`
const TRACKING = [
  'https://*.doubleclick.net/*',
  'https://*.googlesyndication.com/*',
  'https://*.google-analytics.com/*',
  'https://*.googletagmanager.com/*',
  'https://play.google.com/*',
];

function manifest(target) {
  const m = {
    manifest_version: 3,
    name: '__MSG_extName__',
    short_name: 'Cleaner YouTube',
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
    host_permissions: [YOUTUBE, ...TRACKING],
    // reglas estaticas que bloquean telemetria, anuncios y peticiones de red sobrantes de youtube
    declarative_net_request: {
      rule_resources: [{ id: 'cleaner-network', enabled: true, path: 'rules.json' }],
    },
    // youtube.css lo aplica el navegador; content.js solo marca <html> con las piezas activas
    content_scripts: [
      {
        matches: [YOUTUBE],
        css: ['youtube.css'],
        js: ['content.js'],
        run_at: 'document_start',
      },
      // cambia el destino de los enlaces a canales dentro del evento de navegacion de youtube
      {
        matches: [YOUTUBE],
        js: ['navigate.js'],
        run_at: 'document_start',
        world: 'MAIN',
      },
      {
        matches: [LIVE_CHAT],
        css: ['youtube.css'],
        js: ['content.js'],
        run_at: 'document_start',
        all_frames: true,
      },
    ],
  };
  if (target === 'chrome') {
    m.minimum_chrome_version = '120';
  } else {
    m.browser_specific_settings = {
      gecko: {
        id: 'cleaner-youtube@rezzt.dev',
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
      navigate: path.join(root, 'src/content/navigate.ts'),
      youtube: path.join(root, 'src/content/youtube.css'),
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
