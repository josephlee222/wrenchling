// Keeps a complete copy of one version of the game on the device and always plays from that copy.
// deploy/pack.js fills in VERSION and FILES when the site is published.
'use strict';
const VERSION = '__VERSION__', FILES = {/*__FILES__*/}; // file name: its SHA-256
const CACHE = 'wrenchling-' + VERSION, HOME = new URL('index.html', registration.scope).href;

const hex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('');
async function fetchFile(cache, name, hash) {
  const home = new URL(name, registration.scope).href;
  for (const k of await caches.keys()) { // a file that did not change is taken from the version already on the device, or from the page that has just loaded it
    const had = k.startsWith('wrenchling-') && k !== CACHE && await (await caches.open(k)).match(home); if (!had) continue;
    const body = await had.arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-256', body)) === hash) return cache.put(home, new Response(body, { headers: { 'content-type': had.headers.get('content-type') || '' } }));
  }
  const page = name.endsWith('.html'), from = page ? name.replace(/html$/, 'raw') : name; // Cloudflare adds its own scripts to web pages on the way, so the page is fetched from a copy it leaves alone
  const r = await fetch(`${from}?v=${hash.slice(0, 12)}`, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${name}: ${r.status}`);
  const body = await r.arrayBuffer();
  if (hex(await crypto.subtle.digest('SHA-256', body)) !== hash) throw new Error(`${name} is not the published file`); // a Wi-Fi login page, or a half-published update
  await cache.put(home, new Response(body, { headers: { 'content-type': page ? 'text/html; charset=utf-8' : r.headers.get('content-type') || '' } }));
}

// All files or none: if one fails, this version is dropped and the one already on the device carries on.
addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  try { await Promise.all(Object.entries(FILES).map(([name, hash]) => fetchFile(cache, name, hash))); } catch (err) { await caches.delete(CACHE); throw err; }
})()));

addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('wrenchling-') && k !== CACHE) await caches.delete(k);
  await clients.claim();
})()));

addEventListener('message', e => { if (e.data === 'use the new version') skipWaiting(); });

addEventListener('fetch', e => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? HOME : url.origin + url.pathname;
  e.respondWith((async () => (await (await caches.open(CACHE)).match(key)) || fetch(e.request))());
});
