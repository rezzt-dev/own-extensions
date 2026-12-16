declare module '*.css';

/** navegador de destino, fijado por esbuild en la compilacion */
declare const __TARGET__: 'chrome' | 'firefox';

/** api exclusiva de firefox (no esta en @types/chrome); solo se usa en la compilacion de firefox */
declare const browser: {
  sidebarAction: {
    open(): Promise<void>;
    toggle(): Promise<void>;
  };
};
