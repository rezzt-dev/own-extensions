import { videosUrl } from '../shared/channel';

// se ejecuta en el contexto de la pagina (world: MAIN), porque hay que cambiar el destino que youtube
// lee en su propio evento. no tiene acceso a las api de la extension: el ajuste se lee de data-cy.
// evento y parametros comprobados en vivo el 2026-12-25.

/** parametro con el que youtube pide la pestaña videos de un canal */
const VIDEOS_PARAMS = 'EgZ2aWRlb3PyBgQKAjoA';

interface Endpoint {
  commandMetadata?: { webCommandMetadata?: { url?: string } };
  browseEndpoint?: { browseId?: string; params?: string };
}

window.addEventListener(
  'yt-navigate',
  (e) => {
    if (!document.documentElement.matches('[data-cy~="chvideos"]')) return;
    const detail = (e as CustomEvent<{ endpoint?: Endpoint } | null>).detail;
    const endpoint = detail?.endpoint;
    const meta = endpoint?.commandMetadata?.webCommandMetadata;
    if (!detail || !endpoint?.browseEndpoint || !meta?.url) return;
    const url = videosUrl(meta.url);
    if (!url) return;
    // copia: el objeto original es el del enlace y no debe quedar cambiado si se apaga el ajuste
    detail.endpoint = {
      ...endpoint,
      commandMetadata: { ...endpoint.commandMetadata, webCommandMetadata: { ...meta, url } },
      browseEndpoint: { ...endpoint.browseEndpoint, params: VIDEOS_PARAMS },
    };
  },
  true,
);
