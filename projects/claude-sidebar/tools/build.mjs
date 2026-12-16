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

// unico origen al que accede la extension (ver README, seccion de permisos)
const CLAUDE = 'https://claude.ai/*';
const ICONS = { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png' };
const SHORTCUT = { suggested_key: { default: 'Alt+Shift+C' } };

function manifest(target) {
  const m = {
    manifest_version: 3,
    name: '__MSG_extName__',
    short_name: 'Sidebar',
    description: '__MSG_extDescription__',
    version: pkg.version,
    default_locale: 'en',
    icons: { ...ICONS, 48: 'icons/icon-48.png', 128: 'icons/icon-128.png' },
    // sin popup: el boton abre o cierra el panel
    action: { default_title: '__MSG_actionTitle__', default_icon: ICONS },
    // declarativeNetRequestWithHostAccess no muestra aviso: solo actua donde ya hay permiso de sitio
    permissions: ['storage', 'contextMenus', 'declarativeNetRequestWithHostAccess'],
    host_permissions: [CLAUDE],
    // frame.js solo actua dentro del panel (marco hijo directo de sidebar.html): informa de la url actual
    content_scripts: [
      {
        matches: [CLAUDE],
        js: ['frame.js'],
        run_at: 'document_end',
        all_frames: true,
      },
    ],
  };
  if (target === 'chrome') {
    m.minimum_chrome_version = '120';
    m.permissions.push('sidePanel');
    m.side_panel = { default_path: 'sidebar.html' };
    m.background = { service_worker: 'background.js' };
    m.commands = { _execute_action: SHORTCUT };
  } else {
    m.sidebar_action = { default_panel: 'sidebar.html', default_title: '__MSG_panelTitle__', default_icon: ICONS };
    // pagina de evento: firefox la descarga sola cuando no hay eventos que atender
    m.background = { scripts: ['background.js'] };
    m.commands = { _execute_sidebar_action: SHORTCUT };
    m.browser_specific_settings = {
      gecko: {
        id: 'claude-sidebar@rezzt.dev',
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
  await cp(path.join(root, 'src/sidebar/sidebar.html'), path.join(outdir, 'sidebar.html'));
  await writeFile(path.join(outdir, 'manifest.json'), JSON.stringify(manifest(target), null, 2));
}

async function build(target) {
  const outdir = path.join(root, 'dist', target);
  await rm(outdir, { recursive: true, force: true });
  await mkdir(outdir, { recursive: true });
  const options = {
    entryPoints: {
      background: path.join(root, 'src/background/index.ts'),
      frame: path.join(root, 'src/content/frame.ts'),
      sidebar: path.join(root, 'src/sidebar/main.ts'),
    },
    outdir,
    bundle: true,
    format: 'iife',
    target: ['chrome120', 'firefox128'],
    minify: !dev,
    sourcemap: dev ? 'inline' : false,
    legalComments: 'none',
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
