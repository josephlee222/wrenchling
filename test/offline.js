// The published copy: does it play with no connection, take updates, and survive a bad download?  node offline.js [names]
// Uses the real deploy/pack.js and a small server that can be switched off.
const { chromium } = require('playwright-core'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const SITE = path.join(__dirname, '../site'), PACK = path.join(__dirname, '../deploy/pack.js'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'wrench-')); let bad = 0; const check = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
const pack = (site, name) => { const out = path.join(temp, name); console.log(execFileSync('node', [PACK, site, out]).toString().trim()); return out; };
const web = { root: '', down: false, spoil: null, asked: [], outside: [] };
const srv = http.createServer((q, r) => {
  if (web.down) return q.socket.destroy(); const u = q.url.split('?')[0], f = path.join(web.root, u === '/' ? 'index.html' : u); web.asked.push(u);
  if (web.spoil && u.endsWith(web.spoil)) { r.setHeader('content-type', 'text/html'); return r.end('<h1>Sign in to this Wi-Fi</h1>'); }
  if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TYPES[path.extname(f)] || 'text/plain'); r.setHeader('cache-control', /\.(js|css|woff2|png)$/.test(f) ? 'max-age=2678400' : 'no-cache'); r.end(f.endsWith('.html') ? fs.readFileSync(f, 'utf8').replace('</body>', '<script>self.ADDED = 1</script></body>') : fs.readFileSync(f)); // like Cloudflare, it slips its own script into web pages
});
const words = p => p.evaluate(() => $('offline').hidden ? '' : $('offline').textContent), READY = 'Ready to play offline';
const open = async ctx => {
  const p = await ctx.newPage(); p.on('pageerror', e => check(false, 'page error: ' + e.message)); p.on('request', q => { if (!q.url().startsWith(web.url) && !/^(data|blob):/.test(q.url())) web.outside.push(q.url()); });
  await p.addInitScript(() => { const raf = self.requestAnimationFrame; self.requestAnimationFrame = f => self.LIVE ? raf(f) : 0; });
  await p.goto(web.url); await p.waitForFunction(() => self.WRENCH, null, { polling: 100, timeout: 60000 }); return p;
};
const ready = p => p.waitForFunction(t => $('offline').textContent === t, READY, { polling: 100, timeout: 30000 });
const cut = async (ctx, off) => { web.down = off; await ctx.setOffline(off); };
const play = (p, s) => p.evaluate(s => { for (let i = 0; i < s * 60; i++) step(1 / 60); R3.render(scene, camera); return { mode: G.mode, robots: G.robots.length, drawn: R3.info.render.triangles }; }, s);

const TESTS = {
  async stale(ctx, v1, v2) { // a browser that can't save the game, and was told to keep scripts for a month, as Cloudflare does
    await ctx.addInitScript(() => { delete Navigator.prototype.serviceWorker; }); let p = await open(ctx); check(await p.evaluate(() => !('serviceWorker' in navigator) && !self.NEWER), 'no saving here');
    web.asked.length = 0; await p.goto(web.url); await p.waitForFunction(() => self.WRENCH, null, { polling: 100 }); check(!web.asked.includes('/game.js'), 'an unchanged script is not downloaded twice');
    web.root = v2; await p.goto(web.url); await p.waitForFunction(() => self.WRENCH, null, { polling: 100 }); check(await p.evaluate(() => self.NEWER === 1), 'a changed one arrives at once');
    const bare = await p.evaluate(() => performance.getEntriesByType('resource').map(e => new URL(e.name)).filter(u => /\.(js|css|woff2)$/.test(u.pathname) && !u.search).map(u => u.pathname)); check(!bare.length, 'every script, style and font has its fingerprint in its address ' + bare.join());
  },
  async offline(ctx) {
    let p = await open(ctx); await ready(p); check(true, 'the first visit saves the game'); await p.close();
    await cut(ctx, true); web.asked.length = 0;
    p = await open(ctx); check(await words(p) === READY, 'with no connection it opens and says it is ready');
    check(await p.evaluate(() => !self.ADDED), 'the saved page is the published one, without what the web host adds'); const fonts = await p.evaluate(async () => { await Promise.all(['400 40px "Dela Gothic One"', '700 16px "M PLUS Rounded 1c"', '800 16px "M PLUS Rounded 1c"'].map(f => document.fonts.load(f, 'Aあ'))); return [...document.fonts].map(f => f.status); });
    check(fonts.length === 3 && fonts.every(f => f === 'loaded'), 'its own fonts are there: ' + fonts.join()); await p.evaluate(() => R3.render(scene, camera)); await p.screenshot({ path: SHOTS + '/off-title.png' });
    await p.evaluate(() => $('start').click()); const a = await play(p, 3); check(a.mode === 'fight' && a.robots > 0 && a.drawn > 1e4, 'a practice fight runs: ' + JSON.stringify(a));
    await p.evaluate(() => { showTitle(); $('explore').click(); }); const b = await play(p, 3); check(b.mode === 'fight' && b.drawn > 1e4, 'the scrapyard runs: ' + JSON.stringify(b)); await p.screenshot({ path: SHOTS + '/off-yard.png' });
    await p.evaluate(() => { G.scrap = 77; save(); }); await p.reload(); await p.waitForFunction(() => self.WRENCH, null, { polling: 100 }); check(await p.evaluate(() => readSave(YARD_KEY)?.scrap) === 77, 'progress made offline is still there after a reload');
    check(web.asked.length === 0, 'the server heard nothing meanwhile'); await cut(ctx, false);
    check(!web.outside.length, 'nothing is ever loaded from another site ' + [...new Set(web.outside)].join(' '));
  },
  async update(ctx, v1, v2) {
    let p = await open(ctx); await ready(p); await p.evaluate(() => { G.scrap = 41; save(); });
    web.root = v2; await p.reload(); await p.waitForFunction(() => self.WRENCH, null, { polling: 100 }); check(await p.evaluate(() => !self.NEWER), 'after an update the version on the phone still opens first');
    await p.waitForFunction(() => !$('update').hidden, null, { polling: 100, timeout: 30000 }); check(true, 'and the title screen offers the new one'); await p.evaluate(() => R3.render(scene, camera)); await p.screenshot({ path: SHOTS + '/off-update.png' });
    await p.click('#update'); await p.waitForFunction(() => self.NEWER && self.WRENCH, null, { polling: 100, timeout: 30000 }); check(true, 'tapping it opens the new version');
    check(await p.evaluate(() => readSave(KEY)?.scrap) === 41, 'and keeps the save'); check(await p.evaluate(async () => (await caches.keys()).length) === 1, 'and clears the old copy away');
    await cut(ctx, true); await p.reload(); await p.waitForFunction(() => self.WRENCH, null, { polling: 100 }); check(await p.evaluate(() => self.NEWER === 1), 'and the new version plays offline too'); await cut(ctx, false);
  },
  async spoiled(ctx, v1, v2) {
    let p = await open(ctx); await ready(p); web.root = v2; web.spoil = 'game.js'; await p.reload(); await p.waitForFunction(() => self.WRENCH, null, { polling: 100 }); await p.waitForTimeout(2500);
    check(await p.evaluate(() => $('update').hidden), 'an update with a wrong file in it is not offered'); await cut(ctx, true); await p.reload(); await p.waitForFunction(() => self.WRENCH, null, { polling: 100 }); check(await words(p) === READY, 'and the old version still plays offline'); await cut(ctx, false);
    web.spoil = null; await p.reload(); await p.waitForFunction(() => self.WRENCH && !$('update').hidden, null, { polling: 100, timeout: 30000 }); check(true, 'and the next try gets the good one');
  },
  async layout(ctx, v1) {
    for (const [w, h] of [[360, 640], [412, 780], [390, 844], [780, 340], [844, 390], [1280, 720]]) {
      const p = await open(ctx); await p.setViewportSize({ width: w, height: h });
      const r = await p.evaluate(() => { for (const n of ['again', 'fresh', 'update', 'install', 'offline']) $(n).hidden = false; $('explore').textContent = 'Back to the scrapyard'; $('start').textContent = 'Go to workbench'; $('offline').textContent = 'Ready to play offline'; resize(); R3.render(scene, camera); const hits = [...document.querySelectorAll('#title button,#title .jp,#title p,#offline')].map(e => [e.id || e.tagName, e.getBoundingClientRect()]), cross = []; for (const [i, [a, x]] of hits.entries()) for (const [b, y] of hits.slice(i + 1)) if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) cross.push(a + '/' + b); const jp = document.querySelector('.jp').getBoundingClientRect(), foot = document.querySelector('.foot').getBoundingClientRect(); return { cross: cross.join(), gap: Math.round(foot.top - jp.bottom), over: Math.round(Math.max(foot.bottom - innerHeight, document.querySelector('#device').getBoundingClientRect().bottom - innerHeight, ...[...document.querySelectorAll('#title button')].map(b => b.getBoundingClientRect().right - innerWidth))) }; });
      check(!r.cross && r.gap >= 0 && r.over <= 0, `everything on the title at ${w}x${h}: ${JSON.stringify(r)}`); await p.screenshot({ path: `${SHOTS}/off-title-${w}.png` }); await p.close();
    }
  },
  async fonts() { // every character the game can show must be in the cut-down fonts
    const css = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8') + fs.readdirSync(SITE, { recursive: true }).filter(f => f.endsWith('.js') && !f.startsWith('vendor')).map(f => fs.readFileSync(path.join(SITE, f), 'utf8')).join('');
    const kanji = [...new Set(css.match(/[\u2E80-\u2FFF\u3400-\u9FFF]/g) || [])].join('');
    const lost = execFileSync('python3', ['-c', 'import sys;from fontTools.ttLib import TTFont\nm=TTFont(sys.argv[1]).getBestCmap();print("".join(c for c in sys.argv[2] if ord(c) not in m))', path.join(SITE, 'fonts/DelaGothicOne-Regular.woff2'), kanji]).toString().trim();
    check(!lost, `all ${kanji.length} kanji are in the big font ${lost && 'except ' + lost + ', run deploy/fonts.py'}`);
  }
};
(async () => {
  await new Promise(r => srv.listen(0, r)); web.url = 'http://localhost:' + srv.address().port + '/';
  const v1 = pack(SITE, 'v1'), next = path.join(temp, 'next'); fs.cpSync(SITE, next, { recursive: true }); fs.appendFileSync(path.join(next, 'game.js'), '\nself.NEWER = 1;\n'); const v2 = pack(next, 'v2');
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, t] of Object.entries(TESTS)) {
    if (process.argv.length > 2 && !process.argv.includes(name)) continue; console.log('-- ' + name); Object.assign(web, { root: v1, down: false, spoil: null, asked: [], outside: [] });
    const ctx = await b.newContext({ viewport: { width: 412, height: 780 }, hasTouch: true, isMobile: true }); try { await t(ctx, v1, v2); } catch (e) { check(false, e.message.split('\n')[0]); } await ctx.close();
  }
  await b.close(); srv.close(); fs.rmSync(temp, { recursive: true, force: true }); console.log(bad ? bad + ' FAILED' : 'all good'); process.exitCode = bad ? 1 : 0;
})();
