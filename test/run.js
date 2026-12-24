const { chromium } = require('playwright-core'); const http = require('http'), fs = require('fs'), path = require('path');
const S = path.join(__dirname, '../site'), O = path.join(__dirname, 'shots'); fs.mkdirSync(O, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
module.exports = async (opts, fn) => {
  const root = opts.site || S; const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: opts.w, height: opts.h }, hasTouch: true, isMobile: true, deviceScaleFactor: opts.dpr || 1 });
  p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|three.min.js|fetching the script/.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 600)); }); p.on('pageerror', e => console.log('PAGEERROR', e.stack.slice(0, 800)));
  await p.route('**/three@0.160.0/**', r => r.fulfill({ path: S + '/vendor/three.min.js', contentType: 'text/javascript' })); // versions before step 8 loaded it from the internet
  await p.addInitScript(() => { self.MANUAL = true; const raf = self.requestAnimationFrame; self.requestAnimationFrame = f => self.MANUAL ? 0 : raf(f); });
  await p.goto('http://localhost:' + srv.address().port); await p.waitForFunction(() => self.WRENCH, null, { timeout: 60000 });
  const go = (s, f = '') => p.evaluate(([s, f]) => { const fn = f ? new Function('i', f) : null; const n = Math.round(s * 60); for (let i = 0; i < n; i++) { if (fn) fn(i); step(1 / 60); } }, [s, f]);
  const shot = async n => { await p.evaluate(() => R3.render(scene, camera)); await p.screenshot({ path: `${O}/${n}.png` }); };
  try { await fn(p, go, shot); } catch (e) { console.log('TEST ERROR', e.message); } await b.close(); srv.close();
};
