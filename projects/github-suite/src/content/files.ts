import type { SizesRequest, SizesResponse } from '../shared/messages';
import { listingDir, listingFiles, type ListingDir } from './github';
import type { Painter } from './watch';

// herramientas de fichero en el listado (sustituyen a enhanced github), pintor de watch.ts:
//   - tamaño de cada fichero: lo pide al fondo, que consulta la api de github (una vez por carpeta);
//   - descargar el fichero y copiar su contenido al portapapeles, desde la url raw de github.com.
// cada celda de fichero recibe al final un <span class="ghs-tools">; github.css decide que se ve
// segun data-ghs (sizes, tools). los glifos usan currentColor: zreader no los recolorea.

const SVG_NS = 'http://www.w3.org/2000/svg';
const TOOLS = 'ghs-tools';
/** no se copia al portapapeles nada mayor (el navegador se resiente con textos enormes) */
const MAX_COPY = 5 * 1024 * 1024;
const FEEDBACK_MS = 1500;

export interface ToolOptions {
  sizes: boolean;
  tools: boolean;
}

const t = (key: string) => chrome.i18n.getMessage(key) || key;

// glifos propios de 16 × 16 (trazo de 1,5 px), sin colores
const GLYPHS: Record<string, string> = {
  download: 'M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 11.5v2h11v-2',
  copy: 'M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3',
  ok: 'M3 8.5 6.5 12 13 4.5',
  error: 'M4 4l8 8M12 4l-8 8',
};

function glyph(name: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', `ghs-glyph ghs-glyph-${name}`);
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', GLYPHS[name]);
  svg.append(path);
  return svg;
}

function button(action: 'download' | 'copy'): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'ghs-tool';
  b.dataset.ghsAction = action;
  const label = t(action === 'download' ? 'toolDownload' : 'toolCopy');
  b.title = label;
  b.setAttribute('aria-label', label);
  b.append(glyph(action), glyph('ok'), glyph('error'));
  return b;
}

function formatSize(n: number): string {
  if (n < 1024) return `${n} B`;
  const units = ['KB', 'MB', 'GB'];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  const num = new Intl.NumberFormat(chrome.i18n.getUILanguage(), { maximumFractionDigits: v < 10 ? 1 : 0 }).format(v);
  return `${num} ${units[i]}`;
}

const dirKey = (d: ListingDir) => `${d.owner}/${d.repo}/${d.rest.join('/')}`;

export class FileTools implements Painter {
  private opts: ToolOptions = { sizes: false, tools: false };
  private readonly schedule: () => void;
  private dir = '';
  private sizes: Record<string, number> | null = null;
  private error = '';

  constructor(schedule: () => void) {
    this.schedule = schedule;
    // un solo manejador para todos los botones, en captura: la fila de github no debe navegar
    document.addEventListener('click', this.onClick, true);
  }

  setOptions(opts: ToolOptions): void {
    this.opts = opts;
  }

  clean(): void {
    for (const el of document.querySelectorAll(`.${TOOLS}`)) el.remove();
  }

  /** otro token: los tamaños (o el error) de la carpeta actual se vuelven a pedir */
  refresh(): void {
    this.dir = '';
  }

  pass(root: Element): void {
    if (!this.opts.sizes && !this.opts.tools) return;
    const dir = listingDir(location.pathname);
    if (this.opts.sizes && dir) this.loadSizes(dir);
    const rows = listingFiles(root);
    const live = new Set<Element>();
    for (const { cell, name, raw } of rows) {
      let box = cell.querySelector(`:scope > .${TOOLS}`);
      if (!box) {
        box = document.createElement('span');
        box.className = TOOLS;
        const size = document.createElement('span');
        size.className = 'ghs-size';
        box.append(size, button('download'), button('copy'));
        cell.append(box);
      }
      live.add(box);
      if ((box as HTMLElement).dataset.ghsRaw !== raw) {
        (box as HTMLElement).dataset.ghsRaw = raw;
        (box as HTMLElement).dataset.ghsName = name;
      }
      const size = this.sizes?.[name];
      const text = size === undefined ? '' : formatSize(size);
      const label = box.firstElementChild!;
      if (label.textContent !== text) label.textContent = text;
      const title = text ? '' : this.error;
      if ((label as HTMLElement).title !== title) (label as HTMLElement).title = title;
    }
    // react reutilizo la fila para una carpeta, o la quito: fuera las herramientas que sobran
    for (const box of root.querySelectorAll(`.${TOOLS}`)) if (!live.has(box)) box.remove();
  }

  private loadSizes(dir: ListingDir): void {
    const key = dirKey(dir);
    if (key === this.dir) return;
    this.dir = key;
    this.sizes = null;
    this.error = '';
    const msg: SizesRequest = { type: 'ghs:sizes', ...dir };
    chrome.runtime.sendMessage(msg).then(
      (res: SizesResponse | null) => {
        if (this.dir !== key) return;
        if (res && 'sizes' in res) this.sizes = res.sizes;
        else this.error = t(`sizeError_${res?.error ?? 'network'}`);
        this.schedule();
      },
      () => {
        if (this.dir === key) this.error = t('sizeError_network');
      },
    );
  }

  private onClick = (e: MouseEvent): void => {
    const btn = (e.target as Element | null)?.closest?.('button.ghs-tool');
    const box = btn?.closest<HTMLElement>(`.${TOOLS}`);
    if (!btn || !box?.dataset.ghsRaw) return;
    e.preventDefault();
    e.stopPropagation();
    const { ghsRaw: raw, ghsName: name = 'file' } = box.dataset;
    const action = (btn as HTMLElement).dataset.ghsAction;
    const done = (ok: boolean) => flash(btn as HTMLElement, ok);
    if (action === 'download') void download(raw, name).then(done);
    else if (action === 'copy') void copy(raw).then(done);
  };
}

function flash(btn: HTMLElement, ok: boolean): void {
  btn.dataset.ghsState = ok ? 'ok' : 'error';
  if (!ok) btn.title = t('toolFailed');
  window.setTimeout(() => {
    delete btn.dataset.ghsState;
    btn.title = btn.getAttribute('aria-label') ?? '';
  }, FEEDBACK_MS);
}

/**
 * github.com/<...>/raw/<ref>/<ruta> redirige a raw.githubusercontent.com, que permite cors.
 * credentials same-origin: la sesion de github va en la primera peticion (repositorios privados) y no
 * en la redireccion, que ya lleva su propio token en la url.
 */
async function fetchRaw(raw: string): Promise<Response> {
  const res = await fetch(raw, { credentials: 'same-origin' });
  if (!res.ok) throw new Error(String(res.status));
  return res;
}

async function download(raw: string, name: string): Promise<boolean> {
  try {
    const blob = await (await fetchRaw(raw)).blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.hidden = true;
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return true;
  } catch {
    // sin acceso desde el script (p. ej. sesion no enviada): que lo abra el navegador
    window.open(raw, '_blank', 'noopener');
    return false;
  }
}

async function copy(raw: string): Promise<boolean> {
  try {
    const res = await fetchRaw(raw);
    const length = Number(res.headers.get('content-length'));
    if (length > MAX_COPY) return false;
    const buf = await res.arrayBuffer();
    if (buf.byteLength > MAX_COPY) return false;
    const bytes = new Uint8Array(buf);
    // un byte nulo en los primeros 8 kB: fichero binario, no tiene sentido como texto
    if (bytes.subarray(0, 8192).includes(0)) return false;
    await navigator.clipboard.writeText(new TextDecoder().decode(bytes));
    return true;
  } catch {
    return false;
  }
}
