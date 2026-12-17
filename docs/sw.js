/* sw.js — offline support.
 * The app shell is local; the pose model and its WASM runtime come from the
 * versioned CDN and are cached on install, so after the first load the whole
 * pipeline runs with no network. Video never leaves the device either way.
 */
const VERSION = 'mishi-v14';
const SHELL = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './gait.js',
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

  // Navigations: cache-first on the shell so the app opens offline.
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

  const isAsset = url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'storage.googleapis.com'
    || url.origin === location.origin;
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
