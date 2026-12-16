// compila la extension para chrome y firefox en dist/<navegador>
// uso: node tools/build.mjs [chrome|firefox] [--watch] [--dev]
import * as esbuild from 'esbuild';
import { appendFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildIcons } from './icons.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const watch = args.includes('--watch');
const dev = args.includes('--dev') || watch;
const picked = args.filter((a) => a === 'chrome' || a === 'firefox');
const targets = picked.length ? picked : ['chrome', 'firefox'];
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

// unico origen al que accede la extension (ver README, seccion de permisos)
const GITHUB = 'https://github.com/*';

// iconos de material-icon-theme: se generan una vez y se copian a cada navegador
const icons = await buildIcons(root);
console.log(`material-icon-theme ${icons.version}: ${icons.count} iconos`);

function manifest(target) {
  const m = {
    manifest_version: 3,
    name: '__MSG_extName__',
    short_name: 'GitHub Suite',
    description: '__MSG_extDescription__',
    version: pkg.version,
    default_locale: 'en',
    icons: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png', 48: 'icons/icon-48.png', 128: 'icons/icon-128.png' },
    action: {
      default_title: '__MSG_extName__',
      default_popup: 'popup.html',
      default_icon: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png' },
    },
    permissions: ['storage'],
    host_permissions: [GITHUB],
    // github.css lo aplica el navegador (ancho y reglas de los iconos); content.js marca <html>
    // y, solo en las paginas de codigo, pone los iconos. solo el marco superior: github no usa iframes aqui
    content_scripts: [
      {
        matches: [GITHUB],
        css: ['github.css'],
        js: ['content.js'],
        run_at: 'document_start',
      },
    ],
  };
  if (target === 'chrome') {
    m.minimum_chrome_version = '120';
    m.background = { service_worker: 'background.js' };
  } else {
    m.background = { scripts: ['background.js'] };
    m.browser_specific_settings = {
      gecko: {
        id: 'github-suite@rezzt.dev',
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
  await mkdir(path.join(outdir, 'material'), { recursive: true });
  await Promise.all([...icons.files].map(([name, data]) => writeFile(path.join(outdir, 'material', name), data)));
  await writeFile(path.join(outdir, 'manifest.json'), JSON.stringify(manifest(target), null, 2));
}

/** colores de los iconos al final de github.css (esbuild la regenera en cada compilacion) */
const appendColors = (outdir) =>
  appendFile(path.join(outdir, 'github.css'), `\n/* colores de material-icon-theme ${icons.version} (mit) */\n${icons.css}\n`);

async function build(target) {
  const outdir = path.join(root, 'dist', target);
  await rm(outdir, { recursive: true, force: true });
  await mkdir(outdir, { recursive: true });
  const options = {
    entryPoints: {
      content: path.join(root, 'src/content/index.ts'),
      github: path.join(root, 'src/content/github.css'),
      background: path.join(root, 'src/background/index.ts'),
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
    const colors = { name: 'colors', setup: (b) => b.onEnd((r) => (r.errors.length ? undefined : appendColors(outdir))) };
    const ctx = await esbuild.context({ ...options, plugins: [colors] });
    await copyStatic(outdir, target);
    await ctx.watch();
    console.log(`[${target}] vigilando cambios en src/ (ctrl+c para salir)`);
  } else {
    await esbuild.build(options);
    await appendColors(outdir);
    await copyStatic(outdir, target);
    console.log(`[${target}] listo en dist/${target}`);
  }
}

await Promise.all(targets.map(build));
