// Runs the set-ups in data/setups.js: which one a hit completes, what it does, and how the screen shows it is ready.
'use strict';
const partsOn = () => Object.keys(SLOTS).filter(s => !noRoom(s) && works(s)).map(wornAt); // the parts he wears that work
const readySetups = (on = partsOn()) => Object.values(SETUPS).filter(u => u.from.some(k => on.includes(k)) && u.by.some(k => on.includes(k))); // the ones he can do with what he wears
const canUse = (u, part, step = 0) => u.by.includes(part) && (u.step === undefined || u.step === step);
const setupFor = (r, part, arm, step) => r.d.thing ? null : Object.values(SETUPS).find(u => canUse(u, arm, step) && STATES[u.when].on(r, part)) || null; // the set-up this hit would complete

function tellSetup(u, r, part) { // the name pops up once for each time a robot gets into that state, not for every cut
  const key = u.name + part; if (G.time < (r.shown?.[key] || 0)) return; (r.shown ||= {})[key] = G.time + 1.6; r.part(part, t3); const e = $('setup'); e.textContent = u.name; e.className = ''; void e.offsetWidth; e.className = 'go'; fx.sparks(t3, 14, u.sparks, 6); Snd.play('full'); G.setups = (G.setups || 0) + 1;
}
function cutOpen(r, part, n) { // blades lay the wires bare after a few hits on the same spot
  if (r.d.thing || !r.alive || r.gone[part]) return; const o = r.open ||= {}, c = r.cuts ||= {}; if (!(o[part] > G.time)) { const q = c[part]; c[part] = q && G.time - q.t < 3 ? { n: q.n + n, t: G.time } : { n, t: G.time }; if (c[part].n < CUT.cuts) return; }
  o[part] = G.time + CUT.time; c[part] = null;
}
function forgetSetups(r) { r.pulled = r.flung = 0; r.open = {}; r.cuts = {}; r.shown = {}; r.clean = 0; }

// ---------- throwing ----------
function fling(r, f, arm) { // up in an arc and down on the nearest other robot
  const o = G.robots.filter(q => q !== r && q.alive && q.st !== 'drop' && !q.d.giant).sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z))[0], far = o ? Math.hypot(o.x - r.x, o.z - r.z) : 0, k = far ? Math.min(1, 9 / far) : 0;
  r.cancel(); r.poise = 0; r.kx = r.kz = 0; r.air = { x0: r.x, z0: r.z, x1: o ? lerp(r.x, o.x, k) : r.x, z1: o ? lerp(r.z, o.z, k) : r.z, high: 1.6 + far * .16, to: k === 1 ? o : null, f, arm }; r.set('thrown'); word('ブォンッ', r.crown, '#ff8a7a', 1.4); Snd.play('hum');
}
function crash(r) { // it comes down
  const { f, arm } = r.air; r.air = null; r.y = 0; t1.set(r.x, 0, r.z); fx.puff(t1, 14, 1, 5); fx.ring(t1, f.radius * 1.4, 0xffd9a0, .4); fx.star(t1.setY(.8), 'heavy', 3.6); fx.kick(.55); Snd.play('boom'); Snd.play('clang'); word('ドガシャッ', r.J.core, '#ffc928', 1.6); G.stop = .08; r.set('stagger');
  for (const q of G.robots) if (q !== r && q.alive && q.st !== 'drop' && Math.hypot(q.x - r.x, q.z - r.z) - q.d.radius < f.radius) q.hit(q.aimPart('body'), f.others, { arm, poise: 99 });
  r.hit('body', f.damage, { arm, poise: 0 });
}

// ---------- on the screen ----------
const PADS = { L: 'L', R: 'R', head: 'H' };
function showSetups(dt) { // the button that would complete a set-up glows, and bare wires spark
  const tg = G.tgt, r = tg?.r, live = r && !r.d.thing && r.alive && r.st !== 'drop' && G.mode === 'fight', on = readySetups(); let cue = null;
  for (const s in PADS) { const k = wornAt(s), u = live && works(s) && on.find(u => u.by.includes(k) && STATES[u.when].on(r, tg.part)); if (u) cue ||= u; setIf('now' + s, !!u, v => $('pad' + PADS[s]).classList.toggle('now', v)); }
  if (cue) tell('setup-' + cue.when, cue.cue, 3);
  if (on.some(u => u.when === 'cut')) for (const q of G.robots) if (q.alive && q.open) for (const n in q.open) if (q.open[n] > G.time && !q.gone[n] && Math.random() < dt * 11) { q.part(n, t1); fx.crackle(t1, .42, .045); fx.sparks(t1, 1, [0x8ffff0, 0xffe14d], 2.4); }
}
