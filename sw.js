'use strict';

/* GitHub Pages-safe shell cache. Scope is the directory containing this file,
   so a project page at /<repo>/ stays inside /<repo>/ rather than claiming /. */
const CACHE_PREFIX = 'ahmed-study-timer-shell-';
const CACHE_NAME = CACHE_PREFIX + '2026-12-29-v54-audio';
const SCOPE_URL = new URL(self.registration.scope);

function isInScope(url) {
  return url.origin === SCOPE_URL.origin && url.pathname.indexOf(SCOPE_URL.pathname) === 0;
}

self.addEventListener('install', function (event) {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME;
      }).map(function (key) { return caches.delete(key); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* The page posts its exact hosted URL after the worker is active. This also
   covers a standalone HTML filename at the GitHub Pages project root. */
self.addEventListener('message', function (event) {
  var data = event.data || {};
  if (data.type !== 'CACHE_APP' || typeof data.url !== 'string') return;
  var appUrl;
  try { appUrl = new URL(data.url); } catch (e) { return; }
  if (!isInScope(appUrl)) return;
  appUrl.hash = '';
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return fetch(new Request(appUrl.href, { cache: 'reload' })).then(function (response) {
        if (response && response.ok) return cache.put(appUrl.href, response.clone());
      }).catch(function () {});
    })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;
  var url = new URL(request.url);
  if (!isInScope(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { return cache.put(request, copy); }).catch(function () {});
        }
        return response;
      }).catch(function () {
        return caches.match(request).then(function (cached) {
          if (cached) return cached;
          return caches.match(url.href, { ignoreSearch: true }).then(function (fallback) {
            return fallback || new Response('The timer shell is not cached yet. Open it once while online, then try offline again.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            });
          });
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(request).then(function (response) {
      if (response && response.ok) {
        var copy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) { return cache.put(request, copy); }).catch(function () {});
      }
      return response;
    }).catch(function () { return caches.match(request); })
  );
});
