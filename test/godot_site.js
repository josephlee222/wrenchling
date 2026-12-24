// The Godot version as a website: does it play with no connection, take updates, survive a bad download, and take over from the first game?
// Make it first: godot/tools/build.sh Browser. Then: node godot_site.js [names]
// Uses the real deploy/pack.js, and a small server that behaves like the real one and can be switched off.
const { chromium } = require('playwright-core'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib'), { execFileSync } = require('child_process');
const GAME = path.join(__dirname, '../godot/build/web'), FIRST = path.join(__dirname, '../site'), PACK = path.join(__dirname, '../deploy/pack.js'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'wrench-')); let bad = 0; const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
const pack = (from, name) => { const out = path.join(temp, name); console.log(execFileSync('node', [PACK, from, out]).toString().trim()); return out; };
const web = { root: '', down: false, spoil: null, sent: [], outside: [] };
const srv = http.createServer((q, r) => {
  if (web.down) return q.socket.destroy(); const u = q.url.split('?')[0], f = path.join(web.root, u === '/' ? 'index.html' : u);
  if (web.spoil && u.endsWith(web.spoil)) { r.setHeader('content-type', 'text/html'); return r.end('<h1>Sign in to this Wi-Fi</h1>'); }
  if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } const s = fs.statSync(f), tag = `"${s.size}-${s.mtimeMs}"`;
  r.setHeader('content-type', TYPES[path.extname(f)] || 'text/plain'); r.setHeader('etag', tag); r.setHeader('cache-control', /\.(js|css|woff2|png)$/.test(f) ? 'max-age=2678400' : 'no-cache');
  if (q.headers['if-none-match'] === tag) { r.statusCode = 304; return r.end(); }
  web.sent.push(u); let body = fs.readFileSync(f); if (f.endsWith('.html')) body = Buffer.from(body.toString().replace('</body>', '<script>self.ADDED = 1</script></body>')); // like Cloudflare, it slips its own script into web pages
  if (/\.(js|html|txt|wasm)$/.test(f)) { r.setHeader('content-encoding', 'gzip'); body = zlib.gzipSync(body, { level: 1 }); } r.end(body);
});
const PHONE = { viewport: { width: 412, height: 780 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36' };
const listen = p => { p.on('pageerror', e => check(false, 'page error: ' + e.message)); p.on('console', m => { if (/SCRIPT ERROR|Parse Error/.test(m.text())) check(false, m.text().slice(0, 300)); }); p.on('request', q => { if (!q.url().startsWith(web.url) && !/^(data|blob):/.test(q.url())) web.outside.push(q.url()); }); return p; };
const runs = async p => { await p.waitForFunction(() => self.wrench && !document.getElementById('wait'), null, { polling: 200, timeout: 90000 }); await p.waitForTimeout(1500); };
const open = async ctx => { const p = listen(await ctx.newPage()); await p.goto(web.url); await runs(p); return p; };
const again = async p => { await p.reload(); await runs(p); };
const note = (p, t) => p.waitForFunction(t => self.wrench.note === t, t, { polling: 200, timeout: 60000 }), READY = 'Ready to play offline';
const cut = async (ctx, off) => { web.down = off; await ctx.setOffline(off); };
const kept = (p, name) => p.evaluate(name => new Promise(done => { const q = indexedDB.open('/userfs'); q.onerror = () => done(null); q.onsuccess = () => { const db = q.result; if (!db.objectStoreNames.contains('FILE_DATA')) { db.close(); return done(null); } const g = db.transaction('FILE_DATA').objectStore('FILE_DATA').openCursor(); g.onsuccess = () => { const c = g.result; if (c && !c.key.endsWith('/' + name)) return c.continue(); db.close(); done(c ? JSON.parse(new TextDecoder().decode(c.value.contents)) : null); }; }; }), name);
const has = async (p, name) => { for (let i = 0; i < 40; i++) { const s = await kept(p, name); if (s) return s; await p.waitForTimeout(500); } return null; };
const EXPLORE = [135, 610], BACK = [135, 572], UPDATE = [150, 695]; // where the buttons are on the title at this size
const fresh = p => p.waitForFunction(() => self.wrench.update, null, { polling: 200, timeout: 60000 });

const TESTS = {
  async offline(ctx) {
    let p = await open(ctx); await note(p, READY); check(true, 'the first visit saves the game');
    const twice = web.sent.filter((u, i) => /wasm|game\.txt/.test(u) && web.sent.indexOf(u) !== i); check(!twice.length, 'and downloads the big files only once ' + twice.join());
    await p.close(); await cut(ctx, true); web.sent.length = 0;
    p = await open(ctx); await note(p, READY); check(await p.evaluate(() => !self.ADDED), 'with no connection it opens, from the published page'); await p.waitForTimeout(700); await p.screenshot({ path: SHOTS + '/godot-title.png' });
    await p.touchscreen.tap(...EXPLORE); const s = await has(p, 'yard.json'); check(s?.yard, 'the scrapyard opens, and is saved'); await p.waitForTimeout(1500); await p.screenshot({ path: SHOTS + '/godot-yard.png' });
    await again(p); check((await kept(p, 'yard.json'))?.yard, 'the save is still there after a reload'); check(!web.sent.length, 'the server heard nothing meanwhile'); await cut(ctx, false);
    check(!web.outside.length, 'nothing is ever loaded from another site ' + [...new Set(web.outside)].join(' '));
  },
  async update(ctx, v) {
    let p = await open(ctx); await note(p, READY); web.root = v.next; web.sent.length = 0; await again(p); check(await p.evaluate(() => !self.NEWER), 'after an update the version on the phone still opens first');
    await fresh(p); check(!web.sent.some(u => /wasm|game\.txt/.test(u)), 'files that did not change are not downloaded again: ' + web.sent.join(' ')); await p.waitForTimeout(700); await p.screenshot({ path: SHOTS + '/godot-update.png' });
    await p.touchscreen.tap(...UPDATE); await p.waitForFunction(() => self.NEWER, null, { polling: 200, timeout: 60000 }); await runs(p); check(true, 'a tap on the button opens the new version'); check(await p.evaluate(async () => (await caches.keys()).length) === 1, 'and clears the old copy away');
    await cut(ctx, true); await again(p); check(await p.evaluate(() => self.NEWER === 1), 'and the new version plays offline too'); await cut(ctx, false);
  },
  async spoiled(ctx, v) {
    let p = await open(ctx); await note(p, READY); web.root = v.next; web.spoil = 'offline.js'; await again(p); await p.waitForTimeout(3000); check(await p.evaluate(() => !self.wrench.update), 'an update with a wrong file in it is not offered');
    await cut(ctx, true); await again(p); await note(p, READY); check(true, 'and the old version still plays offline'); await cut(ctx, false); web.spoil = null; await again(p); await fresh(p); check(true, 'and the next try gets the good one');
  },
  async takeover(ctx, v) { // somebody who has the first browser game on the phone, with progress in it
    web.root = v.first; const p = listen(await ctx.newPage()); await p.goto(web.url); await p.waitForFunction(() => self.WRENCH && $('offline').textContent === 'Ready to play offline', null, { polling: 200, timeout: 60000 });
    await p.evaluate(() => { G.round = 6; G.scrap = 33; Object.assign(G.owned, { breaker: true, swift: true }); G.arms.L = 'breaker'; G.cond.breaker = 62; G.tune.breaker = [Object.keys(TUNING.breaker[0])[0]]; save(); $('explore').click(); G.scrap = 12; G.owned.volt = true; G.arms.R = 'volt'; Y.open.wall = true; Y.found.battery = true; save(); showTitle(); });
    web.root = v.now; await p.reload(); await p.waitForFunction(() => self.WRENCH, null, { polling: 200 }); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForFunction(() => !$('update').hidden, null, { polling: 200, timeout: 90000 }); check(true, 'the first game offers the Godot version as an update');
    await p.click('#update'); await runs(p); const a = await has(p, 'trial.json'), b = await has(p, 'yard.json'); await p.waitForTimeout(700); await p.screenshot({ path: SHOTS + '/godot-takeover.png' });
    check(a?.round === 6 && a.scrap === 33 && a.worn.L === 'breaker' && a.cond.breaker === 62 && a.tune.breaker.length === 1, 'the practice fights came along'); check(b?.scrap === 12 && b.worn.R === 'volt' && b.yard.open.wall && b.yard.found.battery, 'and so did the scrapyard');
    await p.touchscreen.tap(...BACK); await p.waitForTimeout(150); await p.screenshot({ path: SHOTS + '/godot-opening.png' }); await p.waitForTimeout(6000); await p.screenshot({ path: SHOTS + '/godot-takeover-yard.png' }); let c; for (let i = 0; i < 40 && !c?.gone; i++) { await p.waitForTimeout(500); c = await kept(p, 'yard.json'); } check(c.gone?.R && c.worn.R === 'volt' && c.yard.open.wall && c.scrap === 12, 'and goes on from there ' + JSON.stringify([c.gone, c.worn, c.scrap, c.yard.open]));
    check(await p.evaluate(() => !!localStorage.getItem('wrenchling-scrapyard')), 'the old save is left alone, in case the first game comes back'); await cut(ctx, true); await again(p); check(true, 'and it plays offline'); await cut(ctx, false);
    web.root = v.first; await again(p); await fresh(p); await p.touchscreen.tap(...UPDATE); await p.waitForFunction(() => self.WRENCH, null, { polling: 200, timeout: 60000 }); check(await p.evaluate(() => readSave(YARD_KEY)?.scrap === 12), 'going back to the first game works too');
  },
  async layout(ctx) { // pictures of the title with everything on it at once
    const p = await open(ctx); await note(p, READY); await p.evaluate(() => { wrench.save = null; Object.assign(wrench, { update: true, install: true }); });
    for (const [w, h] of [[360, 640], [412, 780], [780, 340], [844, 390]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(800); await p.evaluate(() => wrench.changed()); await p.waitForTimeout(800); await p.screenshot({ path: `${SHOTS}/godot-title-${w}.png` }); }
    check(true, 'pictures of the title are in shots/, to look at');
  }
};
(async () => {
  if (!fs.existsSync(path.join(GAME, 'index.html'))) { console.log('Run godot/tools/build.sh Browser first'); process.exit(1); }
  await new Promise(r => srv.listen(0, r)); web.url = 'http://localhost:' + srv.address().port + '/';
  const next = path.join(temp, 'changed'); fs.cpSync(GAME, next, { recursive: true }); fs.appendFileSync(path.join(next, 'offline.js'), '\nself.NEWER = 1;\n'); const v = { first: pack(FIRST, 'first'), now: pack(GAME, 'now'), next: pack(next, 'next') };
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, t] of Object.entries(TESTS)) {
    if (process.argv.length > 2 && !process.argv.includes(name)) continue; console.log('-- ' + name); Object.assign(web, { root: v.now, down: false, spoil: null, sent: [], outside: [] });
    const ctx = await b.newContext(PHONE); try { await t(ctx, v); } catch (e) { check(false, e.message.split('\n')[0]); } await ctx.close();
  }
  await b.close(); srv.close(); fs.rmSync(temp, { recursive: true, force: true }); console.log(bad ? bad + ' FAILED' : 'all good'); process.exitCode = bad ? 1 : 0;
})();
