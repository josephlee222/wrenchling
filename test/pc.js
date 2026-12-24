// Playing on a computer with a real mouse and real keys: node pc.js   (stills land in shots/pc-*.png)
// The page is not a phone here: no touch, a 1920 x 1080 monitor with the browser's bars taken off.
const { chromium } = require('playwright-core'), http = require('http'), fs = require('fs'), path = require('path');
const S = path.join(__dirname, '../site'), O = path.join(__dirname, 'shots'); fs.mkdirSync(O, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'ok   ' : 'WRONG', name, more); };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(S, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 950 } }); p.on('pageerror', e => { bad++; console.log('PAGEERROR', e.stack.slice(0, 600)); });
  await p.addInitScript(() => { self.MANUAL = true; const raf = self.requestAnimationFrame; self.requestAnimationFrame = f => self.MANUAL ? 0 : raf(f); });
  const open = async () => { await p.goto('http://localhost:' + srv.address().port); await p.waitForFunction(() => self.WRENCH, null, { timeout: 60000 }); };
  const ev = (f, a) => p.evaluate(f, a), go = (s, f = '') => ev(([s, f]) => { const fn = f ? new Function('i', f) : null; for (let i = 0; i < Math.round(s * 60); i++) { if (fn) fn(i); step(1 / 60); } }, [s, f]);
  const shot = async n => { await ev(() => R3.render(scene, camera)); await p.screenshot({ path: `${O}/pc-${n}.png` }); }, settle = () => p.waitForTimeout(120);
  let mx = 960, my = 500; const move = async (dx, dy, n = 1) => { for (let i = 0; i < n; i++) { mx += dx / n; my += dy / n; await p.mouse.move(mx, my); } };
  const calm = `for (const r of G.robots) r.cool = 9; P.inv = 9;`;
  await open(); await go(.3); await shot('title');
  check('starts in computer mode, drawn larger', await ev(() => !touch && document.body.classList.contains('pc') && ui > 1.2), await ev(() => `x${ui.toFixed(2)}, ${W} x ${H}`));

  // ---------- a practice fight ----------
  await p.click('#start'); await go(.1); await settle(); check('the game takes the mouse', await ev(() => mouse.locked)); await go(2.4, calm);
  const z = await ev(() => P.p.z); await p.keyboard.down('w'); await go(.4, calm); await p.keyboard.up('w'); check('W walks', await ev(z => P.p.z < z - .8, z)); await go(.4, calm); check('and stops', await ev(() => P.run < .3)); await shot('fight');
  await ev(() => { P.p.set(G.robots[0].x, 0, G.robots[0].z + 2.6); }); await go(.3, calm);
  await p.mouse.down({ button: 'left' }); await go(.05, calm); check('left button swings the left arm', await ev(() => P.act?.side === 'L')); await p.mouse.up({ button: 'left' }); await go(1.2, calm); check('and lets go', await ev(() => !P.act && !P.held.L));
  await p.mouse.down({ button: 'right' }); await go(.05, calm); check('right button swings the right arm', await ev(() => P.act?.side === 'R')); await p.mouse.up({ button: 'right' }); await go(1.2, calm);
  await p.keyboard.press('Space'); await go(.05, calm); check('Space dodges', await ev(() => P.act?.kind === 'dodge')); await go(1, calm);

  // aiming: push the mouse towards every limb in turn
  const names = await ev(() => G.robots[0].limbs); for (const n of names) {
    await ev(() => { G.tgt = { r: G.robots[0], part: 'body' }; mouse.x = mouse.y = 0; const r = G.robots[0]; r.set('idle'); P.p.set(r.x, 0, r.z + 3.6); }); await go(.6, calm);
    const d = await ev(n => { const L = limbsOnScreen(), a = L.find(o => o.part === 'body'), b = L.find(o => o.part === n); return [(b.x - a.x) * ui, (b.y - a.y) * ui]; }, n); mx = 960; my = 500; await p.mouse.move(mx, my); await ev(() => { G.tgt.part = 'body'; mouse.x = mouse.y = 0; }); await move(d[0], d[1], 12);
    check(`pushing the mouse towards ${n} aims at it`, await ev(n => G.tgt.part === n, n), await ev(() => G.tgt.part) + ` ${Math.round(Math.hypot(...d))} px`);
  }
  await ev(() => { G.tgt.part = 'armL'; mouse.x = mouse.y = 0; }); for (let i = 0; i < 6; i++) { await move(6, -4); await move(-6, 4); await go(.1, calm); } check('a small shake keeps the aim', await ev(() => G.tgt.part === 'armL'));
  const was = await ev(() => G.tgt.part); await p.mouse.wheel(0, 100); await settle(); check('the wheel moves to the next limb', await ev(w => G.tgt.part !== w, was)); await p.waitForTimeout(150); await p.mouse.wheel(0, -100); await settle(); check('and back', await ev(w => G.tgt.part === w, was));
  await p.keyboard.press('t'); check('T does the same', await ev(w => G.tgt.part !== w, was));

  // tearing, finisher
  await ev(() => { const r = G.robots[0]; r.hit('armL', r.hp.armL + 1, { arm: 'human', poise: 0 }); P.p.set(r.x, 0, r.z + 2.4); }); await go(.3, calm); await shot('tear'); check('the Tear button names its key', /E$/.test(await p.textContent('#tear')), await p.textContent('#tear'));
  await p.keyboard.press('e'); await go(.1); check('E tears', await ev(() => P.act?.kind === 'tear')); await go(2.2, calm); check('and he has the arm', await ev(() => G.owned.breaker));
  await ev(() => { P.combo = 100; P.act = null; P.buf = null; }); await go(.1, calm); await p.mouse.down({ button: 'left' }); await p.mouse.down({ button: 'right' }); await go(.05); check('both buttons: finisher', await ev(() => P.combo < 100 && !!P.act?.fin)); await p.mouse.up({ button: 'left' }); await p.mouse.up({ button: 'right' }); await go(3, calm);

  // pausing
  await ev(() => { G.robots[0].hp.body = 500; G.robots[0].alive || startFight(); }); if (await ev(() => G.mode !== 'fight')) await ev(() => { G.round = 1; startFight(); }); await go(2, calm); await settle(); check('still holding the mouse', await ev(() => mouse.locked));
  await ev(() => document.exitPointerLock()); await settle(); check('losing the mouse (Esc) pauses', await ev(() => G.mode === 'pause')); await go(.05); await shot('pause');
  const v0 = await ev(() => prefs.mouse); await p.click('#faster'); check('mouse speed goes up and is kept', await ev(v => prefs.mouse === v + 1 && readSave(PREFS_KEY).mouse === v + 1, v0)); await p.click('#slower');
  await p.click('#resume'); await go(.05); await settle(); await p.waitForTimeout(1600); check('resuming takes it back', await ev(() => G.mode === 'fight' && mouse.locked));
  await p.keyboard.press('p'); await go(.05); await settle(); check('P pauses and frees the mouse', await ev(() => G.mode === 'pause' && !mouse.locked)); await p.keyboard.press('Enter'); await go(.05); await settle(); check('Enter goes on', await ev(() => G.mode === 'fight'));
  await p.keyboard.down('w'); await p.mouse.down(); await ev(() => dispatchEvent(new Event('blur'))); await go(.05); await settle(); check('switching to another window drops every key and pauses', await ev(() => G.mode === 'pause' && !Object.keys(input.keys).length && !P.held.L)); await p.keyboard.up('w'); await p.mouse.up();

  // ---------- the scrapyard ----------
  await p.click('#toTitle'); await go(.1); await p.click('#explore'); await go(.6); await settle(); check('into the scrapyard, holding the mouse', await ev(() => G.yard && G.mode === 'fight' && mouse.locked)); await shot('yard');
  const c0 = await ev(() => [G.cam.yaw, camera.rotation.y, camera.position.y]); await move(150, 0, 5); await go(1 / 60); const c1 = await ev(() => [G.cam.yaw, camera.position.y]); check('the mouse turns the view at once', c1[0] < c0[0] - .2, (c0[0] - c1[0]).toFixed(2)); await go(3); check('and it stays there', await ev(y => Math.abs(G.cam.yaw - y) < .02, c1[0]));
  await move(0, 120, 5); await go(.5); const hi = await ev(() => camera.position.y); await move(0, -330, 9); await go(.8); const lo = await ev(() => camera.position.y); check('mouse down looks down, mouse up looks up', hi > lo + .8 && lo > .25, `${hi.toFixed(1)} m, ${lo.toFixed(1)} m`); await shot('yard-up'); await move(0, 170, 5);
  const inside_ = await ev(() => { // look up in every direction from many spots: is the camera ever inside something?
    const was = P.p.clone(), out = []; let n = 0; for (const [id, q] of Object.entries(YARD.places)) for (const [fx1, fz1] of [[0, 0], [.55, 0], [-.55, 0], [0, .55], [0, -.55]]) for (let a = 0; a < 8; a++) { P.p.set(q.x + fx1 * q.r, 0, q.z + fz1 * q.r); push(P.p, .42); G.tgt = null; G.cam.yaw = a * Math.PI / 4; G.cam.tilt = MOUSE.tilt[0]; G.cam.look = 9; updateCamera(1 / 60, true); const c = camera.position; n++; if (walkGap(c.x, c.z) > 2.2 || solidAt(c.x, c.y, c.z)) out.push(`${id} ${a}`); } G.cam.tilt = 0; P.p.copy(was); return [n, out]; }); check('looking up never puts the camera inside anything', !inside_[1].length, `${inside_[0]} views, ${inside_[1].length} bad: ${inside_[1].slice(0, 12).join(', ')}`);
  await ev(() => { for (const id of Object.keys(Y.live)) despawn(id); G.tgt = null; G.cam.yaw = 2; G.cam.look = 5; P.yaw = 0; Y.things.forEach(q => q.alive = false); }); await p.mouse.down(); await go(.05); check('a click with nothing near hits where you look', await ev(() => Math.abs(turn(P.yaw, G.cam.yaw + Math.PI)) < .1)); await p.mouse.up(); await go(1);
  await ev(() => { G.scrap = 60; for (const k of EXTRA) { G.owned[k] = true; G.cond[k] = 100; } G.arms.R = 'breaker'; wearAll(); const [x, z] = YARD.benches.home; P.p.set(x, 0, z + 1.5); }); await go(.4); await shot('use'); await p.keyboard.press('e'); await go(.4); await settle(); check('E uses the workbench and frees the mouse', await ev(() => G.mode === 'bench' && !mouse.locked)); await shot('bench');
  for (const s of ['L', 'legs', 'head', 'eyes', 'ears', 'R']) { await p.click('#slot' + s); await go(.1); check(`clicking the ${s} tag opens it`, await ev(s => G.slot === s, s)); } await p.click('#oRswift'); await go(.4); check('clicking a card fits it', await ev(() => G.arms.R === 'swift')); await p.click('#oRswift'); await go(.2); await shot('tune');
  await p.keyboard.press('Escape'); check('Esc closes tuning', await ev(() => !G.tuning && G.mode === 'bench')); const at = await ev(() => { dotOf('legs', t1); project(t1, t2); return [t2.x * ui, t2.y * ui]; }); await p.mouse.click(...at); check('clicking his leg picks the legs', await ev(() => G.slot === 'legs')); await p.keyboard.press('e'); await go(.1); await settle(); check('E goes back to the yard', await ev(() => G.mode === 'fight'));
  const shown = await ev(() => { G.arms.R = 'volt'; G.arms.L = 'breaker'; G.hints = { move: 1 }; const a = lesson()[1].text; G.hints.volt = G.hints.breaker = 1; G.head = 'breakerHead'; const h = lesson()[1].text; G.head = 'humanHead'; G.legs = 'swiftLegs'; return [a, h, lesson()[1].text, words(ROBOTS.foreman.guide.beaten)]; }); check('hints name keys, not colours', shown.every(t => !/[[\]<>|]|button\b(?<!mouse button)/.test(t)), shown.join(' / '));

  // ---------- window sizes, and touch on the same machine ----------
  for (const [w, h] of [[1366, 640], [2560, 1300], [3840, 2000], [1000, 600], [700, 900], [3440, 1300]]) {
    await p.setViewportSize({ width: w, height: h }); await settle(); const over = await ev(async () => {
      const out = [], g = $('game').getBoundingClientRect(); if (Math.abs(g.width - innerWidth) > 1 || Math.abs(g.height - innerHeight) > 1) out.push('game ' + g.width + 'x' + g.height); const see = (on, list) => { for (const e of document.querySelectorAll(list)) { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)) out.push(on + ' ' + (e.id || e.className)); } };
      $('tear').hidden = false; see('fight', '#hud button, #hud kbd'); $('tear').hidden = true; pause(true); see('pause', '#pause, #pause button'); const q = $('pause'); if (q.scrollHeight > q.clientHeight + 1) out.push('pause scrolls'); pause(false); return out;
    }); await ev(() => { openBench('Rested. Your health is full again.'); }); await go(.2); await p.waitForTimeout(450); const o2 = await ev(() => { const out = []; for (const e of document.querySelectorAll('#bench button')) { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)) out.push('bench ' + (e.id || e.className)); } return out; }); if (w === 3840 || w === 1366) await shot('bench-' + w); await ev(() => leaveBench()); check(`everything fits in ${w} x ${h}`, !over.length && !o2.length, [...over, ...o2].join(', '));
  }
  await p.setViewportSize({ width: 1920, height: 950 }); await ev(() => { $('view').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, pointerType: 'touch', clientX: 200, clientY: 700, bubbles: true })); }); await go(.05); await settle(); check('a finger on the screen brings the touch controls back', await ev(() => touch && ui === 1 && !$('stick').hidden && !mouse.locked && G.mode === 'fight' && input.id === 9 && !document.querySelector('#pads kbd'))); await ev(() => $('view').dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, pointerType: 'touch', clientX: 200, clientY: 700, bubbles: true })));
  await p.keyboard.press('d'); await go(.05); check('a key brings the mouse and keyboard back', await ev(() => !touch && ui > 1 && !!document.querySelector('#pads kbd')));
  // the real clock, no steps by hand
  await ev(() => { self.MANUAL = false; last = performance.now(); requestAnimationFrame(loop); });  const g0 = await ev(() => [P.p.x, P.p.z]); await p.keyboard.down('a'); await p.waitForTimeout(1500); await p.keyboard.up('a'); check('the live game walks too', await ev(g => Math.hypot(P.p.x - g[0], P.p.z - g[1]) > .2, g0), await ev(() => JSON.stringify([G.mode, touch, P.act?.kind, P.p.x, P.p.z])));
  await b.close(); srv.close(); console.log(bad ? bad + ' wrong' : 'all right'); process.exit(bad ? 1 : 0);
})();
