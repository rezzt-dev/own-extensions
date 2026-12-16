// descarga hojas de estilo de otros origenes, que el content script no puede leer por cors

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_ENTRIES = 80;
const cache = new Map<string, Promise<string | null>>();

async function download(url: string): Promise<string | null> {
  const res = await fetch(url, { credentials: 'omit', cache: 'force-cache', redirect: 'follow' });
  if (!res.ok) return null;
  const type = res.headers.get('content-type') ?? '';
  // solo se aceptan respuestas que puedan ser css
  if (type && !/css|text\/plain|octet-stream/i.test(type)) return null;
  const text = await res.text();
  return text.length > MAX_BYTES ? null : text;
}

function getCss(url: string): Promise<string | null> {
  let p = cache.get(url);
  if (p) {
    cache.delete(url);
    cache.set(url, p);
    return p;
  }
  p = download(url).catch(() => null);
  cache.set(url, p);
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  return p;
}

chrome.runtime.onMessage.addListener((msg: unknown, sender, sendResponse) => {
  const m = msg as { type?: string; url?: unknown };
  if (m?.type !== 'zr:fetch' || typeof m.url !== 'string' || !sender.tab) return;
  if (!/^https?:\/\//i.test(m.url)) {
    sendResponse(null);
    return;
  }
  getCss(m.url).then(sendResponse);
  return true;
});
