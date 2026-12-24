// What the web page does for the game: a copy to play without a connection, new versions, the home screen icon and the full screen.
// The title screen shows it: scripts/page.gd reads self.wrench and calls please(). The part that runs without the page is deploy/sw.js.
// It only exists on the published site. Anywhere else, such as in a Claude artifact, there is simply nothing to show.
'use strict';
(() => {
  const root = document.documentElement, installed = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches && !document.fullscreenElement;
  let ask = null, fresh = null, wanted = false;
  const DO = {
    update() { if (!fresh) return; wanted = true; tell({ update: false, note: 'Updating…' }); fresh.postMessage('use the new version'); },
    async install() { if (!ask) return; const e = ask; ask = null; tell({ install: false }); e.prompt(); await e.userChoice; },
    async full() { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await root.requestFullscreen(); await screen.orientation?.lock?.('landscape'); } } catch (_) { } } // a computer has nothing to turn
  };
  const page = self.wrench = { note: '', update: false, install: false, full: !!document.fullscreenEnabled && !installed(), changed: null, please: what => { DO[what]?.(); } };
  const tell = news => { Object.assign(page, news); page.changed?.(); };
  const keep = () => navigator.storage?.persist?.().catch(() => { }); // asks the browser not to clear the game and its saves when space runs low

  // ---------- home screen icon ----------
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; tell({ install: true }); });
  addEventListener('appinstalled', () => { ask = null; tell({ install: false }); keep(); });
  if (installed()) keep();

  // ---------- the saved copy ----------
  const cannot = () => { if (location.protocol === 'https:' && navigator.onLine) tell({ note: 'To play offline, open this page in Chrome' }); }; // browsers built into other apps often can't save a page
  const watch = (reg, worker) => {
    if (!worker) return;
    const look = () => {
      if (worker.state === 'installed' && reg.active) { fresh = worker; tell({ update: true }); } // the version being played stays until the player says so
      if (worker.state === 'redundant' && !reg.active) tell({ note: 'Could not save the game for offline play. Reload to try again.' });
    };
    worker.addEventListener('statechange', look); look();
  };

  // On the first visit the page downloads the two big files in one piece and hands a copy to deploy/sw.js, in a cache of its own. So they are
  // never downloaded twice, however small the browser's own memory for downloads is. Later visits read them straight from the saved copy.
  const able = () => !self.claude && 'serviceWorker' in navigator && self.isSecureContext, handed = [];
  page.first = () => { try { return able() && !navigator.serviceWorker.controller; } catch (_) { return false; } }; // a page inside another one may not even ask
  page.hand = async (href, r, came) => { // came: hears how many bytes arrived. Returns the file for the page to use
    const parts = [], reader = r.body.getReader(), type = r.headers.get('content-type') || '';
    for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); came(value.length); }
    const all = new Blob(parts, { type }), file = () => new Response(all, { headers: { 'content-type': type } });
    handed.push(caches.open('wrenchling-first-visit').then(c => c.put(href.split('?')[0], file())).catch(() => { })); return file();
  };

  page.save = async () => { // called once the game runs, so that saving it doesn't slow down the first start
    if (self.claude) return;
    if (!able()) return cannot();
    await Promise.all(handed);
    let sw, reg, has; try { sw = navigator.serviceWorker; } catch (_) { return; }
    sw.addEventListener('controllerchange', () => { if (wanted) location.reload(); });
    try {
      has = await sw.getRegistration(); if (has?.active) tell({ note: 'Ready to play offline' });
      reg = await sw.register('sw.js', { updateViaCache: 'none' });
    } catch (_) { if (!has?.active) cannot(); return; }
    if (!reg.active) tell({ note: 'Saving the game for offline play…' });
    watch(reg, reg.waiting || reg.installing); reg.addEventListener('updatefound', () => watch(reg, reg.installing));
    sw.ready.then(() => tell({ note: 'Ready to play offline' }));
    if (reg.active && navigator.onLine) reg.update().catch(() => { }); // browsers look for a new version by themselves, but some wait until the page is idle, and a game never is
    document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.onLine) reg.update().catch(() => { }); }); // a game left open for days still hears of new versions
  };
})();
