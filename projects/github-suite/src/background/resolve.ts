import type { Entry, Kind } from '../shared/messages';

/** material/map.json tal como lo escribe tools/icons.mjs */
export interface IconMap {
  version: string;
  file: string;
  folder: string;
  ids: string[];
  fileNames: Record<string, string>;
  fileExtensions: Record<string, string>;
  folderNames: Record<string, string>;
}

/** variantes que material-icon-theme añade a cada carpeta (.src, _src, -src, __src__); misma regla que tools/icons.mjs */
export function baseFolderName(name: string): string {
  const m = /^__(.+)__$/.exec(name);
  if (m) return m[1];
  return /^[._-]/.test(name) ? name.slice(1) : name;
}

/**
 * nombre → icono con las reglas del tema en vscode:
 *   ficheros: nombre exacto; despues extensiones de la mas larga a la mas corta (app.spec.ts → spec.ts → ts).
 *   carpetas: nombre exacto o sin prefijo; la abierta es siempre <id>-open.
 *   variante para temas claros: <id>_light, si el tema la define.
 * las tablas pasan a Map para que nombres como «constructor» no lleguen al prototipo.
 */
export class Resolver {
  private readonly ids: Set<string>;
  private readonly names: Map<string, string>;
  private readonly exts: Map<string, string>;
  private readonly folders: Map<string, string>;
  private readonly map: IconMap;

  constructor(map: IconMap) {
    this.map = map;
    this.ids = new Set(map.ids);
    this.names = new Map(Object.entries(map.fileNames));
    this.exts = new Map(Object.entries(map.fileExtensions));
    this.folders = new Map(Object.entries(map.folderNames));
  }

  has(id: string): boolean {
    return this.ids.has(id);
  }

  file(name: string): string {
    const n = name.toLowerCase();
    const exact = this.names.get(n);
    if (exact) return exact;
    for (let i = n.indexOf('.'); i >= 0; i = n.indexOf('.', i + 1)) {
      const hit = this.exts.get(n.slice(i + 1));
      if (hit) return hit;
    }
    return this.map.file;
  }

  folder(name: string): string {
    const n = name.toLowerCase();
    return this.folders.get(n) ?? this.folders.get(baseFolderName(n)) ?? this.map.folder;
  }

  private light(id: string | null): string | null {
    return id && this.ids.has(`${id}_light`) ? `${id}_light` : null;
  }

  entry(kind: Kind, name: string): Entry {
    if (kind === 'f') {
      const id = this.file(name);
      return [id, null, this.light(id), null];
    }
    const id = this.folder(name);
    const open = this.ids.has(`${id}-open`) ? `${id}-open` : null;
    return [id, open, this.light(id), this.light(open)];
  }
}
