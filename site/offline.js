// Playing without a connection: saves the whole game on the device, and offers new versions and the home screen icon.
// The part that runs without the page is deploy/sw.js. It only exists on the published site, so a copy
// opened from a plain local server is never served old files.
'use strict';
(() => {
  const line = $('offline'), update = $('update'), install = $('install');
  const say = text => { line.textContent = text; line.hidden = !text; };
  const installed = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  const keep = () => navigator.storage?.persist?.().catch(() => { }); // asks the browser not to clear the game and its saves when space runs low

  // ---------- home screen icon ----------
  let ask = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; install.hidden = false; });
  addEventListener('appinstalled', () => { ask = null; install.hidden = true; keep(); });
  install.onclick = async () => { if (!ask) return; const e = ask; ask = null; install.hidden = true; e.prompt(); await e.userChoice; };
  if (installed() && !document.fullscreenElement) keep();

  // ---------- the saved copy ----------
  if (self.claude) return;
  const cannot = () => { if (location.protocol === 'https:' && navigator.onLine) say('To play offline, open this page in Chrome'); }; // browsers built into other apps often can't save a page
  if (!('serviceWorker' in navigator)) return cannot();
  const sw = navigator.serviceWorker; let wanted = false;
  sw.addEventListener('controllerchange', () => { if (wanted) location.reload(); });

  const offer = worker => { // a newer version is saved and waiting; the one being played stays until he says so
    update.hidden = false; update.onclick = () => { wanted = true; update.disabled = true; update.textContent = 'Updating…'; worker.postMessage('use the new version'); };
  };
  const watch = (reg, worker) => {
    if (!worker) return;
    const look = () => {
      if (worker.state === 'installed' && reg.active) offer(worker);
      if (worker.state === 'redundant' && !reg.active) say('Could not save the game for offline play. Reload to try again.');
    };
    worker.addEventListener('statechange', look); look();
  };

  (async () => {
    let reg, has;
    try {
      has = await sw.getRegistration(); if (has?.active) say('Ready to play offline');
      reg = await sw.register('sw.js', { updateViaCache: 'none' });
    } catch (_) { if (!has?.active) cannot(); return; }
    if (!reg.active) say('Saving the game for offline play…');
    watch(reg, reg.waiting || reg.installing); reg.addEventListener('updatefound', () => watch(reg, reg.installing));
    sw.ready.then(() => say('Ready to play offline'));
    document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.onLine) reg.update().catch(() => { }); }); // an app left open for days still hears of new versions
  })();
})();
