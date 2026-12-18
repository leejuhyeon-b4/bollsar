const CACHE_VERSION = 'v101';
const CACHE_PREFIX = 'bollsar-';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const LEGACY_CACHE_PREFIXES = ['hongcal-', 'aebaeryeok-'];

const APP_SHELL = [
  './',
  './index.html',
  './settlement.html',
  './settlement-app.js',
  './settlement-export.html',
  './settlement-export.js',
  './seat-lines.js',
  './venues/seat-maps.js',
  './manifest.json',
  './productions/elisabeth-2026-6th/data/schedule.js',
  './productions/elisabeth-2026-6th/data/seat-map.js',
  './productions/kinky-boots-2025-2026-7th/data/schedule.js',
  './productions/kinky-boots-2025-2026-7th/data/seat-map.js',
  './productions/kinky-boots-2024-2025-6th/data/schedule.js',
  './productions/kinky-boots-2024-2025-6th/data/seat-map.js',
  './themes/kinky-boots-2024-2025-6th-lola/scheduletab/view.js',
  './themes/kinky-boots-2024-2025-6th-lola/scheduletab/theme.css',
  './themes/kinky-boots-2024-2025-6th-lola/scheduletab/lola-viewer.js',
  './themes/kinky-boots-2024-2025-6th-lola/scheduletab/lola-viewer.css',
  './themes/kinky-boots-2024-2025-6th-lola/settlement/theme.css',
  './themes/kinky-boots-2024-2025-6th-lola/settlement/export.html',
  './themes/kinky-boots-2024-2025-6th-lola/settlement/export.js',
  './themes/kinky-boots-2024-2025-6th-lola/settlement/export.css',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/hong.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/hoyoung.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/seokhoon.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/jaebeom.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/sungkyu.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/seokyung.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/euntae.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/jaerim.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/hwanhee.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/hana.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/jiwoo.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/changseok.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/jaehyun.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/jeonjaehyun.webp',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/eunyoung.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/yoonha.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-03.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-04.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-05.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-06.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-07.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-08.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-09.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-10.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-11.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-12.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-13.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-14.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-15.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-16.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-17.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-18.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-19.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-20.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-21.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-22.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-23.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-24.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-25.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-26.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-27.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-28.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-29.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-30.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-31.png',
  './themes/kinky-boots-2024-2025-6th-lola/assets/cast/supporting-32.png',
  './themes/kinky-boots-2025-2026-7th-lola/scheduletab/theme.css',
  './themes/kinky-boots-2025-2026-7th-lola/scheduletab/view.js',
  './themes/kinky-boots-2025-2026-7th-lola/scheduletab/lola-viewer.css',
  './themes/kinky-boots-2025-2026-7th-lola/scheduletab/lola-viewer.js',
  './themes/kinky-boots-2025-2026-7th-lola/settlement/theme.css',
  './themes/kinky-boots-2025-2026-7th-lola/assets/three/three.module.js',
  './themes/kinky-boots-2025-2026-7th-lola/assets/three/three.core.js',
  './themes/kinky-boots-2025-2026-7th-lola/assets/three/GLTFLoader.js',
  './themes/kinky-boots-2025-2026-7th-lola/assets/three/BufferGeometryUtils.js',
  './themes/kinky-boots-2025-2026-7th-lola/assets/three/lola.glb',
  './data.js',
  './theme-registry.js',
  './production-loader.js',
  './schedule-app.js',
  './themes/elisabeth-2026-6th-lucheni/scheduletab/view.js',
  './pwa-install.js',
  './themes/elisabeth-2026-6th-lucheni/fonts/fonts.css',
  './themes/elisabeth-2026-6th-lucheni/settlement/export.css',
  './themes/elisabeth-2026-6th-lucheni/settlement/export.html',
  './themes/elisabeth-2026-6th-lucheni/settlement/export.js',
  './themes/kinky-boots-2025-2026-7th-lola/settlement/export.css',
  './themes/kinky-boots-2025-2026-7th-lola/assets/settlement/kinky-resume-paper-v3.png',
  './themes/kinky-boots-2025-2026-7th-lola/assets/settlement/kinky-title-red-glitter.png',
  './themes/kinky-boots-2025-2026-7th-lola/assets/settlement/kinky-id-photo.jpg',
  './themes/kinky-boots-2025-2026-7th-lola/assets/settlement/portrait-crops.js',
  './themes/kinky-boots-2025-2026-7th-lola/assets/settlement/portrait-text-cleanup.png',
  './themes/elisabeth-2026-6th-lucheni/settlement/theme.css',
  './assets/common/gsap.min.js',
  './assets/common/html2canvas-1.4.1.min.js',
  './themes/elisabeth-2026-6th-lucheni/fonts/cafe24ssurroundair-400.woff2',
  './themes/elisabeth-2026-6th-lucheni/fonts/hahmlet-400.woff2',
  './themes/elisabeth-2026-6th-lucheni/fonts/hahmlet-700.woff2',
  './themes/elisabeth-2026-6th-lucheni/fonts/playfair-700.woff2',
  './themes/elisabeth-2026-6th-lucheni/fonts/playfair-700i.woff2',
  './themes/elisabeth-2026-6th-lucheni/fonts/playfair-900.woff2',
  './themes/elisabeth-2026-6th-lucheni/fonts/plexmono-500.woff2',
  './themes/elisabeth-2026-6th-lucheni/fonts/plexmono-600.woff2',
  './themes/elisabeth-2026-6th-lucheni/fonts/unifraktur-400.woff2',
  './themes/elisabeth-2026-6th-lucheni/assets/settlement/settlement-export-background.png',
  './productions/elisabeth-2026-6th/cast/강홍석.jpg',
  './themes/elisabeth-2026-6th-lucheni/assets/scheduletab/lead-photo.jpg',
  './assets/common/icon-192.png',
  './assets/common/icon-512.png',
  './assets/common/apple-touch-icon.png',
  './themes/elisabeth-2026-6th-lucheni/assets/scheduletab/universe-show-calendar-photo.jpg',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL.map(path => new Request(new URL(path, self.location.href), { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => (
            (key.startsWith(CACHE_PREFIX) || LEGACY_CACHE_PREFIXES.some(prefix => key.startsWith(prefix)))
            && key !== CACHE_NAME
          ))
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
    return;
  }

  if (new URL(request.url).origin === self.location.origin) {
    event.respondWith(cacheFirst(request));
  }
});

async function networkFirstPage (request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;

    const url = new URL(request.url);
    const fallback = url.pathname.endsWith('/settlement.html')
      ? './settlement.html'
      : './index.html';
    return cache.match(fallback);
  }
}

async function cacheFirst (request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) {
    cache.put(request, response.clone());
  }
  return response;
}
