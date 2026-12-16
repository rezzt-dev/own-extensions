/** 'f' fichero, 'd' carpeta */
export type Kind = 'f' | 'd';

/**
 * ids de icono de un nombre: [cerrado, abierto, claro cerrado, claro abierto].
 * los ficheros solo tienen el primero (y el claro si el tema lo define); las carpetas, los cuatro posibles.
 */
export type Entry = [string, string | null, string | null, string | null];

/** nodo de un <symbol>: [etiqueta, atributos, hijos] tal como lo genera tools/icons.mjs */
export type SvgNode = [string, Record<string, string>, SvgNode[]?];

export interface IconsRequest {
  type: 'ghs:icons';
  /** nombres a resolver */
  items: [Kind, string][];
  /** ids cuyos simbolos ya estan en el sprite de la pagina */
  have: string[];
}

export interface IconsResponse {
  /** misma longitud y orden que items */
  entries: Entry[];
  /** simbolos que faltaban en la pagina */
  symbols: Record<string, SvgNode>;
}

/** tamaños de los ficheros de una carpeta del listado */
export interface SizesRequest {
  type: 'ghs:sizes';
  owner: string;
  repo: string;
  /** segmentos tras /tree/ (ref y ruta juntos, porque la ref puede llevar «/»); vacio en la portada */
  rest: string[];
}

/** rate: limite de la api agotado; notfound: no existe o es privado sin token; auth: token no valido */
export type SizesError = 'rate' | 'notfound' | 'auth' | 'network';

export type SizesResponse = { sizes: Record<string, number> } | { error: SizesError };

// limites de un mensaje: el fondo descarta lo que los supere
export const MAX_ITEMS = 2000;
export const MAX_NAME = 255;
