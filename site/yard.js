// Exploring the scrapyard: walking and climbing, gates, crates, finds, robots that notice you, and what to do next.
// The yard itself is data (data/yard.js). Fights work exactly as they do in the practice fights.
'use strict';
const Y = { built: null, hot: false, on: null, vy: 0, open: {}, cleared: {}, found: {}, bench: 'home', done: false, time: 0, scrapped: 0, place: null, near: null, anims: [], live: {}, picks: [] };
const TOYS = YARD.finds.filter(f => f.kind === 'toy').length;
const findOf = id => YARD.finds.find(f => f.id === id);
const inRect = (l, x, z, m = 0) => { const dx = x - l.x, dz = z - l.z, a = dx * l.c - dz * l.s, b = dx * l.s + dz * l.c; return { a, b, in: Math.abs(a) < l.w / 2 + m && Math.abs(b) < l.d / 2 + m }; };

// ---------- things you can hit ----------
class Thing { // looks enough like a robot for every attack to work on it
  constructor(o) {
    const { at, ...rest } = o; Object.assign(this, { width: 0 }, KINDS[o.kind], rest); this.st = 'idle'; this.gone = {}; this.loose = {}; this.limbs = []; this.kx = this.kz = 0; this.d = { radius: this.r, limbs: {}, name: '', thing: true };
    const M = o.ledge ? makeThing({ kind: 'plate' }) : makeThing(this); this.g = M.g; this.parts = M.parts; this.lamp = M.lamp; this.rest = this.parts.map(p => [p.position.clone(), p.rotation.clone()]); Y.built.root.add(this.g);
    if (o.road) { const q = acrossRoad(o.road, o.t); this.x = q.x; this.z = q.z; this.ry = q.ry; } else if (o.ledge) { const l = o.ledge; this.x = l.x + l.s * l.d / 2; this.z = l.z + l.c * l.d / 2; this.ry = l.ry; } else { const p = YARD.places[o.face]; this.x = at[0]; this.z = at[1]; this.ry = p ? Math.atan2(p.x - this.x, p.z - this.z) : (this.x * 7) % 1; }
    this.g.position.set(this.x, 0, this.z); this.g.rotation.y = this.ry; this.reset();
  }
  reset() { this.alive = true; this.found = false; if (this.falls === 'dug') this.g.visible = false; this.left = this.hp; this.gives = this.cans; this.parts.forEach((p, i) => { p.position.copy(this.rest[i][0]); p.rotation.copy(this.rest[i][1]); p.visible = true; }); if (this.falls === 'dug') this.move(0); if (this.id && Y.open[this.id]) this.open(true); }
  // the same questions the fight code asks a robot
  at() { if (!this.side) return { x: this.x, z: this.z, r: this.width ? .4 : this.r }; const c = Math.cos(this.ry), s = Math.sin(this.ry); return { x: this.x + this.side * c + .6 * s, z: this.z - this.side * s + .6 * c, r: this.r }; }
  near() { if (!this.width || this.side) { const q = this.at(); return Math.hypot(P.p.x - q.x, P.p.z - q.z) - q.r; } const q = this.along(P.p.x, P.p.z); return Math.hypot(P.p.x - q[0], P.p.z - q[1]) - .4; }
  along(x, z) { const c = Math.cos(this.ry) * this.width / 2, s = Math.sin(this.ry) * this.width / 2; return segNear(x, z, [this.x - c, this.z + s, this.x + c, this.z - s]); }
  dist() { const q = this.at(); return Math.hypot(P.p.x - q.x, P.p.z - q.z); }
  part(n, out) { const q = this.at(); return out.set(q.x, this.top, q.z); }
  aimPart() { return 'body'; } shut() { return false; } isLoose() { return false; } reachTo() { return 99; } shock() { } tug() { } low() { return true; }
  blocks() { return this.alive || this.shutNow; }
  works(arm) { return !this.arm || this.arm === arm; }
  get there() { return this.alive && (!this.needs || !!this.found); } // buried things are only there for someone who hears them
  hit(part, dmg, o) {
    if (!this.alive) return; if (!this.works(o.arm)) { Snd.play('clang'); if (this.say) say(this.say, 3); return; } if (this.kind === 'plate') return;
    this.left -= dmg; this.shake = .2; const q = this.part('body', t1); if (this.kind === 'drinks') { if (this.left <= 0) { this.left = this.hp; if (this.gives > 0) { this.gives--; Snd.play('clang'); word('ガコン', this.g, '#8ffff0', 1.2); drop('can', this.x + Math.sin(this.ry) * 1.3, this.z + Math.cos(this.ry) * 1.3); } else say('Empty. It fills up when you use a workbench.', 2.5); } return; }
    if (this.arm) { word(this.kind === 'fuse' ? 'ビリビリ' : 'ピシッ', this.g, '#fff', 1.1); fx.sparks(q, 8, [GATE[this.kind], 0xffffff], 5); }
    if (this.left <= 0) { this.open(); if (this.id) { Y.open[this.id] = 1; save(); after(this.id); } }
  }
  open(quiet) {
    this.alive = false; const q = this.part('body', t2); if (this.lamp) this.lamp.material.color.setHex(0x5dff9a);
    if (this.kind === 'crate' || this.falls === 'burst') { for (const p of this.parts) p.visible = false; if (quiet) return; this.free(); fx.puff(t1.set(this.x, 0, this.z), 14, .9, 5); fx.sparks(q, 22, this.kind === 'crate' ? [0xb98452, 0x8a5a34, 0xffc928] : [0xd9cfc6, 0x9aa3ab, 0xff7f1f], 7); fx.star(q, 'heavy', this.kind === 'crate' ? 2.2 : 4.5); Snd.play('boom'); wordAt(this.kind === 'crate' ? 'バキッ' : 'ドガァン', q, '#ffc928', this.kind === 'crate' ? 1.1 : 1.8); fx.scrap(q, this.scrap || 8); fx.kick(this.kind === 'crate' ? .15 : .6); return; }
    if (this.falls === 'dug') { this.move(1); this.g.visible = true; if (quiet) return; this.free(); fx.puff(t1.set(this.x, 0, this.z), 16, .8, 5); fx.star(q, 'heavy', 2.4); fx.kick(.2); Snd.play('fit'); wordAt('ザクッ', q, '#ffc928', 1.4); fx.scrap(q, this.scrap); return; }
    if (quiet) return this.move(1); fx.star(q, 'heavy', 3.4); fx.kick(.4); Snd.play(this.falls === 'slide' ? 'shock' : 'cut'); wordAt(this.falls === 'slide' ? 'ウィーン' : 'スパッ', q, '#ffc928', 1.6); animate(this.falls === 'slide' ? 1.1 : .55, u => this.move(u), () => { if (this.falls === 'flat') { fx.puff(t1.set(this.x, 0, this.z), 16, 1.6, 4); fx.kick(.4); Snd.play('boom'); } });
  }
  free() { const f = this.hides && !Y.found[this.hides] && !Y.picks.some(o => o.id === this.hides) && findOf(this.hides); if (f) drop(f.kind, this.x, this.z, 0, f.id); } // what was inside
  move(u) { // how far open the gate is, 0 to 1
    if (this.falls === 'dug') { this.parts[0].visible = u < 1; this.parts[1].visible = u >= 1; return; } if (this.falls === 'flat') { this.parts[0].rotation.x = -Math.PI / 2 * u * u * .97; this.parts[0].position.y = u * .12; } else if (this.falls === 'slide') this.parts.forEach((p, i) => { p.position.x = this.rest[i][0].x + (i ? 1 : -1) * this.width * .47 * ease(u); });
  }
  pull(a) { // the Magnet arm: up you go
    if (this.kind !== 'plate') return; const l = this.ledge, x = l.x + l.s * (l.d / 2 - .9), z = l.z + l.c * (l.d / 2 - .9); P.held.L = P.held.R = false; P.queue = []; P.buf = null; Snd.play('hum'); G.hints.climb = 1;
    P.act = { kind: 'climb', t: 0, from: snap(), x0: P.p.x, y0: P.p.y, z0: P.p.z, x1: x, y1: l.h, z1: z, side: a.side, ledge: l };
  }
}
const animate = (time, step, end) => Y.anims.push({ t: 0, time, step, end });
const thingNear = (max = 3) => { // what you would hit right now if there is no robot to fight
  let b = null; for (const q of Y.things) { if (!q.there) continue; const pl = q.kind === 'plate', d = q.near() - (pl ? 0 : 0); if (pl ? !(d < q.reach && P.p.y < 1 && ['L', 'R'].some(s => armOf(s) === 'magnet' && !isBroken(s))) : d > max || Math.abs(P.p.y) > 1) continue; const s = d + (pl ? 1 : 0); if (!b || s < b.s) b = { r: q, part: 'body', s }; } return b;
};

// ---------- finds ----------
function drop(kind, x, z, y = 0, id) { const f = makeFind(kind, id && findOf(id).gives); f.g.position.set(x, y, z); Y.built.root.add(f.g); const o = { kind, id, x, y, z, ...f, t: 0 }; Y.picks.push(o); return o; }
function take(o) {
  o.g.visible = false; o.taken = true; const p = t1.set(o.x, o.y + .7, o.z); fx.star(p, 'hit', 1.8); fx.sparks(p, 14, [0xffe14d, 0xffffff], 4); Snd.play(o.kind === 'can' ? 'fit' : 'win');
  if (o.kind === 'can') { P.hp = Math.min(100, P.hp + 45); wordAt('ゴクゴク', p, '#8ffff0', 1.2); return; }
  Y.found[o.id] = 1; wordAt('ゲット！', p, '#ffc928', 1.6); if (o.kind === 'part') { const k = findOf(o.id).gives; G.owned[k] = true; G.got.push(k); banner(PARTS[k].name + ' ' + SLOT_OF[k].noun); say(`${oneOf(k)[0].toUpperCase() + oneOf(k).slice(1)}! Fit ${itOf(k)} at a workbench.`, 5); } else if (o.kind === 'battery') { G.cells = cells(); banner('Power up'); say(`A battery! You can now carry ${powerMax()} power of robotic parts.`, 5); } else { const n = toys(); say(n === TOYS ? 'That is all of the tin robots!' : `Tin robot ${n} of ${TOYS}.`, 3); } save();
}
const cells = () => YARD.finds.filter(f => f.kind === 'battery' && Y.found[f.id]).length;
const toys = () => YARD.finds.filter(f => f.kind === 'toy' && Y.found[f.id]).length;

// ---------- robots ----------
const inPlace = (id, m = 0) => { const q = YARD.places[id]; return Math.hypot(P.p.x - q.x, P.p.z - q.z) < q.r - m; };
const groupReady = (id, g) => !Y.cleared[id] && !Y.live[id] && (!g.after || Y.cleared[g.after] || Y.open[g.after]) && !(g.spare && G.owned[g.gives]);
function spawn(id) {
  const g = YARD.groups[id], pl = YARD.places[g.at], used = new Set(G.robots); Y.live[id] = { id, g, awake: !!(g.drop || g.boss), t: 0, robots: g.robots.map(([type, x, z], i) => {
    let r = G.pool.find(q => q.type === type && !used.has(q)); if (!r) G.pool.push(r = makeRobot(type, G.pool.length)); used.add(r); r.reset(g.level, x, z, .2 + i * .35, { x: pl.x, z: pl.z, r: pl.r - .6 }); r.group = id;
    if (!g.drop && !g.boss) { r.y = 0; r.awake = false; r.watch = Math.atan2(pl.x - x, pl.z - z) + (i % 2 ? 2 : -.6); r.yaw = r.watch; r.set('idle'); r.place(); } G.robots.push(r); return r;
  }) };
}
function despawn(id) { const L = Y.live[id]; if (!L) return; for (const r of L.robots) { r.root.visible = false; r.hide(); } G.robots = G.robots.filter(r => !L.robots.includes(r)); if (G.tgt && L.robots.includes(G.tgt.r)) G.tgt = null; delete Y.live[id]; }
const spawnAll = () => { for (const [id, g] of Object.entries(YARD.groups)) if (!g.boss && !g.drop && groupReady(id, g)) spawn(id); };
const noticeAt = () => Math.max(YARD.least, YARD.notice - YARD.perPart * Object.keys(SLOTS).filter(s => !PARTS[wornAt(s)].starter).length); // the more robotic you look, the closer you get
function wake(id) { const L = Y.live[id]; if (!L || L.awake) return; L.awake = true; for (const r of L.robots) if (r.alive) { r.awake = true; r.cool = .7; word('！', r.crown, '#ffc928', 1.6); } Snd.play('warn'); }
function groupOver(r) { // called when a robot blows up
  Y.scrapped++; const L = Y.live[r.group]; if (!L || L.robots.some(q => q.alive)) return; const g = L.g, id = r.group; L.over = 3; if (g.gives && !G.owned[g.gives]) { say(`No ${SLOT_OF[g.gives].many || g.spare ? 'head' : 'arm'} left to take. Another ${r.d.name} will come once you have used a workbench.`, 5); L.back = true; } else { Y.cleared[id] = 1; if (g.boss) banner(r.d.name + ' down'); const s = Object.values(YARD.groups).find(s => s.spare && s.after === id && !G.owned[s.gives]); if (s) say(`Another ${ROBOTS[s.robots[0][0]].name} will turn up once you have used a workbench.`, 5); } save(); after(id);
}
function after(id) { for (const [k, g] of Object.entries(YARD.groups)) if (g.after === id && !g.spare && groupReady(k, g)) { spawn(k); if (g.drop) { banner('Ambush'); Snd.play('horn'); } } const n = goal(); if (n && Y.said !== n) { Y.said = n; Y.sayIn = 2.2; } }

// ---------- what to do next ----------
const reached = u => u === 'done' ? Y.done : u in G.owned ? G.owned[u] || YARD.goals.some((g, i) => g.wear === u && Y.open[g.until]) : Y.open[u] || Y.cleared[u] || Y.found[u];
const wearing = k => Object.keys(SLOTS).some(s => wornAt(s) === k && works(s) && !noRoom(s));
const goal = () => YARD.goals.find(g => !reached(g.until));
function goalSpot(g) { // where the arrow points: to a workbench first if you still need to put the arm on
  if (!g) return null; if (!g.wear || wearing(g.wear)) { if (typeof g.at?.[0] !== 'string') return g.at; const L = g.at.map(id => Y.live[id]).find(L => L && L.over === undefined), r = L?.robots.find(r => r.alive); return r && [r.x, r.z]; } return Object.values(YARD.benches).filter(([, , need]) => !need || Y.open[need] || Y.cleared[need]).sort((a, b) => Math.hypot(a[0] - P.p.x, a[1] - P.p.z) - Math.hypot(b[0] - P.p.x, b[1] - P.p.z))[0] || g.at;
}
const yardMeta = () => { const n = toys(); return `Scrap ${G.scrap}${n && !Y.hot && !G.tgt ? `\nTin robots ${n} of ${TOYS}` : ''}`; };
function yardHint() {
  if (Y.near?.bench && !Y.hot) return ''; const q = Y.near?.thing; if (q && !['L', 'R'].some(s => q.works(armOf(s))) && !(q.works(G.head) && headUse()) && q.hint) return q.hint; if (q?.kind === 'plate') return words('Press [the Magnet arm button|<arm>] to pull yourself up.', armOf('L') === 'magnet' ? 'L' : 'R'); if (q?.kind === 'drinks' && !G.hints.drinks) return q.hint;
  const g = goal(); return Y.calm < 9 || !g ? '' : g.text;
}

// ---------- walking about ----------
function yardWalk(dt) { // keep him inside the yard, out of things, and on or off the containers
  const p = P.p; if (P.act?.kind === 'climb' || P.act?.up) return;
  if (Y.on) { const l = Y.on, q = inRect(l, p.x, p.z), bridge = l.exit && Math.abs(q.a) < .9 && q.b < 0 && q.b > -l.d / 2 - 14.4; if (q.in || bridge) { p.y = l.h; return; }
    const from = inRect(l, Y.px, Y.pz), off = walkGap(p.x, p.z) < -.25 && !(l.exit && from.b < -l.d / 2); if (off) { Y.on = null; Y.vy = 1; } else { const a = from.b < -l.d / 2 ? clamp(q.a, -.88, .88) : clamp(q.a, -l.w / 2 + .01, l.w / 2 - .01), b = clamp(q.b, from.b < -l.d / 2 ? -l.d / 2 - 14.38 : -l.d / 2 + .01, l.d / 2 - .01); p.x = l.x + a * l.c + b * l.s; p.z = l.z - a * l.s + b * l.c; p.y = l.h; return; } }
  if (p.y > 0) { Y.vy -= 26 * dt; p.y += Y.vy * dt; if (p.y <= 0) { p.y = 0; fx.puff(p, 8, .4, 3); fx.kick(.1); Snd.play('step'); } }
  push(p, .42, p.y); for (const s of [0, 1]) inside(p); push(p, .42, p.y);
}
function pushBox(l, p, m) { // l: a turned box with a middle (x, z), a size (w, d) and its angle as c and s
  const q = inRect(l, p.x, p.z, m); if (!q.in) return; let { a, b } = q; const ex = l.w / 2 + m - Math.abs(a), ez = l.d / 2 + m - Math.abs(b); if (ex < ez) a += Math.sign(a || 1) * ex; else b += Math.sign(b || 1) * ez; p.x = l.x + a * l.c + b * l.s; p.z = l.z - a * l.s + b * l.c;
}
function push(p, m, y = 0) { // out of anything solid
  for (const q of Y.built.bumps) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1e-3, r = q.r + m; if (d < r) { p.x = q.x + dx / d * r; p.z = q.z + dz / d * r; } }
  for (const s of Y.built.shelters) pushBox(s, p, m);
  for (const l of Object.values(Y.ledges)) if (y <= l.h - .25) pushBox(l, p, m);
  for (const q of Y.things) { if (!q.blocks() || q.kind === 'plate' || q.block === 0) continue; const [cx, cz] = q.width ? q.along(p.x, p.z) : [q.x, q.z], r = q.width ? .55 + m : q.block + m - .42, dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz) || 1e-3; if (d < r) { if (q.width) { const n = Math.sin(q.ry) * dx + Math.cos(q.ry) * dz < 0 ? -1 : 1; if (Math.hypot(dx, dz) < .05) { p.x += Math.sin(q.ry) * n * r; p.z += Math.cos(q.ry) * n * r; continue; } } p.x = cx + dx / d * r; p.z = cz + dz / d * r; } }
}
function inside(p) { let b = null, d = 1e9; for (const s of SHAPES) { const g = shapeGap(s, p.x, p.z); if (g < d) { d = g; b = s; } } if (d <= 0) return; const [cx, cz] = b.seg ? segNear(p.x, p.z, b.seg) : [b.x, b.z], l = Math.hypot(p.x - cx, p.z - cz), k = b.r / l; p.x = cx + (p.x - cx) * k; p.z = cz + (p.z - cz) * k; }
const solidAt = (x, y, z) => y < 1.7 && Y.built.bumps.some(q => Math.hypot(x - q.x, z - q.z) < q.r + .2) || Object.values(Y.ledges).some(l => y < l.h + .2 && inRect(l, x, z, .3).in) || Y.things.some(q => q.alive && q.width && y < 2.6 && (([a, b]) => Math.hypot(x - a, z - b) < .7)(q.along(x, z))); // what a low camera would end up inside of
function yardCam(v, dt, cut) { // pull the camera in when a wall would be in the way. Looking up brings it down among the walls and containers, so there it stays further from them
  let k = 1; const c = P.p, low = G.cam.tilt < 0; for (let i = 3; i <= 14; i++) { const u = i / 14, x = c.x + (v.x - c.x) * u, z = c.z + (v.z - c.z) * u, y = low ? lerp(1.25, v.y, u) : 9; if (walkGap(x, z) > (low ? lerp(.1, 2.1, clamp((y - 1.6) / 1.1, 0, 1)) : 2.1) || low && solidAt(x, y + c.y, z)) { k = Math.max(.3, (i - 1) / 14); break; } } Y.k = cut ? k : damp(Y.k ?? k, k, k < (Y.k ?? k) ? 9 : 2.5, dt); v.x = c.x + (v.x - c.x) * Y.k; v.z = c.z + (v.z - c.z) * Y.k; v.y += (1 - Y.k) * 1.7;
}

function hitsBox(a, b, x, y, z) { // does the line from a to b pass through a box round the origin with these half sizes?
  let lo = 0, hi = 1; for (const [p, d, h] of [[a.x, b.x - a.x, x], [a.y, b.y - a.y, y], [a.z, b.z - a.z, z]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(p) > h) return false; continue; } const u = (-h - p) / d, v = (h - p) / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); } return lo <= hi;
}
const eye = new V3(), eye2 = new V3(), sight = [new V3(), new V3(), new V3()];
function seeThrough(dt) { // a shelter turns to glass only while it is really between the camera and him, or the robot he is fighting
  const p = P.p, c = camera.position, r = G.tgt?.r, n = r && !r.d.thing && r.dist() < 14 ? 3 : 2; sight[0].set(p.x, p.y + 1.5, p.z); sight[1].set(p.x, p.y + .3, p.z); if (n > 2) r.part('body', sight[2]);
  for (const s of Y.built.shelters) {
    const near = G.mode !== 'bench' && Math.hypot(p.x - s.x, p.z - s.z) < 16; let lid = false, legs = false;
    if (near) for (let i = 0; i < n; i++) { const q = sight[i]; lid ||= hitsBox(s.lid.worldToLocal(eye.copy(c)), s.lid.worldToLocal(eye2.copy(q)), LID.w / 2 + .3, .25, LID.d / 2 + .3); legs ||= s.veil.some(o => { const [x, z] = segNear(o.x, o.z, [c.x, c.z, q.x, q.z]); return Math.hypot(x - o.x, z - o.z) < .34 && Math.hypot(x - q.x, z - q.z) > .7; }); }
    [lid, legs].forEach((on, i) => { const f = s.fade[i], k = damp(f.k, on ? .16 : 1, 9, dt), v = k > .99 ? 1 : k; if (v !== f.k) f.look(f.k = v); });
  }
}

// ---------- every frame ----------
function yardUpdate(dt) {
  Y.px = P.p.x; Y.pz = P.p.z; if (G.mode === 'fight') Y.time += dt; for (const a of Y.anims) { a.t += dt; a.step(Math.min(1, a.t / a.time)); if (a.t >= a.time) { a.dead = true; a.end?.(); } } Y.anims = Y.anims.filter(a => !a.dead);
  const p = P.p, see = noticeAt(); let hot = false;
  for (const [id, L] of Object.entries(Y.live)) {
    if (L.over !== undefined) { if ((L.over -= dt) <= 0) despawn(id); continue; } const pl = YARD.places[L.g.at], out = Math.hypot(p.x - pl.x, p.z - pl.z) - pl.r;
    if (!L.awake && P.hp > 0 && P.p.y < 1 && out < .5 && L.robots.some(r => r.dist() < see)) wake(id); L.t = L.awake && out > 7 ? L.t + dt : 0;
    if (L.t > 1.5 && !L.g.boss) { L.awake = false; for (const r of L.robots) if (r.alive) { r.awake = false; r.watch = r.yaw; if (['windup', 'strike', 'recover', 'hop'].includes(r.st)) { r.cancel(); r.y = 0; r.set('idle'); } } }
    if (L.awake) hot = true; for (const r of L.robots) if (r.alive && r.st !== 'drop' && !r.d.giant) push(r, r.d.block * .55);
  }
  Y.hot = hot; Y.calm = hot ? 0 : (Y.calm || 0) + dt;
  for (const [id, g] of Object.entries(YARD.groups)) if (g.drop && Y.calm > 1.5 && groupReady(id, g) && inPlace(g.at, 2) && P.hp > 0) after(g.after); // an ambush you ran from, or lost to, is still waiting
  const b = YARD.groups.boss; if (groupReady('boss', b) && Y.open.gate && Math.hypot(p.x, p.z) < 8.5 && P.hp > 0) { spawn('boss'); world.crane.visible = false; banner('Boss'); }
  for (const q of Y.things) { // gates that shut behind you, shaking crates, and what stands right in front of you
    if (q.shutFor) { const on = !!Y.live[q.shutFor] && Y.live[q.shutFor].over === undefined && !q.alive; if (on !== !!q.shutNow) { q.shutNow = on; Snd.play('clang'); animate(.7, u => q.move(on ? 1 - u : u)); } }
    if (q.shake > 0) { q.shake -= dt; q.g.position.x = q.x + (q.shake > 0 ? Math.sin(G.time * 70) * .05 : 0); } if (q.kind === 'plate') q.parts[0].scale.setScalar(1 + Math.max(0, Math.sin(G.time * 4)) * .07);
  }
  for (const o of Y.picks) { if (o.taken) continue; o.t += dt; o.m.rotation.y += dt * 1.8; o.m.position.y = Math.abs(Math.sin(o.t * 2.6)) * .16; o.halo.scale.setScalar(1 + (o.t * .9 % 1) * .5); o.halo.material.opacity = .8 * (1 - o.t * .9 % 1); if (P.hp > 0 && o.t > .6 && Math.hypot(p.x - o.x, p.z - o.z) < 1.1 && Math.abs(p.y - o.y) < 1.2) take(o); } Y.picks = Y.picks.filter(o => !o.taken || o.g.parent && (o.g.removeFromParent(), false));
  // lock on to a robot that has seen you, let go of one that is far away
  const T = G.tgt?.r; if (T && !T.d.thing && (!T.alive || T.dist() > (T.awake ? 17 : 9))) G.tgt = null; if (!G.tgt && hot) { const r = G.robots.filter(r => r.alive && r.awake && r.dist() < 15).sort((a, c) => a.dist() - c.dist())[0]; if (r) G.tgt = { r, part: 'body' }; }
  // what is within reach: a workbench, or a thing worth a hint
  let bench = null; for (const [id, [x, z]] of Object.entries(YARD.benches)) if (!hot && p.y < 1 && Math.hypot(p.x - x, p.z - z) < 2.6) bench = id; const th = hot ? null : Y.things.filter(q => q.there && q.hint && q.near() < (q.kind === 'plate' ? 5.5 : 3.4) && p.y < 1).sort((a, c) => a.near() - c.near())[0]; if (th?.kind === 'drinks' && th.gives < th.cans) G.hints.drinks = 1; Y.near = { bench, thing: th };
  if (Y.sayIn > 0 && !hot && (Y.sayIn -= dt) <= 0) { const g = goal(); if (g) say(g.text, 6); }
  const pl = Object.entries(YARD.places).find(([, q]) => Math.hypot(p.x - q.x, p.z - q.z) < q.r - 1.5)?.[0]; if (pl && pl !== Y.place) { Y.place = pl; if (!hot && !(Y.seen[pl] > Y.time - 60)) banner(YARD.places[pl].name); } if (pl) Y.seen[pl] = Y.time;
  if (Y.on?.exit && inRect(Y.on, p.x, p.z).b < -9) finish();
  yardLight(); const A = Y.arrow, g = goal(), to = goalSpot(g); if (A.visible = !!to && !hot && !Y.near.bench && p.y < .1 && Math.hypot(p.x - to[0], p.z - to[1]) > 5 && G.mode === 'fight') { const a = Math.atan2(to[0] - p.x, to[1] - p.z), d = 1.25 + Math.sin(G.time * 5) * .08; A.position.set(p.x + Math.sin(a) * d, .04, p.z + Math.cos(a) * d); A.rotation.y = a; }
}
function yardLight() { // the sun's shadow follows him, in steps small enough not to flicker
  const s = 34 / 1024 * 8, x = Math.round(P.p.x / s) * s, z = Math.round(P.p.z / s) * s; sun.position.set(x - 13, 15, z + 4); sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld(); world.sky.position.set(P.p.x, 0, P.p.z);
  world.quay.visible = Math.hypot(P.p.x, P.p.z) < 58; // further away the walls hide it
  for (const c of Y.built.chunks) c.g.visible = G.mode !== 'title' && Math.hypot(c.x - P.p.x, c.z - P.p.z) - c.r < 46;
  for (const L of Object.values(Y.live)) for (const r of L.robots) if (r.alive && r.st !== 'drop') r.root.visible = r.awake || r.dist() < 34;
}

// ---------- starting, resting, leaving ----------
function buildOnce() {
  if (Y.built) return; Y.built = buildYard(scene); scene.add(sun.target);
  Y.ledges = Object.fromEntries(Object.entries(YARD.ledges).map(([id, o]) => { const c = YARD.places[o.place], ry = Math.atan2(c.x - o.at[0], c.z - o.at[1]), g = makeLedge(o, ry); Y.built.root.add(g); Y.built.chunks.push({ g, x: o.at[0], z: o.at[1], r: 4 }); return [id, { ...o, x: o.at[0], z: o.at[1], ry, c: Math.cos(ry), s: Math.sin(ry) }]; }));
  Y.things = [...YARD.things, ...Object.values(Y.ledges).map(ledge => ({ kind: 'plate', ledge }))].map(o => new Thing(o)); for (const q of Y.things) Y.built.chunks.push({ g: q.g, x: q.x, z: q.z, r: 3 });
  const s = new THREE.Shape(); s.moveTo(0, .34); s.lineTo(.26, -.12); s.lineTo(0, 0); s.lineTo(-.26, -.12); const a = new THREE.ShapeGeometry(s); a.rotateX(-Math.PI / 2); a.rotateY(Math.PI); Y.arrow = new THREE.Group(); for (const [c, k, y, z] of [[0x1c1a2b, 1.5, 0, -.03], [0xffc928, 1.1, .015, 0]]) { const m = new THREE.Mesh(a, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.scale.setScalar(k); m.position.set(0, y, z); Y.arrow.add(m); } Y.built.root.add(Y.arrow);
}
function showYard(on) { // swap between the yard and the single arena of the practice fights
  if (Y.built) Y.built.root.visible = on; world.plug.visible = !on; world.quay.visible = true; world.town.position.set(on ? -14 : 0, 0, on ? 100 : 0); if (!on) { sun.position.set(-13, 15, 4); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld(); world.sky.position.set(0, 0, 0); }
}
const yardState = () => ({ open: { ...Y.open }, cleared: { ...Y.cleared }, found: { ...Y.found }, bench: Y.bench, done: Y.done, time: Math.round(Y.time), scrapped: Y.scrapped });
function enterYard(fresh) {
  G.yard = true; buildOnce(); const s = fresh ? null : readSave(YARD_KEY); newGame(); if (s) load(s); const y = s?.yard || {}; G.hints = s ? { move: 1 } : {};
  Object.assign(Y, { open: { ...y.open }, cleared: { ...y.cleared }, found: { ...y.found }, bench: YARD.benches[y.bench] ? y.bench : 'home', done: !!y.done, time: y.time || 0, scrapped: y.scrapped || 0, seen: {}, place: null, anims: [], said: null, sayIn: 2.5 }); G.cells = cells();
  showYard(true); standUp(s ? YARD.benches[Y.bench] : [YARD.start.x, YARD.start.z]); save();
}
function standUp([x, z]) { // put him somewhere, with every robot he hasn't beaten back in its place
  for (const id of Object.keys(Y.live)) despawn(id); for (const r of G.pool) { r.root.visible = false; r.hide(); } G.robots = []; Y.live = {}; for (const o of Y.picks) o.g.removeFromParent(); Y.picks = []; Y.anims = [];
  only(null); $('hud').hidden = false; G.mode = 'fight'; Object.assign(P, { hp: 100, combo: 0, act: null, buf: null, queue: [], inv: 1, yaw: Math.PI, run: 0, calm: 9 }); P.held.L = P.held.R = false; P.p.set(x, 0, z); Y.on = null; Y.vy = 0; Y.hot = false; Y.calm = 0; Y.near = null; Y.k = undefined; G.fly = []; G.tgt = null; G.got = []; G.cam.yaw = 0; G.slow = 1; G.slowT = 0; G.stop = 0; sayT = 0; world.crane.visible = !Y.cleared.boss;
  for (const q of Y.things) { q.shutNow = false; q.reset(); } spawnAll(); for (const f of YARD.finds) if (!Y.found[f.id]) { if (f.inside) { const q = Y.things.find(q => q.hides === f.id && q.id && Y.open[q.id]); if (q) drop(f.kind, q.x, q.z, 0, f.id); continue; } const l = f.on && Y.ledges[f.on]; if (l) drop(f.kind, l.x - l.s * .3 + l.c * 1.5, l.z - l.c * .3 - l.s * 1.5, l.h, f.id); else drop(f.kind, f.at[0], f.at[1], 0, f.id); }
  yardLight(); wearAll(); boy.root.position.copy(P.p); boy.root.rotation.y = P.yaw; boy.root.updateMatrixWorld(true); neck(t1); scarves.forEach(s => s.reset(t1)); updateCamera(0, true); updateHud(0);
}
function restAt(id) { standUp(YARD.benches[id]); G.bench.set(YARD.benches[id][0], 0, YARD.benches[id][1]); }
function useBench() { const id = Y.near?.bench; if (!id || G.mode !== 'fight') return; Y.bench = id; const [x, z] = YARD.benches[id]; G.bench.set(x, 0, z); const n = G.got.length, k = G.got[n - 1]; openBench(n ? `You got ${oneOf(k)}${SLOT_OF[k].pair ? ' and built its twin' : ''}. Try ${itOf(k)} on.` : 'Rested. Your health is full again.'); }
const leaveBench = () => { standUp(YARD.benches[Y.bench]); const g = goal(), to = goalSpot(g); if (to) { P.yaw = Math.atan2(to[0] - P.p.x, to[1] - P.p.z); G.cam.yaw = P.yaw + Math.PI; updateCamera(0, true); yardLight(); } if (g) { Y.said = g; Y.sayIn = .6; } };
function finish() { if (G.mode !== 'fight') return; Y.done = true; save(); G.mode = 'done'; Snd.play('win'); const m = Math.floor(Y.time / 60), n = toys(); $('doneList').innerHTML = [`Time: ${m} minutes ${Math.floor(Y.time % 60)} seconds`, `Robots scrapped: ${Y.scrapped}`, `Tin robots found: ${n} of ${TOYS}`, `Batteries found: ${cells()} of ${YARD.finds.filter(f => f.kind === 'battery').length}`].map(x => `<li>${x}</li>`).join(''); only('done'); }
function keepExploring() { const l = Y.ledges.quay; only(null); G.mode = 'fight'; P.p.set(l.x, l.h, l.z); Y.on = l; }
function yardSkip() { // for testing: straight to the big gate with the first three arms
  for (const k of ['breaker', 'swift', 'volt']) G.owned[k] = true; for (const k of ['wall', 'cables', 'gate']) Y.open[k] = 1; for (const k of ['loader', 'courier', 'welder', 'ambush']) Y.cleared[k] = 1; Y.bench = 'power'; restAt('power'); openBench('Skipped to the boss, for testing. Go through the big gate when you are ready.');
}
