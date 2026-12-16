import type { Kind } from '../shared/messages';

/*
 * selectores de github.com: el unico modulo que conoce la estructura de la pagina.
 *
 * comprobado el 2026-12-16 contra el html y el css que sirve github, sin navegador:
 *   - listado (portada y /tree/): main#js-repo-pjax-container > ... tr.react-directory-row con
 *     svg.octicon-file / svg.octicon-file-directory-fill y el nombre en a.Link--primary[title].
 *   - arbol lateral (/tree/ y /blob/): lo pinta react en el cliente; sus clases (prc-TreeView-TreeViewItem*,
 *     ...ItemContentText) estan en el css de primer react, pero su dom no viene en el html.
 * TODO(owner): abrir un repositorio con scripts/github-suite/linux/run.sh, comprobar el arbol lateral
 * (carpetas abiertas y cerradas, aria-expanded) y anotar aqui la fecha de la prueba en vivo.
 */

/** octicons de fichero y carpeta que se sustituyen; los submodulos conservan el suyo */
export const ICON_SEL = [
  'svg.octicon-file',
  'svg.octicon-file-symlink-file',
  'svg.octicon-file-directory',
  'svg.octicon-file-directory-fill',
  'svg.octicon-file-directory-open-fill',
  'svg.octicon-file-directory-symlink',
].join(',');

/** fila de un listado (tabla react o lista clasica) o elemento del arbol lateral */
const ROW_SEL = '[role="treeitem"], tr, [role="row"]';

/** texto de un elemento del arbol (clases de primer react con y sin css modules) */
const TREE_TEXT_SEL = '[class*="TreeView-item-content-text"], [class*="TreeViewItemContentText"]';

/** enlace con el nombre en una fila del listado */
const ROW_LINK_SEL = 'a[title], [role="rowheader"] a, a.Link--primary';

/**
 * contenedor que se observa: el del repositorio, que contiene el listado y el arbol lateral.
 * turbo lo sustituye al navegar entre paginas (turbo:render); entonces se vuelve a buscar.
 */
export function codeContainer(): Element | null {
  return document.querySelector('#js-repo-pjax-container') ?? document.querySelector('main') ?? document.body;
}

export interface Item {
  kind: Kind;
  name: string;
  /** carpeta desplegada en el arbol lateral */
  open: boolean;
}

/** ultimo segmento: github agrupa carpetas con un solo hijo como «src/main/java» */
function clean(text: string | null | undefined): string | null {
  const name = text?.trim().split('/').filter(Boolean).pop();
  return name && name.length <= 255 ? name : null;
}

function treeName(item: Element): string | null {
  // solo el contenido propio del elemento, no el de sus hijos (ul[role=group])
  const own = item.querySelector(`:scope > :not([role="group"]) :is(${TREE_TEXT_SEL})`);
  if (own) return clean(own.textContent);
  const label = item.getAttribute('aria-labelledby');
  const byLabel = label && document.getElementById(label.split(' ')[0]);
  if (byLabel) return clean(byLabel.textContent);
  // github da a cada elemento el id «<ruta>-item»
  const id = item.id.replace(/-item$/, '');
  return id !== item.id ? clean(id) : null;
}

function rowName(row: Element): string | null {
  const link = row.querySelector(ROW_LINK_SEL);
  return clean(link?.getAttribute('title') || link?.textContent);
}

/** que representa un octicon de ICON_SEL, o null si no esta en un listado o arbol de ficheros */
export function describe(svg: Element): Item | null {
  const row = svg.closest(ROW_SEL);
  if (!row) return null;
  const tree = row.getAttribute('role') === 'treeitem';
  const name = tree ? treeName(row) : rowName(row);
  if (!name) return null;
  const folder = svg.matches('.octicon-file-directory, .octicon-file-directory-fill, .octicon-file-directory-open-fill, .octicon-file-directory-symlink');
  const open = folder && ((tree && row.getAttribute('aria-expanded') === 'true') || svg.matches('.octicon-file-directory-open-fill'));
  return { kind: folder ? 'd' : 'f', name, open };
}

// ---------- listado de ficheros: tamaños, descarga y copia ----------

/** fichero del listado (portada o /tree/): celda con el octicon, nombre y url raw en github.com */
export interface FileRow {
  cell: Element;
  name: string;
  raw: string;
}

/**
 * ficheros normales del listado; quedan fuera carpetas, submodulos, enlaces simbolicos y el arbol lateral.
 * hay dos celdas por fila (pantalla ancha y estrecha) y github muestra una u otra: se devuelven las dos.
 */
export function listingFiles(root: Element): FileRow[] {
  const out: FileRow[] = [];
  for (const svg of root.querySelectorAll('svg.octicon-file')) {
    const row = svg.closest('tr, [role="row"]');
    const cell = svg.parentElement;
    if (!row || !cell || row.closest('[role="tree"]')) continue;
    const name = rowName(row);
    const href = row.querySelector('a[href*="/blob/"]')?.getAttribute('href');
    const raw = href ? rawUrl(href) : null;
    if (name && raw) out.push({ cell, name, raw });
  }
  return out;
}

/** /owner/repo/blob/<ref>/<ruta> → https://github.com/owner/repo/raw/<ref>/<ruta> (sigue la sesion y los privados) */
export function rawUrl(href: string): string | null {
  try {
    const u = new URL(href, location.origin);
    if (u.origin !== 'https://github.com') return null;
    const seg = u.pathname.split('/');
    // ['', owner, repo, 'blob', ...]
    if (seg.length < 6 || seg[3] !== 'blob') return null;
    seg[3] = 'raw';
    return `${u.origin}${seg.join('/')}`;
  } catch {
    return null;
  }
}

/** carpeta que muestra el listado: portada (rest vacio) o /tree/<ref>/<ruta> (rest = ref y ruta, sin separar) */
export interface ListingDir {
  owner: string;
  repo: string;
  rest: string[];
}

export function listingDir(pathname: string): ListingDir | null {
  const seg = pathname.split('/').filter(Boolean);
  let rest: string[];
  try {
    rest = seg.slice(3).map(decodeURIComponent);
  } catch {
    return null;
  }
  const [owner, repo] = seg;
  if (!owner || !repo) return null;
  if (seg.length === 2) return { owner, repo, rest: [] };
  return seg[2] === 'tree' && rest.length ? { owner, repo, rest } : null;
}
