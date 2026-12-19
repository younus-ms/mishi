/* sw.js — offline support.
 * The app shell is local; the pose model and its WASM runtime come from the
 * versioned CDN and are cached on install, so after the first load the whole
 * pipeline runs with no network. Video never leaves the device either way.
 *
 * Security review 2026-12-18:
 *  - the shell list now names only files that exist in this folder (it used to
 *    list app.js, gait.js and style.css, which are not shipped, so the install
 *    step always failed on three 404s);
 *  - only the shell and the two pinned CDN origins are ever cached, so a
 *    response from anywhere else cannot end up in the cache;
 *  - VERSION is bumped so every installed copy drops the old cache.
 */
const VERSION = 'mishi-v18';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
];
const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0';
const ASSETS = [
  CDN + '/vision_bundle.mjs',
  CDN + '/wasm/vision_wasm_internal.js',
  CDN + '/wasm/vision_wasm_internal.wasm',
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
];
const CACHEABLE_HOSTS = ['cdn.jsdelivr.net', 'storage.googleapis.com'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // Individual puts: one slow or blocked asset must not abort the install.
    await Promise.all([...SHELL, ...ASSETS].map(async (url) => {
      try {
        const res = await fetch(url, { mode: url.startsWith('http') ? 'cors' : 'same-origin' });
        if (res.ok) await cache.put(url, res);
      } catch (e) { /* offline-first install can partially fail; runtime caching covers it */ }
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Navigations: network first so a new build shows up, cache only as fallback.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const hit = await cache.match('./index.html');
      try {
        return await fetch(req);
      } catch (e) {
        return hit || Response.error();
      }
    })());
    return;
  }

  const isAsset = CACHEABLE_HOSTS.includes(url.hostname) || url.origin === location.origin;
  if (!isAsset) return;

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && (res.type === 'basic' || res.type === 'cors')) {
        cache.put(req, res.clone());
      }
      return res;
    } catch (e) {
      return hit || Response.error();
    }
  })());
});
