import { codeContainer } from './github';

// el unico MutationObserver de la extension, acotado al contenedor del repositorio.
// no recorre los cambios: solo programa una pasada de cada pintor (iconos, herramientas de fichero),
// como mucho una por fotograma. la primera tras cada enganche espera a que la pagina este ociosa para
// no interferir con la hidratacion de react. sin setInterval ni sondeos.

const OBSERVE: MutationObserverInit = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['aria-expanded', 'title'],
};

export interface Painter {
  /** recorre el contenedor y deja el dom como debe estar; ha de ser idempotente */
  pass(root: Element): void;
}

export class Watcher {
  private container: Element | null = null;
  private readonly observer = new MutationObserver(() => this.schedule());
  private frame = 0;
  private idle = 0;
  private settled = false;
  private readonly painters: Painter[] = [];

  add(painter: Painter): void {
    this.painters.push(painter);
  }

  /** engancha el observador al contenedor actual (al cargar y tras cada navegacion) */
  attach(): void {
    const root = codeContainer();
    if (root !== this.container) {
      this.observer.disconnect();
      this.container = root;
      this.settled = false;
      if (root) this.observer.observe(root, OBSERVE);
    }
    this.schedule();
  }

  detach(): void {
    this.observer.disconnect();
    this.container = null;
    cancelAnimationFrame(this.frame);
    cancelIdleCallback(this.idle);
    this.frame = this.idle = 0;
  }

  /** pide una pasada (los pintores lo llaman cuando les llega una respuesta del fondo) */
  schedule = (): void => {
    if (!this.container || this.frame || this.idle) return;
    if (this.settled) this.frame = requestAnimationFrame(this.run);
    else this.idle = requestIdleCallback(this.run, { timeout: 1000 });
  };

  private run = (): void => {
    this.frame = this.idle = 0;
    this.settled = true;
    const root = this.container;
    if (!root) return;
    // turbo sustituyo el contenedor: se busca el nuevo
    if (!root.isConnected) {
      this.attach();
      return;
    }
    for (const p of this.painters) p.pass(root);
  };
}
