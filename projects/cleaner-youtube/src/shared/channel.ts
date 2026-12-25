// rutas de la portada de un canal: /@nombre, /channel/<id>, /c/<nombre> y /user/<nombre>.
// la pestaña «inicio» usa /featured, asi que no entra aqui y se puede seguir abriendo a mano.
const CHANNEL_ROOT = /^(\/(?:@[^/?#]+|(?:channel|c|user)\/[^/?#]+))\/?(?=[?#]|$)/;

/** ruta de la pestaña videos si `url` (relativa) es la portada de un canal, o null si no lo es */
export function videosUrl(url: string): string | null {
  return CHANNEL_ROOT.test(url) ? url.replace(CHANNEL_ROOT, '$1/videos') : null;
}
