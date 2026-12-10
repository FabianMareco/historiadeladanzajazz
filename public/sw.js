/*
 * Service worker de Historia de la Danza Jazz: uso sin conexión en clase.
 *
 * - Al instalarse guarda las páginas principales y los archivos que necesitan.
 * - Páginas: primero la red (siempre lo último publicado); sin conexión, la copia guardada.
 * - Archivos de Next (/_next/static, con hash en el nombre): primero la copia guardada.
 * - Nunca guarda la administración ni pedidos a otros dominios (Firebase, YouTube…).
 */
const VERSION = 'v2';
const PAGES = `paginas-${VERSION}`;
const STATIC = `archivos-${VERSION}`;
const CORE = ['/', '/tablero', '/presentar', '/mapa', '/linaje', '/raices', '/estilos', '/bibliografia', '/estudio'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const pages = await caches.open(PAGES);
      const files = await caches.open(STATIC);
      for (const url of CORE) {
        try {
          const res = await fetch(url, { credentials: 'same-origin' });
          if (!res.ok) continue;
          const html = await res.clone().text();
          await pages.put(url, res);
          // Los scripts y estilos de cada página, para que funcione sin red
          const assets = [...new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || [])];
          await Promise.all(assets.map((a) => files.add(a).catch(() => undefined)));
        } catch {
          // Sin red durante la instalación: se guarda al navegar
        }
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([PAGES, STATIC]);
      for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

// Página que se muestra si se pide algo que no se guardó antes de quedarse sin red
const offlinePage = () =>
  new Response(
    `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sin conexión · Historia de la Danza Jazz</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#c9a679;font-family:system-ui,sans-serif;color:#1d1712">
<main style="background:#fbf7ef;max-width:26rem;margin:1rem;padding:2rem;box-shadow:0 10px 30px #0003;transform:rotate(-1deg)">
<h1 style="margin-top:0">Sin conexión</h1>
<p>Esta página no quedó guardada para usarla sin internet. Las que ya visitaste, y las secciones principales, siguen disponibles:</p>
<p><a href="/tablero">Tablero</a> · <a href="/presentar">Presentar</a> · <a href="/mapa">Mapa</a> · <a href="/linaje">Linaje</a> · <a href="/estudio">Estudio</a></p>
</main></body></html>`,
    { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } },
  );

const isAdmin = (url) => /^\/(?:(?:en|pt)\/)?admin(?:\/|$)/.test(url.pathname);

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || isAdmin(url)) return;

  // Archivos con hash: no cambian nunca
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  // Navegación: red primero, copia guardada si no hay conexión
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(PAGES);
        try {
          const res = await fetch(req);
          if (res.ok && res.headers.get('content-type')?.includes('text/html')) cache.put(url.pathname, res.clone());
          return res;
        } catch {
          return (await cache.match(url.pathname)) || offlinePage();
        }
      })(),
    );
    return;
  }

  // Íconos, fuentes e imágenes propias: copia guardada y se actualiza en segundo plano
  if (/\.(?:png|jpe?g|webp|svg|ico|woff2?)$/.test(url.pathname) || url.pathname.startsWith('/_next/image')) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        const fresh = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => hit);
        return hit || fresh;
      }),
    );
  }
});
