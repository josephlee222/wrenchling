// Playing on a computer: keyboard, mouse, and switching between those and touch. Which key does what is in data/controls.js.
'use strict';
const mouse = { locked: false, want: false, letGo: false, lostAt: -9, tries: 0, seen: false, clicks: false, x: 0, y: 0, wheel: 0, wheelAt: -9 };
const KEYS = Object.fromEntries(Object.entries(CONTROLS).flatMap(([a, c]) => c.keys.map(k => [k, a])));
const BUTTONS = Object.fromEntries(Object.entries(CONTROLS).filter(([, c]) => 'mouse' in c).map(([a, c]) => [c.mouse, a]));
const inPlay = () => ['fight', 'won', 'ko'].includes(G.mode); // the mouse belongs to the game now, not to the menus
const clock = () => performance.now() / 1000;
const badge = a => touch ? '' : `<kbd>${CONTROLS[a].badge}</kbd>`; // the key, on the button it stands for

// ---------- what each action does: [on press, on release] ----------
const DO = {
  armL: [() => press('L'), () => release('L')], armR: [() => press('R'), () => release('R')],
  head: [() => press('H')], dodge: [() => { if (G.mode === 'fight') dodge(); }],
  tear: [() => { if (G.mode === 'bench') { if (G.yard) leaveBench(); } else if (G.yard && Y.near?.bench) useBench(); else tear(); }],
  finisher: [() => { if (G.mode === 'fight' && P.combo >= 100 && P.act?.kind !== 'tear' && G.tgt) finisher(); }],
  nextLimb: [() => nextLimb(1)], nextRobot: [() => nextRobot()],
  pause: [() => { if (clock() - mouse.lostAt < .3) return; /* the browser already used this press to free the mouse, which paused the game */ if (G.mode === 'bench') { if (G.tuning) openTuning(null); else if (G.yard) leaveBench(); } else pause(G.mode !== 'pause'); }],
  confirm: [() => { const id = { title: 'explore', bench: 'next', pause: 'resume', down: 'retry', done: 'keepOn' }[G.mode]; if (id && !$(id).disabled && !$(id).hidden) $(id).click(); }]
};

// ---------- aiming ----------
function nextLimb(way) {
  if (G.mode !== 'fight') return; if (!G.tgt) return nextRobot(); const r = G.tgt.r, o = ['body', ...r.limbs].filter(n => !r.gone[n] && !r.shut(n)); if (!o.length) return;
  aimWith(r, o[(o.indexOf(G.tgt.part) + way + o.length) % o.length]);
}
function nextRobot() { // the next one round, or let go of a robot that hasn't noticed him yet
  if (G.mode !== 'fight') return; const L = G.robots.filter(r => r.alive && r.st !== 'drop' && r.dist() < (!G.yard ? 99 : r.awake ? 16 : 9)).sort((a, b) => a.dist() - b.dist()), now = G.tgt?.r;
  if (!L.length) return; if (!now) return aimWith(L[0], 'body'); if (G.yard && !now.awake && L.indexOf(now) === L.length - 1) { G.tgt = null; Snd.play('tap'); return; } const r = L[(L.indexOf(now) + 1) % L.length]; if (r !== now) aimWith(r, 'body');
}
function aimWith(r, part) { mouse.x = mouse.y = 0; G.tgt = { r, part, by: G.time }; Snd.play('tap'); }
function pointAt(dx, dy) { // the mouse is an invisible pointer that rests on the limb he aims at. Move it closer to another limb and he aims at that one
  mouse.x += dx; mouse.y += dy; const far = Math.hypot(mouse.x, mouse.y), most = H * MOUSE.reach; if (far > most) { mouse.x *= most / far; mouse.y *= most / far; }
  const L = limbsOnScreen(), now = L.find(o => o.r === G.tgt.r && o.part === G.tgt.part); if (!now) return;
  const x = now.x + mouse.x, y = now.y + mouse.y, gap = o => Math.hypot(o.x - x, o.y - y); let b = null; for (const o of L) if (o !== now && o.z < 1 && !o.r.shut(o.part) && (!b || gap(o) < gap(b))) b = o;
  if (b && gap(b) < gap(now) * MOUSE.stick) { G.tgt = { r: b.r, part: b.part, by: G.time }; mouse.x = (x - b.x) * .5; mouse.y = (y - b.y) * .5; Snd.play('tap'); }
}

// ---------- looking around ----------
const orbit = out => { const c = G.cam, up = Math.atan2(c.h - 1.25, c.d) + c.tilt, l = Math.hypot(c.d, c.h - 1.25) * (Y.k ?? 1); return out.set(Math.sin(c.yaw) * Math.cos(up) * l, Math.sin(up) * l, Math.cos(c.yaw) * Math.cos(up) * l); };
function lookBy(dx, dy) { // the camera moves with the mouse at once. Only its walk behind him is smoothed
  const c = G.cam, a = orbit(t1).clone(); c.yaw -= dx * MOUSE.turn; c.tilt = clamp(c.tilt + dy * MOUSE.turn * .7, ...MOUSE.tilt); c.look = MOUSE.follow; camP.add(orbit(t1).sub(a)); mouse.seen = true;
}
const attackYaw = () => { if (touch || !mouse.clicks) return P.yaw; const m = moveDir(t3); return m.lengthSq() > .05 ? Math.atan2(m.x, m.z) : G.cam.yaw + Math.PI; }; // with nothing to aim at, a click hits where he walks or where you look

// ---------- holding on to the mouse ----------
function grabMouse() { if (touch || mouse.locked || !inPlay()) return; const q = $('view').requestPointerLock?.(); q?.catch?.(() => { }); } // a refusal also arrives as pointerlockerror
function mouseUpdate(dt) { // every frame, also while paused
  const want = !touch && inPlay(); if (want !== mouse.want) { mouse.want = want; mouse.x = mouse.y = 0; if (want) { mouse.tries = 5; mouse.since = clock(); document.activeElement?.blur?.(); grabMouse(); } else if (mouse.locked) { mouse.letGo = true; document.exitPointerLock(); } }
  if (!touch) { const k = Math.exp(-MOUSE.settle * dt); mouse.x *= k; mouse.y *= k; if (G.tgt && inPlay()) G.cam.tilt = damp(G.cam.tilt, 0, 4, dt); }
  setIf('grab', want && !mouse.locked && clock() - mouse.since > 2, v => $('grab').hidden = !v);
}

// ---------- settings ----------
const PREFS_KEY = 'wrenchling-settings', prefs = { mouse: MOUSE.speed, ...readSave(PREFS_KEY) };
const mouseRate = () => MOUSE.perStep ** (prefs.mouse - MOUSE.speed) / ui;
function mouseSpeed(by) { prefs.mouse = clamp((+prefs.mouse || MOUSE.speed) + by, 1, MOUSE.speeds); $('speedNow').textContent = prefs.mouse; $('slower').disabled = prefs.mouse <= 1; $('faster').disabled = prefs.mouse >= MOUSE.speeds; try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (_) { } }

// ---------- touch or not ----------
function useTouch(on) { // follows what you last used, so a laptop with a touchscreen can do both
  touch = on; document.body.classList.toggle('pc', !on); $('stick').hidden = !on; for (const e of document.querySelectorAll('[data-words]')) if (!e.disabled) e.textContent = words(e.dataset.words);
  $('pauseBtn').querySelector('kbd')?.remove(); $('pauseBtn').insertAdjacentHTML('beforeend', badge('pause')); $('use').innerHTML = 'Workbench' + badge('tear'); $('both').innerHTML = 'Press both!' + badge('finisher');
  pads(); for (const k of ['clean', 'hint', 'cb']) delete seen[k]; if (G.mode === 'bench') drawBench(); if (G.mode === 'pause') helpList(); resize();
}
const screenScale = () => touch ? 1 : clamp(Math.min(innerHeight / SCREEN.height, innerWidth / SCREEN.width), 1, SCREEN.most);
const dropKeys = () => { input.keys = {}; for (const s of ['L', 'R']) release(s); };

function bindPc() {
  const real = matchMedia('(any-pointer:fine)'); // a phone has no mouse, whatever its browser says it was tapped with
  addEventListener('pointerdown', e => { const t = e.pointerType !== 'mouse'; if (t !== touch && (t || real.matches)) useTouch(t); }, true);
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return; const a = KEYS[e.code]; if (!a) return; if (touch) useTouch(false);
    if (a === 'confirm' && document.activeElement?.matches('button:focus-visible')) return; // Tab and Enter work as on any page
    if (inPlay() || a === 'confirm') e.preventDefault(); if (e.repeat) return; if (a === 'armL' || a === 'armR') mouse.clicks = false; input.keys[e.code] = true; DO[a]?.[0]();
  });
  addEventListener('keyup', e => { input.keys[e.code] = false; DO[KEYS[e.code]]?.[1]?.(); });
  addEventListener('mousedown', e => {
    if (touch || !inPlay()) return; if (e.button) e.preventDefault(); /* no scroll wheel mode, no going back a page */ if (e.target.closest?.('button')) return;
    if (!mouse.locked) { mouse.tries = 3; grabMouse(); } const a = BUTTONS[e.button]; if (a) { mouse.clicks = true; DO[a][0](); }
  });
  addEventListener('mouseup', e => { if (touch) return; if (e.button > 2 && inPlay()) e.preventDefault(); DO[BUTTONS[e.button]]?.[1]?.(); });
  addEventListener('mousemove', e => {
    if (touch || !['fight', 'won'].includes(G.mode)) return; const k = mouseRate(), dx = clamp(e.movementX, -MOUSE.jump, MOUSE.jump) * k, dy = clamp(e.movementY, -MOUSE.jump, MOUSE.jump) * k; if (!dx && !dy) return;
    if (G.tgt) { if (P.act?.kind !== 'tear') pointAt(dx, dy); } else lookBy(dx, dy);
  });
  addEventListener('wheel', e => {
    if (touch || !inPlay()) return; e.preventDefault(); mouse.wheel += e.deltaY * (e.deltaMode ? 33 : 1); if (Math.abs(mouse.wheel) < MOUSE.wheel) return; const way = Math.sign(mouse.wheel); mouse.wheel = 0; if (clock() - mouse.wheelAt < MOUSE.wheelWait) return; mouse.wheelAt = clock(); nextLimb(way);
  }, { passive: false });
  document.addEventListener('pointerlockchange', () => {
    mouse.locked = document.pointerLockElement === $('view'); if (mouse.locked) { if (!inPlay()) { mouse.letGo = true; document.exitPointerLock(); } return; }
    const mine = mouse.letGo; mouse.letGo = false; for (const s of ['L', 'R']) release(s); if (!mine && inPlay()) { mouse.lostAt = clock(); pause(true); } // Esc
  });
  document.addEventListener('pointerlockerror', () => { if (mouse.tries-- > 0) setTimeout(grabMouse, 450); }); // browsers refuse for about a second after Esc
  addEventListener('blur', dropKeys); $('slower').onclick = () => mouseSpeed(-1); $('faster').onclick = () => mouseSpeed(1); mouseSpeed(0); useTouch(touch);
}
