// Wrenchling prototype: rules, controls, the Loader's behaviour, camera and screens.
'use strict';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const turn = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const ICON = {
  fist: '<path d="M6 11V8a2 2 0 0 1 4 0M10 8V6a2 2 0 0 1 4 0v2M14 8V7a2 2 0 0 1 4 0v6a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-2-3.4a1.7 1.7 0 0 1 2.8-1.9L8 13V8"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 1 5-3.8l-2.4 2.5 1.7 1.7 2.5-2.4a4 4 0 0 1-5.2 5L8 17.6a2.3 2.3 0 0 1-3.300-3.300l8.200-8z"/>',
  breaker: '<path d="M7 3h10v7H7zM7 6.500h10M9 10v3M15 10v3M4.500 13h15v5l-2 3h-3v-3M9.500 21v-3M6.500 21l-2-3"/>',
  swift: '<path d="M4 20l3-3M5.500 15.500l3 3M7 17C15 14 20 9 21 3 14 4 9 9 7 17z"/>',
  dodge: '<path d="M3 7h7M2 12h9M3 17h7M13.500 5.500 20 12l-6.500 6.500"/>'
};
const icon = n => `<svg viewBox="0 0 24 24">${ICON[n]}</svg>`;
const touch = matchMedia('(pointer:coarse)').matches;

const G = { mode: 'title', auto: true, round: 1, scrap: 0, best: 0, arms: { L: 'human', R: 'human' }, owned: { swift: false, breaker: false }, cond: { swift: 100, breaker: 100 },
  robots: [], pool: [], tgt: null, time: 0, stop: 0, slow: 1, slowT: 0, cam: { yaw: 0, d: 7, h: 3 }, fly: [], hints: {}, endT: 0, armTaken: false, armSmashed: false };
const P = { p: new V3(0, 0, 5), v: new V3(), yaw: Math.PI, hp: 100, combo: 0, act: null, buf: null, bufT: 0, held: { L: false, R: false }, pressT: { L: -9, R: -9 }, chain: { L: null, R: null }, inv: 0, dodgeCd: 0, calm: 0, queue: [], run: 0, step: 0, pose: {}, spin: 0, roll: 0, blink: 2, fit: { L: 0, R: 0 }, flash: 0, perfect: false };
let R3, scene, camera, sun, fx, boy, scarves, world, W = 1, H = 1;
const JOINTS = ['torso', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR'];
const input = { x: 0, y: 0, id: null, sx: 0, sy: 0, st: 0, moved: false, keys: {} };
const t1 = new V3(), t2 = new V3(), t3 = new V3();

// ---------- saved progress (this browser only) ----------
const KEY = 'wrenchling-first-fight';
const saveState = () => ({ round: G.round, scrap: G.scrap, best: G.best, arms: { ...G.arms }, owned: { ...G.owned }, cond: { ...G.cond } });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saveState())); } catch (e) { } };
function load(s) {
  if (!s || !(s.round >= 1)) return false;
  G.round = s.round; G.scrap = s.scrap | 0; G.best = s.best | 0; Object.assign(G.owned, s.owned); Object.assign(G.cond, s.cond);
  for (const k of ['L', 'R']) if (ARMS[s.arms?.[k]]) G.arms[k] = s.arms[k]; return G.round > 1;
}

// ---------- the Loader ----------
const armKey = s => 'arm' + s;
class Loader {
  constructor(i) {
    this.i = i; this.m = makeLoader('0' + (7 + i)); this.root = this.m.root; this.J = this.m.J; this.pose = {}; this.rest = [];
    this.root.traverse(o => { if (o.isGroup && o !== this.root) this.rest.push({ o, parent: o.parent, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }); });
    const mat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide });
    this.tele = {}; const mk = (n, g) => { const o = new THREE.Group(), a = new THREE.Mesh(g, mat(0xe5323b)), b = new THREE.Mesh(g, mat(0xff3b1f)); a.rotation.x = b.rotation.x = -Math.PI / 2; b.position.y = .01; o.add(a, b); o.visible = false; o.position.y = .05; scene.add(o); this.tele[n] = { o, b }; };
    mk('circle', new THREE.CircleGeometry(1, 40)); mk('fan', new THREE.CircleGeometry(1, 30, -Math.PI / 2 - 1.25, 2.5)); mk('line', new THREE.PlaneGeometry(2.6, 1).translate(0, -.5, 0));
  }
  reset(round, x, z, wait) {
    for (const r of this.rest) { r.parent.add(r.o); r.o.position.copy(r.p); r.o.quaternion.copy(r.q); r.o.scale.copy(r.s); r.o.visible = true; }
    const k = 1 + (round - 1) * .16; this.max = { body: Math.round(320 * k), armL: Math.round(72 * k), armR: Math.round(72 * k) }; this.hp = { ...this.max };
    this.loose = {}; this.gone = {}; this.flash = { body: 0, armL: 0, armR: 0 }; this.fast = Math.max(.68, 1 - (round - 1) * .05); this.pw = 1 + (round - 1) * .07;
    this.x = x; this.z = z; this.y = 13; this.vy = 0; this.yaw = Math.atan2(P.p.x - x, P.p.z - z); this.st = 'drop'; this.t = 0; this.wait = wait; this.cool = .8; this.poise = 0; this.walk = 0; this.alive = true; this.pose = {}; this.kx = this.kz = 0;
    this.root.visible = true; scene.add(this.root); this.hide(); this.place();
  }
  hide() { for (const k in this.tele) this.tele[k].o.visible = false; }
  place() { this.root.position.set(this.x, this.y, this.z); this.root.rotation.y = this.yaw; }
  set(st) { this.st = st; this.t = 0; }
  dist() { return Math.hypot(P.p.x - this.x, P.p.z - this.z); }
  part(n, out) { return (n === 'body' ? this.J.core : this.J['tip' + n.slice(3)]).getWorldPosition(out); }
  pick() {
    const have = ['L', 'R'].filter(s => !this.gone[armKey(s)]), d = this.dist();
    if (!have.length) this.atk = d < 3.1 ? 'stomp' : 'charge';
    else if (d > 6.5) this.atk = 'charge'; else this.atk = d < 3.6 && Math.random() < .4 ? 'sweep' : 'smash';
    this.side = have.length ? have[Math.floor(Math.random() * have.length)] : 'L'; this.set('windup'); Snd.play('warn'); word('！', this.J.head, '#ffc928', 1.4);
  }
  update(dt) {
    this.t += dt; for (const k in this.flash) { this.flash[k] = Math.max(0, this.flash[k] - dt); const m = this.m.mats[k]; const lo = this.loose[k] && !this.gone[k] && Math.sin(G.time * 22) > .2; m.emissive.setHex(this.flash[k] > 0 ? 0xffffff : lo ? 0x8a5a00 : 0); m.emissiveIntensity = this.flash[k] > 0 ? .55 : 1; }
    if (!this.alive) { if (this.t > 2.6) this.root.visible = false; return; }
    const J = this.J, pz = {}, T = this.t, near = this.dist(), want = Math.atan2(P.p.x - this.x, P.p.z - this.z), S = this.side, o = S === 'L' ? 1 : -1; let k = 9, speed = 0;
    this.poise = Math.max(0, this.poise - dt * 14); this.cool -= dt; const fighting = G.mode === 'fight' && P.hp > 0;
    this.kx = damp(this.kx, 0, 6, dt); this.kz = damp(this.kz, 0, 6, dt); this.x += this.kx * dt; this.z += this.kz * dt;
    if (this.st === 'drop') {
      if (T > this.wait) { this.vy -= 34 * dt; this.y += this.vy * dt; }
      if (this.y <= 0) { this.y = 0; this.set('idle'); this.cool = 1; fx.puff(t1.set(this.x, 0, this.z), 14, 1.4, 5); fx.kick(.5); Snd.play('boom'); word('ドーン', this.J.core, '#ff7f1f', 1.5); }
      pz.armL = [-2.4, 0, .5]; pz.armR = [-2.4, 0, -.5]; k = 20;
    } else if (this.st === 'idle') {
      this.yaw += turn(this.yaw, want) * Math.min(1, dt * 3);
      if (near > 3.3 && fighting) speed = 1.9 + G.round * .08;
      if (this.cool <= 0 && fighting && P.act?.kind !== 'tear' && !G.robots.some(r => r !== this && r.alive && (r.st === 'windup' || r.st === 'strike')) && (near < 4.6 || near > 7.5)) this.pick();
      pz.armL = [-.35, 0, .12]; pz.armR = [-.35, 0, -.12]; pz.foreL = pz.foreR = [-.55];
    } else if (this.st === 'windup') {
      const d = { smash: .98, sweep: .78, stomp: .85, charge: .95 }[this.atk] * this.fast, u = Math.min(1, T / d), lock = u > .62;
      if (!lock) this.yaw += turn(this.yaw, want) * Math.min(1, dt * 5);
      const fxn = Math.sin(this.yaw), fzn = Math.cos(this.yaw), te = this.tele[{ smash: 'circle', stomp: 'circle', sweep: 'fan', charge: 'line' }[this.atk]];
      if (this.atk === 'smash') { if (!lock || !this.hitP) { const r = clamp(near, 2.2, 4); this.hitP = { x: this.x + fxn * r, z: this.z + fzn * r }; } te.o.position.set(this.hitP.x, .05, this.hitP.z); te.o.scale.setScalar(1.75); this.rad = 1.75; }
      if (this.atk === 'stomp') { this.hitP = { x: this.x, z: this.z }; te.o.position.set(this.x, .05, this.z); te.o.scale.setScalar(3.6); this.rad = 3.6; }
      if (this.atk === 'sweep') { te.o.position.set(this.x, .05, this.z); te.o.rotation.y = this.yaw; te.o.scale.setScalar(4.1); }
      if (this.atk === 'charge') { te.o.position.set(this.x, .05, this.z); te.o.rotation.y = this.yaw + Math.PI; te.o.scale.set(1, 1, 10); }
      te.o.visible = true; if (this.atk === 'charge') te.b.scale.set(1, u, 1); else te.b.scale.setScalar(u);
      const sh = Math.sin(G.time * 60) * .03 * u;
      if (this.atk === 'smash') { pz.body = [-.28, -.25 * o, sh]; pz[armKey(S)] = [-2.95, 0, .1 * o]; pz['fore' + S] = [-.5]; pz[armKey(S === 'L' ? 'R' : 'L')] = [-.5, 0, -.3 * o]; }
      if (this.atk === 'sweep') { pz.body = [.1, .75 * o, sh]; pz[armKey(S)] = [-1.25, 1.1 * o, 0]; pz['fore' + S] = [-.35]; }
      if (this.atk === 'stomp') { pz.body = [.25, 0, sh]; pz.hipY = -.3; pz.legL = pz.legR = [-.5]; pz.shinL = pz.shinR = [.9]; }
      if (this.atk === 'charge') { pz.body = [.45, 0, sh]; pz.armL = [.6, 0, .4]; pz.armR = [.6, 0, -.4]; if (Math.random() < dt * 20) fx.puff(t1.set(this.x - fxn, 0, this.z - fzn), 1, .4, 1); }
      if (u >= 1) { this.set('strike'); this.did = false; this.hitP ||= { x: this.x, z: this.z }; }
    } else if (this.st === 'strike') {
      k = 30; const at = { smash: .1, sweep: .1, stomp: .24, charge: 0 }[this.atk];
      if (this.atk === 'smash') { pz.body = [.5, .15 * o, 0]; pz[armKey(S)] = [-.95, 0, -.12 * o]; pz['fore' + S] = [0]; }
      if (this.atk === 'sweep') { pz.body = [.2, -.8 * o, 0]; pz[armKey(S)] = [-1.2, -1.0 * o, 0]; pz['fore' + S] = [-.1]; }
      if (this.atk === 'stomp') pz.hipY = T < .16 ? .9 : -.25;
      if (this.atk === 'charge') {
        pz.body = [.55, 0, 0]; pz.armL = [.7, 0, .4]; pz.armR = [.7, 0, -.4]; speed = 12.5 * this.pw;
        if (!this.did && near < 2.1) { this.did = true; hurt(22 * this.pw, this, 1.6); }
        if (Math.random() < dt * 30) fx.puff(t1.set(this.x, 0, this.z), 1, .5, 1);
        if (T > .78 || Math.hypot(this.x, this.z) > 11.9) { const wall = Math.hypot(this.x, this.z) > 11.9; this.dizzy = wall ? 1.9 : 1; if (wall) { fx.kick(.4); Snd.play('boom'); word('ドガッ', this.J.core, '#ff7f1f', 1.3); } this.end(); }
      } else if (T >= at && !this.did) {
        this.did = true; fx.kick(.32); Snd.play('boom');
        if (this.atk === 'sweep') { const a = Math.abs(turn(this.yaw, want)); if (near < 4.3 && a < 1.3) hurt(18 * this.pw, this, 1.5); Snd.play('swing'); fx.slash(t1.set(this.x, 1.3, this.z), this.yaw, 0, 0xffffff, 4, .2); word('ブンッ', this.J.core, '#fff', 1.2); }
        else { const d = Math.hypot(P.p.x - this.hitP.x, P.p.z - this.hitP.z); fx.puff(t1.set(this.hitP.x, 0, this.hitP.z), 12, this.rad * .5, 4); fx.ring(t1, this.rad * 1.25, 0xfff0d0); word(this.atk === 'stomp' ? 'ズシン' : 'ドゴォ', this.J.core, '#ff7f1f', 1.4); if (d < this.rad + .25) hurt((this.atk === 'stomp' ? 20 : 27) * this.pw, this, 1); }
        this.dizzy = { smash: 1.35, sweep: .85, stomp: 1.05 }[this.atk]; this.end();
      }
    } else if (this.st === 'recover') {
      const u = T / this.dizzy;
      if (this.atk === 'smash') { pz.body = [.5, .15 * o, 0]; pz[armKey(S)] = [-.95, 0, -.12 * o]; pz['fore' + S] = [0]; } // fist stuck in the ground
      if (this.atk === 'charge') { pz.body = [.3, 0, Math.sin(G.time * 5) * .12]; pz.head = [.2, Math.sin(G.time * 6) * .5, 0]; }
      if (u >= 1) { this.set('idle'); this.cool = (.55 + Math.random() * .7) * this.fast; }
    } else if (this.st === 'stagger') { pz.body = [-.4, 0, .1]; pz.head = [-.3, 0, 0]; pz.armL = [-.6, 0, .5]; pz.armR = [-.6, 0, -.5]; if (T > .95) { this.set('idle'); this.cool = .5; } }
    else if (this.st === 'held') { pz.body = [-.1, 0, Math.sin(G.time * 45) * .05]; k = 20; }
    // walking
    if (speed) {
      const bx = Math.sin(this.yaw) * speed * dt, bz = Math.cos(this.yaw) * speed * dt; this.x += bx; this.z += bz; const a = this.walk; this.walk += dt * (speed > 5 ? 17 : 6.2);
      pz.legL = [Math.sin(this.walk) * .6]; pz.legR = [-Math.sin(this.walk) * .6]; pz.shinL = [Math.max(0, Math.cos(this.walk)) * .6]; pz.shinR = [Math.max(0, -Math.cos(this.walk)) * .6]; pz.hipY = Math.abs(Math.sin(this.walk)) * .1 - .05; pz.body ||= [.08, 0, Math.sin(this.walk) * .05];
      if (speed < 5 && Math.floor(a / Math.PI) !== Math.floor(this.walk / Math.PI)) { fx.puff(t1.set(this.x, 0, this.z), 3, .7, 1.2); if (near < 7) fx.kick(.04); }
    }
    const rr2 = Math.hypot(this.x, this.z); if (rr2 > 12) { this.x *= 12 / rr2; this.z *= 12 / rr2; }
    for (const r of G.robots) if (r !== this && r.alive) { const dx = this.x - r.x, dz = this.z - r.z, d = Math.hypot(dx, dz) || 1; if (d < 3.6) { this.x += dx / d * (3.6 - d) * .5; this.z += dz / d * (3.6 - d) * .5; } }
    for (const n of ['body', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR']) {
      const g = pz[n] || (n === 'body' ? [Math.sin(G.time * 2) * .02] : [0]), j = J[n], q = this.gone[n] ? 0 : k, jit = this.loose[n] ? Math.sin(G.time * 40) * .07 : 0;
      j.rotation.x = damp(j.rotation.x, g[0], q, dt); j.rotation.y = damp(j.rotation.y, g[1] || 0, q, dt); j.rotation.z = damp(j.rotation.z, (g[2] || 0) + jit, q, dt);
    }
    J.hips.position.y = damp(J.hips.position.y, 1.12 + (pz.hipY || 0), k * 1.3, dt);
    this.m.eye.material.color.setHex(this.st === 'windup' || this.st === 'strike' ? 0xff2a1f : this.st === 'recover' || this.st === 'stagger' ? 0x9fb8c8 : 0xffe08a);
    for (const s of ['L', 'R']) if (this.loose[armKey(s)] && !this.gone[armKey(s)] && Math.random() < dt * 14) { this.J[armKey(s)].getWorldPosition(t1); fx.sparks(t1, 2, [0xffc928, 0xffffff], 2.4); }
    this.place();
  }
  end() { this.hide(); this.hitP = null; this.set('recover'); }
  cancel() { this.hide(); this.hitP = null; }
  hit(part, dmg, o) {
    if (!this.alive) return; if (this.gone[part]) part = 'body';
    this.poise += o.poise; this.flash[part] = .07;
    if (part === 'body') {
      this.hp.body -= dmg * (o.arm === 'breaker' ? 1.25 : 1); if (this.hp.body <= 0) return this.die();
    } else {
      dmg *= (o.arm === 'swift' ? 1.5 : 1) * (this.st === 'recover' && this.atk === 'smash' && armKey(this.side) === part ? 1.35 : 1);
      if (this.loose[part]) { this.loose[part] -= dmg; if (this.loose[part] <= 0) this.smash(part); }
      else if ((this.hp[part] -= dmg) <= 0) { this.hp[part] = 0; this.loose[part] = 26; Snd.play('loose'); word('ガタガタ', this.J['tip' + part.slice(3)], '#ffc928', 1.1); fx.sparks(this.part(part, t1), 16, [0xffc928, 0xffffff], 5); if (G.tgt?.r === this && G.tgt.part === part) G.tgt.part = 'body'; tell('loose', 'The arm is loose. Get close and press Tear!', 6); }
    }
    if (this.poise > 62 && this.st !== 'held') { this.poise = 0; this.cancel(); this.set('stagger'); word('グラッ', this.J.head, '#fff', 1.1); }
  }
  smash(part) { // hit a loose arm too hard and all you get is scrap
    this.gone[part] = true; this.loose[part] = 0; this.part(part, t1); this.J[part].visible = false; fx.sparks(t1, 26, [0xff7f1f, 0x3c4152, 0xffc928], 7); fx.scrap(t1, 6); fx.star(t1, 'heavy', 3); Snd.play('boom'); word('グシャッ', this.J.core, '#fff', 1.4); G.armSmashed = true; say('Smashed! That arm is only scrap now.', 3);
  }
  detach(part) {
    this.gone[part] = true; this.loose[part] = 0; const a = this.J[part]; scene.attach(a); G.fly.push({ o: a, t: 0, from: a.position.clone(), s: a.scale.x });
  }
  die() {
    this.alive = false; this.cancel(); this.set('dead'); this.part('body', t1); fx.star(t1, 'heavy', 6.5); fx.puff(t1, 18, 1, 6); fx.ring(t1, 5.5, 0xffe0a0, .5); fx.sparks(t1, 40, [0xff7f1f, 0xffc928, 0xffffff], 9); fx.scrap(t1, 12); fx.kick(.8); Snd.play('boom'); Snd.play('snap'); pulse('lines'); pulse('flash'); word('ドカーン', this.J.core, '#ff7f1f', 1.8);
    const lost = ['armL', 'armR'].filter(a => !this.gone[a]).length; if (lost && !G.armTaken && !G.owned.breaker) G.armLost = true;
    for (const n of ['head', 'armL', 'armR', 'legL', 'legR', 'body']) { const j = this.J[n]; if (this.gone[n]) continue; scene.attach(j); G.fly.push({ o: j, t: 0, v: new V3((Math.random() - .5) * 9, 4 + Math.random() * 6, (Math.random() - .5) * 9), w: new V3(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3), s: j.scale.x }); }
    G.slowT = .55; G.slow = .22; if (G.tgt?.r === this) G.tgt = null;
    if (!G.robots.some(r => r.alive)) { G.mode = 'won'; G.endT = 0; }
  }
}

// ---------- the boy ----------
const armOf = s => G.arms[s], isBroken = s => armOf(s) !== 'human' && G.cond[armOf(s)] <= 0;
const kindOf = s => armOf(s) === 'human' ? (s === 'R' ? 'wrench' : 'fist') : isBroken(s) ? 'broken' : armOf(s);
const robotNear = () => G.robots.filter(r => r.alive && r.st !== 'drop').sort((a, b) => a.dist() - b.dist())[0];
function aimAt() { if (!G.tgt || !G.tgt.r.alive || (G.tgt.part !== 'body' && G.tgt.r.gone[G.tgt.part])) { const r = G.tgt?.r.alive ? G.tgt.r : robotNear(); G.tgt = r ? { r, part: 'body' } : null; } return G.tgt; }
function press(s) {
  if (G.mode !== 'fight' && G.mode !== 'won') return; const now = performance.now() / 1000; P.held[s] = true; P.pressT[s] = now; const other = s === 'L' ? 'R' : 'L';
  if (P.combo >= 100 && P.held[other] && now - P.pressT[other] < .28 && P.act?.kind !== 'tear' && G.tgt) return finisher();
  P.buf = s; P.bufT = .28;
}
const release = s => { P.held[s] = false; };
function finisher() {
  P.combo = 0; P.queue = []; P.act = null; P.buf = null; P.inv = 9; pulse('lines'); Snd.play('full'); G.hints.both = 1; banner({ 'breaker,swift': 'Cyclone Crusher', 'swift': 'Thousand Cuts', 'breaker': 'Yard Breaker', '': 'Wrench Rush' }[[...new Set([G.arms.L, G.arms.R])].filter(a => a !== 'human').sort().join()] || 'Wrench Rush');
  for (const s of ['L', 'R'].sort((a, b) => (armOf(a) === 'breaker') - (armOf(b) === 'breaker'))) {
    const k = kindOf(s); if (k === 'swift') for (let i = 0; i < 6; i++) P.queue.push([k, s, i, 1.3]); if (k === 'fist') P.queue.push([k, s, 0, 2.2], [k, s, 1, 2.2]);
    if (k === 'wrench') P.queue.push([k, s, 0, 1.7], [k, s, 2, 2]); if (k === 'breaker') P.queue.push([k, s, 0, 3.4]);
  }
}
function begin(kind, side, step, mult, fin) {
  const set = MOVES[kind], m = set[step % set.length], a = { kind, side, step: step % set.length, m, t: 0, did: false, mult, fin, from: snap(), speed: fin ? 1.35 : 1 }; P.act = a; const tg = aimAt();
  if (tg) { P.yaw = Math.atan2(tg.r.x - P.p.x, tg.r.z - P.p.z); const gap = tg.r.dist() - 1.5 - m.reach * .72; const l = clamp(gap, 0, fin ? 6 : m.lunge + 1); a.vx = Math.sin(P.yaw) * l / (m.hit / a.speed); a.vz = Math.cos(P.yaw) * l / (m.hit / a.speed); }
  else { a.vx = Math.sin(P.yaw) * m.lunge / m.hit * .5; a.vz = Math.cos(P.yaw) * m.lunge / m.hit * .5; }
  Snd.play(kind === 'swift' ? 'cutair' : 'swing');
}
const snap = () => { const o = { hipY: boy.J.hips.position.y - .64 }; for (const n of JOINTS) { const r = boy.J[n].rotation; o[n] = [r.x, r.y, r.z]; } return o; };
function startAttack(s) {
  const k = kindOf(s);
  if (k === 'breaker') { P.act = { kind: 'charge', side: s, t: 0, from: snap() }; const tg = aimAt(); if (tg) P.yaw = Math.atan2(tg.r.x - P.p.x, tg.r.z - P.p.z); Snd.play('charge'); return; }
  const c = P.chain[s], step = c && c.k === k && G.time - c.t < .6 ? c.n + 1 : 0; begin(k, s, step, 1);
}
function land(a) {
  const m = a.m, s = a.side, arm = armOf(s), fxn = Math.sin(P.yaw), fzn = Math.cos(P.yaw); let tg = aimAt();
  const col = a.kind === 'swift' ? 0x8ffff0 : a.kind === 'breaker' ? 0xffb13d : 0xffffff;
  if (m.arc !== undefined) fx.slash(t1.set(P.p.x + fxn * .5, 1.0, P.p.z + fzn * .5), P.yaw, (m.arc || 0) * (s === 'L' ? -1 : 1), col, m.spin ? 2.5 : a.kind === 'swift' ? 2 : 1.7);
  const inReach = r => r.alive && r.st !== 'drop' && r.dist() - 1.5 < m.reach + .5;
  if (m.slam) { t1.set(P.p.x + fxn * 1.3, 0, P.p.z + fzn * 1.3); fx.ring(t1, 2.4 + a.mult * 1.2, 0xffd9a0, .35); fx.puff(t1, 10, .8, 4 + a.mult); }
  if (tg && !inReach(tg.r)) { const alt = G.robots.find(inReach); tg = alt ? { r: alt, part: 'body' } : null; }
  if (!tg) { if (m.slam) { Snd.play('boom'); fx.kick(.2); } if (a.kind === 'breaker') word('スカッ', boy.J.head, '#fff', 1); return; }
  const r = tg.r, part = r.gone[tg.part] ? 'body' : tg.part, dmg = m.dmg * a.mult, heavy = m.slam || m.big;
  r.part(part, t1); t1.lerp(t2.set(P.p.x, 1.1, P.p.z), .32); fx.star(t1, a.kind === 'swift' ? 'cut' : heavy ? 'heavy' : 'hit', a.kind === 'swift' ? 1.5 + (m.spin ? 1 : 0) : heavy ? 2.6 + a.mult * .5 : 1.7);
  fx.sparks(t1, heavy ? 18 : 6, a.kind === 'swift' ? [0xffffff, 0x8ffff0] : [0xffc928, 0xff7f1f, 0xffffff], heavy ? 7 : 4.5); if (m.word) wordAt(m.word, t1, a.kind === 'swift' ? '#8ffff0' : a.kind === 'breaker' ? '#ff9a3a' : '#fff', heavy ? 1.1 + a.mult * .22 : .85);
  Snd.play(a.kind === 'swift' ? 'cut' : a.kind === 'fist' ? 'punch' : m.slam ? 'boom' : 'clang'); if (m.big) Snd.play('punch');
  G.stop = m.stop * (m.slam ? .7 + a.mult * .45 : 1); fx.kick(m.shake * (m.slam ? .5 + a.mult * .45 : 1)); if (m.slam && a.mult > 1.8) pulse('lines');
  r.kx += fxn * m.poise * .05 * a.mult; r.kz += fzn * m.poise * .05 * a.mult;
  if (m.slam) for (const q of G.robots) if (q.alive && q.st !== 'drop' && q.dist() - 1.5 < 1.6 + a.mult) for (const n of ['body', 'armL', 'armR']) if (!(q === r && n === part) && !q.gone[n] && !q.loose[n]) q.hit(n, dmg * .3, { arm, poise: 0 });
  r.hit(part, dmg, { arm, poise: m.poise * a.mult }); if (!a.fin) P.combo = Math.min(100, P.combo + m.gain); G.hits = (G.hits || 0) + 1;
}
function dodge() {
  if (P.dodgeCd > 0 || P.act?.kind === 'tear' || P.act?.fin || P.queue.length || (G.mode !== 'fight' && G.mode !== 'won')) return;
  const mv = moveDir(t1); if (mv.lengthSq() < .05) mv.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)).multiplyScalar(1); mv.normalize();
  P.act = { kind: 'dodge', t: 0, vx: mv.x * 9.6, vz: mv.z * 9.6, back: mv.x * Math.sin(P.yaw) + mv.z * Math.cos(P.yaw) < -.4, from: snap() }; if (!P.act.back) P.yaw = Math.atan2(mv.x, mv.z);
  P.inv = .36; P.perfect = true; P.dodgeCd = .5; P.buf = null; Snd.play('dodge'); fx.puff(P.p, 5, .2, 2);
}
function hurt(dmg, r, push) {
  if (P.hp <= 0 || G.mode !== 'fight') return;
  if (P.inv > 0) { if (P.act?.kind === 'dodge' && P.perfect) { P.perfect = false; G.slow = .25; G.slowT = .45; P.combo = Math.min(100, P.combo + 22); word('ヒラリ', boy.J.head, '#8ffff0', 1.3); say('Perfect dodge!', 1.2); } return; }
  const hyper = P.act?.kind === 'charge' && P.act.t > CHARGE.full; if (hyper) dmg *= .5;
  P.hp -= dmg; P.calm = 0; P.flash = .12; Snd.play('hurt'); fx.kick(.5); pulse('ouch'); fx.star(t2.set(P.p.x, 1.1, P.p.z), 'hurt', 2.4); G.stop = .07; word('ぐっ', boy.J.head, '#ff8a7a', 1);
  for (const s of ['L', 'R']) { const a = armOf(s); if (a !== 'human' && G.cond[a] > 0) { G.cond[a] = Math.max(0, G.cond[a] - dmg * .6); if (G.cond[a] <= 0) { word('バキン', boy.J['fore' + s], '#ff7f1f', 1.3); say(`${ARMS[a].name} arm broke. Repair it at the workbench.`, 3); pads(); } } }
  if (P.hp <= 0) { P.hp = 0; P.act = { kind: 'ko', t: 0, from: snap() }; P.queue = []; G.slow = .3; G.slowT = .8; Snd.play('lose'); G.mode = 'ko'; G.endT = 0; return; }
  if (!hyper) { const dx = P.p.x - r.x, dz = P.p.z - r.z, d = Math.hypot(dx, dz) || 1; P.act = { kind: 'hurt', t: 0, vx: dx / d * 7 * push, vz: dz / d * 7 * push, from: snap() }; P.queue = []; P.inv = .75; }
}
function tearable() { if (G.mode !== 'fight' || P.hp <= 0) return null; let b = null; for (const r of G.robots) if (r.alive && r.st !== 'drop' && r.dist() < 3.9) for (const s of ['armL', 'armR']) if (r.loose[s] > 0 && !r.gone[s]) { r.J[s].getWorldPosition(t1); const d = t1.distanceTo(P.p); if (!b || d < b.d) b = { r, part: s, d }; } return b; }
function tear() {
  const b = tearable(); if (!b || P.act?.kind === 'tear' || P.act?.kind === 'hurt') return; const { r, part } = b, s = part === 'armL' ? 1 : -1; r.cancel(); r.set('held'); P.inv = 9; P.queue = [];
  const fx1 = Math.sin(r.yaw), fz1 = Math.cos(r.yaw), rx = Math.cos(r.yaw) * s, rz = -Math.sin(r.yaw) * s; // the robot's side that the arm hangs on
  P.act = { kind: 'tear', t: 0, r, part, sx: P.p.x, sz: P.p.z, ex: r.x + rx * 2.35 + fx1 * 1.0, ez: r.z + rz * 2.35 + fz1 * 1.0, did: false, from: snap() }; Snd.play('creak'); word('ギギギ', r.J['tip' + part.slice(3)], '#ffc928', 1.2);
}
function snapArm(a) {
  a.r.detach(a.part); a.r.flash.body = .15; const p = t1.copy(G.fly[G.fly.length - 1].from); fx.star(p, 'heavy', 5); fx.sparks(p, 34, [0xffc928, 0xffffff, 0xff7f1f], 8); fx.scrap(p, 5); fx.kick(.7); pulse('lines'); pulse('flash'); Snd.play('snap'); wordAt('バキッ！！', p, '#ffc928', 2); G.stop = .16; G.slow = .35; G.slowT = .4; P.combo = Math.min(100, P.combo + 30);
  a.r.poise = 0; if (G.owned.breaker) { G.scrap += 15; say('A spare Breaker arm. Stripped for 15 scrap.', 3); } else { G.owned.breaker = true; G.armTaken = true; say('You got the Breaker arm! Now finish the Loader.', 4); } G.hints.tear = 1; save();
}
const moveDir = out => { let x = input.x, y = input.y; const k = input.keys; if (k.a || k.arrowleft) x -= 1; if (k.d || k.arrowright) x += 1; if (k.w || k.arrowup) y -= 1; if (k.s || k.arrowdown) y += 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const c = Math.cos(G.cam.yaw), s = Math.sin(G.cam.yaw); return out.set(x * c + y * s, 0, -x * s + y * c); };
function loco() { // standing and running poses
  const sp = Math.min(1, P.run / 5.4), w = P.step, a = Math.sin(w), hv = s => armOf(s) === 'breaker' ? .55 : 1, b = Math.sin(G.time * 3) * .03, near = G.tgt && G.tgt.r.dist() < 7;
  const idle = near ? { torso: [.14 + b, -.3, 0], head: [-.05, .3, 0], armL: [-.75, .15, .15], foreL: [-1.35], armR: [-.4 + b, -.2, -.28], foreR: [-.75], legL: [-.42, .1, .08], shinL: [.45], legR: [.3, -.1, -.1], shinR: [.35], hipY: -.05 + b * .5 } : { torso: [.03 + b, 0, 0], armL: [-.08, 0, .16], foreL: [-.3], armR: [-.12, 0, -.18], foreR: [-.4], legL: [-.05, 0, .06], shinL: [.05], legR: [.05, 0, -.06], shinR: [.05], hipY: b * .3 };
  for (const s of ['L', 'R']) if (armOf(s) !== 'human') { const o = s === 'L' ? 1 : -1; idle['arm' + s] = armOf(s) === 'breaker' ? [-.3 + b, 0, .32 * o] : [.25, .2 * o, .42 * o]; idle['fore' + s] = armOf(s) === 'breaker' ? [-.45] : [-.75]; }
  const run = { torso: [.38, a * .16, 0], head: [-.25, -a * .1, 0], armL: [a * 1.0 * hv('L') + .1, 0, .18], foreL: [-1.1 * hv('L')], armR: [-a * 1.0 * hv('R') + .1, 0, -.18], foreR: [-1.0 * hv('R')], legL: [-a * 1.05 - .15], legR: [a * 1.05 - .15], shinL: [Math.max(0, Math.cos(w)) * 1.4 + .15], shinR: [Math.max(0, -Math.cos(w)) * 1.4 + .15], hipY: Math.abs(Math.cos(w)) * .07 - .03 };
  if (armOf('L') === 'swift') { run.armL = [.9, 0, .35]; run.foreL = [-.2]; } if (armOf('R') === 'swift') { run.armR = [.9, 0, -.35]; run.foreR = [-.2]; }
  const o = {}; for (const n of [...JOINTS, 'hipY']) o[n] = mix(idle[n], run[n], sp, n); return o;
}
const mix = (a, b, t, n) => n === 'hipY' ? lerp(a || 0, b || 0, t) : [0, 1, 2].map(i => lerp(a?.[i] || 0, b?.[i] || 0, t));
const ease = t => t * t * (3 - 2 * t);
function keyed(keys, t, from, base) {
  const o = {}, end = keys[keys.length - 1][0];
  for (const n of [...JOINTS, 'hipY']) { let pt = 0, pv = from[n], nt = end, nv = base[n]; for (const [kt, kp] of keys) { const v = kp ? (kp[n] ?? undefined) : base[n]; if (v === undefined) continue; if (kt <= t) { pt = kt; pv = v; } else { nt = kt; nv = v; break; } } o[n] = mix(pv, nv, nt > pt ? ease(clamp((t - pt) / (nt - pt), 0, 1)) : 1, n); }
  return o;
}
const toward = (pose, from, base, u) => { const o = {}; for (const n of [...JOINTS, 'hipY']) o[n] = mix(from[n], pose[n] ?? base[n], ease(clamp(u, 0, 1)), n); return o; };

function updateBoy(dt) {
  const J = boy.J; P.inv = Math.max(0, P.inv - dt); P.dodgeCd -= dt; P.bufT -= dt; if (P.bufT <= 0) P.buf = null; P.calm += dt; P.flash -= dt;
  const live = G.mode === 'fight' || G.mode === 'won', a0 = P.act; let vx = 0, vz = 0, pose = null, spin = 0, roll = 0;
  if (live && P.hp > 0 && P.calm > 3.5) P.hp = Math.min(100, P.hp + dt * (2.2 * ((armOf('L') === 'human') + (armOf('R') === 'human')) + .4)); // human parts heal on their own
  // what to do next
  const free = !a0 || (a0.m && a0.t * a0.speed >= a0.m.go);
  if (live && P.hp > 0 && free) {
    if (a0?.m) { P.chain[a0.side] = { k: a0.kind, n: a0.step, t: G.time }; }
    if (P.queue.length) { const [k, s, i, m] = P.queue.shift(); begin(k, s, i, m, true); if (!P.queue.length) P.lastFin = true; }
    else if (a0?.fin) { if (a0.t * a0.speed >= a0.m.d) { P.act = null; P.inv = .3; } }
    else if (P.buf) { const s = P.buf; P.buf = null; startAttack(s); }
    else for (const s of ['R', 'L']) if (P.held[s] && G.time - (P.relax || 0) > 0 && armOf(s) !== 'breaker' && (!a0 || a0.side === s)) { startAttack(s); break; }
  }
  const a = P.act, base = loco(), mv = moveDir(t3), can = live && P.hp > 0;
  if (a) {
    a.t += dt;
    if (a.m) {
      const t = a.t * a.speed; if (t < a.m.hit) { vx = a.vx; vz = a.vz; } if (!a.did && t >= a.m.hit) { a.did = true; land(a); }
      pose = keyed(a.m['keys' + a.side], t, a.from, base); if (a.m.spin) spin = ease(clamp(t / .3, 0, 1)) * Math.PI * 2 * (a.side === 'L' ? -1 : 1); if (a === P.act && t >= a.m.d) { P.chain[a.side] = { k: a.kind, n: a.step, t: G.time }; P.act = null; if (a.fin) P.inv = .3; }
      if (t > a.m.go && mv.lengthSq() > .1 && !a.fin && !P.held[a.side]) P.act = null;
    } else if (a.kind === 'charge') {
      const c = clamp((a.t - CHARGE.min) / (CHARGE.full - CHARGE.min), 0, 1); pose = toward(CHARGE[a.side], a.from, base, a.t / .16); pose.torso[2] += Math.sin(G.time * 70) * .025 * c; vx = mv.x * 1.9; vz = mv.z * 1.9; const tg = aimAt(); if (tg) P.yaw += turn(P.yaw, Math.atan2(tg.r.x - P.p.x, tg.r.z - P.p.z)) * Math.min(1, dt * 12);
      if (Math.random() < dt * 26 * c) { J['tip' + a.side].getWorldPosition(t1); fx.sparks(t1, 1, [0xffc928, 0xffffff], 2); }
      if (c >= 1 && !a.full) { a.full = true; Snd.play('full'); J['tip' + a.side].getWorldPosition(t1); fx.star(t1, 'heavy', 1.9); wordAt('キュイン', t1, '#ffc928', .9); }
      $('pad' + a.side).firstElementChild?.style.setProperty('--c', c);
      if ((!P.held[a.side] && a.t > CHARGE.min) || a.t > 2.4) { $('pad' + a.side).firstElementChild?.style.setProperty('--c', 0); begin('breaker', a.side, 0, 1 + c * 1.7); if (c > .6) G.hints.charge = 1; }
    } else if (a.kind === 'dodge') { const u = a.t / .34, f = 1 - u * .55; vx = a.vx * f; vz = a.vz * f; pose = toward(POSE.tuck, a.from, base, a.t / .07); roll = ease(clamp(u, 0, 1)) * Math.PI * 2 * (a.back ? -1 : 1); if (u >= 1) P.act = null; }
    else if (a.kind === 'hurt') { const u = a.t / .42; vx = a.vx * (1 - u); vz = a.vz * (1 - u); pose = toward(POSE.hurt, a.from, base, a.t / .07); if (u >= 1) P.act = null; }
    else if (a.kind === 'tear') {
      const u = ease(clamp(a.t / .2, 0, 1)); P.p.x = lerp(a.sx, a.ex, u); P.p.z = lerp(a.sz, a.ez, u); a.r.J[a.part].getWorldPosition(t1); if (!a.did) P.yaw += turn(P.yaw, Math.atan2(t1.x - P.p.x, t1.z - P.p.z)) * Math.min(1, dt * 14);
      if (!a.did) { pose = toward(POSE.pull, a.from, base, a.t / .16); pose.torso[0] -= clamp((a.t - .25) * 1.3, 0, .5); pose.torso[2] += Math.sin(G.time * 55) * .05; if (Math.random() < dt * 30) fx.sparks(t1, 1, [0xffc928, 0xffffff], 3.5); a.r.J[a.part].rotation.z += (a.part === 'armL' ? 1 : -1) * dt * .7; a.r.kx = a.r.kz = 0; }
      if (a.t > .8 && !a.did) { a.did = true; snapArm(a); a.from = snap(); } if (a.did) pose = toward(POSE.yank, a.from, base, (a.t - .8) / .08);
      if (a.t > 1.35) { P.act = null; P.inv = .6; a.r.set('stagger'); G.tgt = { r: a.r, part: 'body' }; }
    } else if (a.kind === 'ko') pose = toward(POSE.down, a.from, base, a.t / .5);
  } else if (can && mv.lengthSq() > .02) { const s = 5.4; vx = mv.x * s; vz = mv.z * s; P.yaw += turn(P.yaw, Math.atan2(vx, vz)) * Math.min(1, dt * 14); G.moved = (G.moved || 0) + dt; }
  else if (G.tgt && can && G.tgt.r.dist() < 7) P.yaw += turn(P.yaw, Math.atan2(G.tgt.r.x - P.p.x, G.tgt.r.z - P.p.z)) * Math.min(1, dt * 8);
  const want = a ? 0 : Math.hypot(vx, vz); P.run = damp(P.run, want, 14, dt); const s0 = P.step; P.step += dt * P.run * 2.5; if (P.run > 3 && Math.floor(s0 / Math.PI) !== Math.floor(P.step / Math.PI)) fx.puff(P.p, 1, .1, .6);
  P.p.x += vx * dt; P.p.z += vz * dt;
  for (const r of G.robots) if (r.alive && r.st !== 'drop' && a?.kind !== 'tear') { const dx = P.p.x - r.x, dz = P.p.z - r.z, d = Math.hypot(dx, dz) || 1, m = P.act?.kind === 'dodge' ? 1.35 : 1.85; if (d < m) { P.p.x = r.x + dx / d * m; P.p.z = r.z + dz / d * m; } }
  const d = Math.hypot(P.p.x, P.p.z); if (d > 12.6) { P.p.x *= 12.6 / d; P.p.z *= 12.6 / d; }
  applyPose(pose || base, pose ? 60 : 16, dt); boy.spinner.rotation.set(roll, spin, 0); boy.root.position.copy(P.p); boy.root.rotation.y = P.yaw;
}
function applyPose(pose, k, dt) {
  const J = boy.J; for (const n of JOINTS) { const r = J[n].rotation, p = pose[n] || [0]; r.x = damp(r.x, p[0] || 0, k, dt); r.y = damp(r.y, p[1] || 0, k, dt); r.z = damp(r.z, p[2] || 0, k, dt); }
  J.hips.position.y = damp(J.hips.position.y, .64 + (pose.hipY || 0), k, dt);
  for (const s of ['L', 'R']) { if (P.fit[s] <= 0) continue; P.fit[s] = Math.max(0, P.fit[s] - dt / .22); const g = boy.parts[s].socket, o = s === 'L' ? 1 : -1, u = P.fit[s]; g.position.x = o * (.27 + u * u * .9); g.scale.setScalar(1 + Math.sin(u * Math.PI) * .22); if (!u) { fx.kick(.12); Snd.play('fit'); J['arm' + s].getWorldPosition(t1); fx.star(t1, armOf(s) === 'swift' ? 'cut' : 'hit', .8); wordAt('カチッ', t1, '#fff', 1); fx.sparks(t1, 10, [0xffffff, 0xffc928], 2.5); } }
  P.blink -= dt; boy.face.material.map = P.blink < 0 || P.act?.kind === 'hurt' || P.act?.kind === 'ko' ? boy.shut : boy.open; if (P.blink < -.11) P.blink = 1.6 + Math.random() * 3;
  boy.mat.emissive.setHex(P.flash > 0 ? 0xff5a4a : 0);
}

// ---------- pieces in flight ----------
function updateFly(dt) {
  G.fly = G.fly.filter(f => {
    f.t += dt;
    if (f.v) { f.v.y -= 20 * dt; f.o.position.addScaledVector(f.v, dt); f.o.rotation.x += f.w.x * dt; f.o.rotation.y += f.w.y * dt; f.o.rotation.z += f.w.z * dt; if (f.o.position.y < .35) { f.o.position.y = .35; f.v.y *= -.35; f.v.x *= .6; f.v.z *= .6; f.w.multiplyScalar(.5); } if (f.t > 1.7) f.o.scale.setScalar(f.s * Math.max(0, 1 - (f.t - 1.7) / .5)); if (f.t > 2.2) { f.o.visible = false; return false; } return true; }
    const u = f.t / .95; t1.set(P.p.x, 1.1, P.p.z); f.o.position.lerpVectors(f.from, t1, ease(clamp(u * 1.3 - .3, 0, 1))); f.o.position.y += Math.sin(clamp(u, 0, 1) * Math.PI) * 2.6; f.o.rotation.x += dt * 9; f.o.scale.setScalar(f.s * (u < .6 ? 1 : lerp(1, .25, (u - .6) / .4)));
    if (u >= 1) { f.o.visible = false; fx.star(t1, 'hit', 1.8); Snd.play('fit'); return false; } return true;
  });
}

// ---------- camera ----------
const camP = new V3(), camL = new V3(), BENCH = new V3(8.4, 0, -8.2);
function updateCamera(dt, cut) {
  const wide = W > H; let k = 7, off = 0, fov = wide ? 46 : 58; const c = G.cam;
  if (G.mode === 'title') { const s = Math.sin(G.time * .35) * .25; if (wide) { t1.set(1.35 + s, 1.0, 8.6); t2.set(-1.0, 1.75, 0); } else { t1.set(1.0 + s, 1.1, 9.4); t2.set(-.1, 1.75, 0); } fov = wide ? 40 : 52; }
  else if (G.mode === 'bench') { const s = Math.sin(G.time * .5) * .16; t1.set(BENCH.x - 1.6 + s, 1.3, BENCH.z + (wide ? 3.5 : 5.4)); t2.set(BENCH.x, .95, BENCH.z); fov = wide ? 42 : 46; k = 5; }
  else {
    const tg = P.act?.kind === 'tear' ? { r: P.act.r } : G.tgt, r = tg?.r; let want = c.yaw, dist = wide ? 6.2 : 7.6, h = wide ? 2.7 : 3.6, mid = .42;
    if (r) { const dx = P.p.x - r.x, dz = P.p.z - r.z, d = Math.hypot(dx, dz); if (d > 1) want = Math.atan2(dx, dz) - .3; dist += clamp((d - 3) * .32, 0, 3); if (P.act?.kind === 'tear') { dist = wide ? 4.6 : 5.8; h = 1.9; want += .5; k = 9; } }
    else mid = 0; if (P.act?.fin) { dist *= .86; } if (G.mode === 'ko') { dist = 4.4; h = 1.7; }
    c.yaw += turn(c.yaw, want) * (cut ? 1 : 1 - Math.exp(-2.6 * dt)); c.d = cut ? dist : damp(c.d, dist, 4, dt); c.h = cut ? h : damp(c.h, h, 4, dt);
    t2.set(P.p.x, 1.25, P.p.z); if (r) { t2.x = lerp(P.p.x, r.x, mid); t2.z = lerp(P.p.z, r.z, mid); t2.y = 1.45 + Math.min(1.5, r.y * .15); }
    t1.set(P.p.x + Math.sin(c.yaw) * c.d, c.h, P.p.z + Math.cos(c.yaw) * c.d); const q = Math.hypot(t1.x, t1.z); if (q > 16.5) { t1.x *= 16.5 / q; t1.z *= 16.5 / q; t1.y += (q - 16.5) * .35; }
  }
  if (cut) { camP.copy(t1); camL.copy(t2); } else { camP.lerp(t1, 1 - Math.exp(-k * dt)); camL.lerp(t2, 1 - Math.exp(-(k + 2) * dt)); }
  camera.position.copy(camP); camera.lookAt(camL); if (Math.abs(camera.fov - fov) > .1) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (fx.shake > .003) { const s = fx.shake; camera.position.x += (Math.random() - .5) * s * .7; camera.position.y += (Math.random() - .5) * s * .7; camera.rotation.z += (Math.random() - .5) * s * .06; fx.shake *= Math.exp(-9 * dt); }
  const b = G.mode === 'bench', key = b + '|' + W + '|' + H; if (G.view !== key) { G.view = key; if (b) camera.setViewOffset(W, H, wide ? W * .25 : 0, wide ? 0 : H * .285, W, H); else camera.clearViewOffset(); }
}
const project = (v, out) => { out.copy(v).project(camera); out.x = (out.x * .5 + .5) * W; out.y = (-out.y * .5 + .5) * H; return out; };
const wp = new V3(); const wordAt = (text, v, color, size) => { project(v, wp); if (wp.z < 1) fx.word(text, wp.x, wp.y, color, size); };
const w0 = new V3(); const word = (text, o, color, size) => { o.getWorldPosition(w0); wordAt(text, w0, color, size); };

// ---------- on-screen readouts ----------
const pulse = id => { const e = $(id); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); };
const banner = t => { $('banner').textContent = t; pulse('banner'); };
let sayT = 0; const say = (t, s) => { $('hint').textContent = t; sayT = s; };
const tell = (key, t, s) => { if (!G.hints[key]) { G.hints[key] = 1; say(t, s); } };
function pads() {
  for (const s of ['L', 'R']) { const k = armOf(s), e = $('pad' + s); e.className = k === 'human' ? '' : isBroken(s) ? 'broke' : k; e.innerHTML = '<em></em>' + icon(k === 'human' ? (s === 'R' ? 'wrench' : 'fist') : k); }
  $('padD').innerHTML = icon('dodge');
}
const seen = {}; const setIf = (k, v, f) => { if (seen[k] !== v) { seen[k] = v; f(v); } };
function updateHud(dt) {
  setIf('hp', Math.round(P.hp), v => $('hp').firstElementChild.style.transform = `scaleX(${v / 100})`); setIf('cb', Math.round(P.combo), v => { $('combo').firstElementChild.style.transform = `scaleX(${v / 100})`; $('combo').classList.toggle('full', v >= 100); $('both').hidden = v < 100; $('padL').classList.toggle('full', v >= 100); $('padR').classList.toggle('full', v >= 100); });
  const cond = ['swift', 'breaker'].filter(a => G.arms.L === a || G.arms.R === a).map(a => `${ARMS[a].name} ${Math.ceil(G.cond[a])}%`).join('  '); setIf('meta', `Fight ${G.round}, scrap ${G.scrap}${cond ? '\n' + cond : ''}`, v => { $('meta').innerText = v; });
  const tg = G.tgt, r = tg?.r; setIf('foe', !!r && r.st !== 'drop', v => $('foe').style.visibility = v ? 'visible' : 'hidden');
  if (r) for (const [id, n] of [['fR', 'armR'], ['fB', 'body'], ['fL', 'armL']]) { const e = $(id), gone = !!r.gone[n], loose = !gone && r.loose[n] > 0; setIf(id, `${gone}|${loose}|${tg.part === n}|${Math.ceil(r.hp[n] / r.max[n] * 100)}`, () => { e.className = (gone ? 'gone ' : '') + (loose ? 'loose ' : '') + (tg.part === n ? 'aim' : ''); e.firstElementChild.style.transform = `scaleX(${Math.max(0, r.hp[n] / r.max[n])})`; e.lastElementChild.textContent = gone ? 'Gone' : loose ? 'Loose' : n === 'body' ? 'Body' : 'Arm'; }); }
  const aim = $('aim'); if (r && r.st !== 'drop' && P.act?.kind !== 'tear') { r.part(tg.part, t1); project(t1, t2); aim.style.transform = `translate(${t2.x.toFixed(1)}px,${t2.y.toFixed(1)}px)`; setIf('aimv', true, () => aim.style.visibility = 'visible'); setIf('aiml', r.loose[tg.part] > 0, v => aim.classList.toggle('loose', v)); } else setIf('aimv', false, () => aim.style.visibility = 'hidden');
  setIf('tear', !!tearable() && P.act?.kind !== 'tear', v => $('tear').hidden = !v);
  // teaching, one step at a time
  sayT -= dt; if (sayT <= 0 && G.mode === 'fight') {
    let h = ''; const H1 = G.hints, k = touch;
    if (!H1.move) { h = k ? 'Drag anywhere on the left to move.' : 'Move with W A S D.'; if ((G.moved || 0) > .5) H1.move = 1; }
    else if (!H1.aim && r) { h = k ? "Tap the Loader's arm to aim at it." : "Click the Loader's arm to aim at it, or press T."; if (tg.part !== 'body') H1.aim = 1; }
    else if (!H1.loose) h = 'Hit the arm until it comes loose. Dodge when the ground turns red.';
    else if (!H1.tear && G.robots.some(q => q.alive && (q.loose.armL > 0 || q.loose.armR > 0))) h = 'The arm is loose. Get close and press Tear!';
    else if (P.combo >= 100 && !H1.both) h = 'Finisher ready. Press both arm buttons together!';
    else if (!H1.charge && !isBroken('L') && !isBroken('R') && (G.arms.L === 'breaker' || G.arms.R === 'breaker')) h = 'Hold the orange button to charge, let go to slam.';
    else if (!H1.cut && (G.arms.L === 'swift' || G.arms.R === 'swift')) { h = 'Hold the teal button for a run of cuts.'; if (P.act?.kind === 'swift' && P.act.step > 3) H1.cut = 1; }
    else if (G.round === 1 && H1.tear) h = 'Now finish the Loader.';
    setIf('hint', h, v => $('hint').textContent = v); seen.hint = $('hint').textContent;
  } else if (sayT <= 0) { if ($('hint').textContent) $('hint').textContent = ''; seen.hint = ''; } else seen.hint = null;
}

// ---------- screens ----------
const only = id => { for (const n of ['title', 'bench', 'down', 'pause']) $(n).hidden = n !== id; };
function wearAll() { for (const s of ['L', 'R']) boy.wear(s, G.arms[s]); pads(); }
function startFight() {
  only(null); $('hud').hidden = false; G.mode = 'fight'; Object.assign(P, { hp: 100, combo: 0, act: null, buf: null, queue: [], inv: 1, yaw: Math.PI, run: 0 }); P.held.L = P.held.R = false; P.p.set(0, 0, 5.5); G.fly = []; G.tgt = null; G.armTaken = G.armSmashed = G.armLost = false; G.cam.yaw = -.3; G.slow = 1; G.slowT = 0; G.stop = 0; sayT = 0;
  const n = G.round < 3 ? 1 : G.round < 6 ? 2 : 3; for (const r of G.pool) { r.root.visible = false; r.hide(); } while (G.pool.length < n) G.pool.push(new Loader(G.pool.length));
  G.robots = G.pool.slice(0, n); G.robots.forEach((r, i) => r.reset(G.round, (i - (n - 1) / 2) * 5, -2.5 - (i % 2) * 2, .35 + i * .5)); G.tgt = { r: G.robots[0], part: 'body' };
  wearAll(); banner('Fight ' + G.round); boy.root.position.copy(P.p); boy.root.updateMatrixWorld(true); neck(t1); scarves.forEach(s => s.reset(t1)); updateCamera(0, true); updateHud(0);
}
function openBench(loot) {
  only('bench'); $('hud').hidden = true; G.mode = 'bench'; for (const r of G.pool) { r.root.visible = false; r.hide(); } G.robots = []; G.tgt = null; G.fly.forEach(f => f.o.visible = false); G.fly = []; $('hint').textContent = '';
  Object.assign(P, { act: null, queue: [], hp: 100 }); P.p.copy(BENCH); P.yaw = -.35; wearAll(); $('loot').textContent = loot; $('about').textContent = 'Tap a part to fit it. Your human arms are kept safe on the bench.'; drawBench(); updateCamera(0, true); boy.root.position.copy(P.p); boy.root.updateMatrixWorld(true); neck(t1); scarves.forEach(s => s.reset(t1)); save();
}
function drawBench() {
  for (const s of ['L', 'R']) $('opt' + s).innerHTML = ['human', 'swift', 'breaker'].map(k => { const own = k === 'human' || G.owned[k]; return `<button id="o${s}${k}" class="${k}" data-s="${s}" data-k="${k}" aria-pressed="${G.arms[s] === k}" ${own ? '' : 'disabled'}>${icon(k === 'human' ? (s === 'R' ? 'wrench' : 'fist') : k)}<span>${k === 'human' ? (s === 'R' ? 'Wrench' : 'Human') : ARMS[k].name}${own && k !== 'human' ? ' ' + Math.ceil(G.cond[k]) + '%' : ''}${own ? '' : '<br>Not yet'}</span></button>`; }).join('');
  const used = ARMS[G.arms.L].power + ARMS[G.arms.R].power; $('power').innerHTML = 'Power ' + [0, 1, 2].map(i => `<b class="${i < used ? 'on' : ''}"></b>`).join('') + ` ${used} of ${POWER} used`;
  const need = ['swift', 'breaker'].reduce((n, a) => n + (G.owned[a] ? Math.ceil((100 - G.cond[a]) / 8) : 0), 0), f = $('fix'); f.disabled = !need || !G.scrap; $('purse').textContent = G.scrap + ' scrap'; f.textContent = !need ? 'All repaired' : G.scrap ? `Repair, ${Math.min(need, G.scrap)} scrap` : 'Repair needs scrap'; f.style.opacity = f.disabled ? .6 : 1; $('next').textContent = 'Start fight ' + G.round;
}
function fit(s, k) {
  const o = s === 'L' ? 'R' : 'L'; if (G.arms[s] === k) return; if (k !== 'human' && G.arms[o] === k) { G.arms[o] = 'human'; boy.wear(o, 'human'); P.fit[o] = 1; }
  G.arms[s] = k; boy.wear(s, k); P.fit[s] = 1; Snd.play('swing'); $('about').textContent = k === 'human' && s === 'R' ? 'Human, with your wrench. Three swings, the last one is heavy.' : ARMS[k].about; pads(); drawBench(); save();
}
function win() {
  G.round++; G.best = Math.max(G.best, G.round - 1); let t = G.armTaken ? 'You tore off a Breaker arm in one piece. Try it on.' : G.owned.breaker ? 'Loader scrapped.' : G.armSmashed ? 'You smashed the arm, so you only got scrap. Next time, press Tear when it comes loose.' : 'The Loader blew up with its arms still on. Next time, tear one off first.';
  if (!G.owned.swift) { G.owned.swift = true; t += ' There was a Swift arm on the bench too.'; } Snd.play('win'); openBench(t);
}
const TIPS = ['Red ground shows where the next hit lands. Dodge out of it.', "After a big smash, the Loader's fist sticks in the ground. That is your chance.", 'Human arms help you heal if you keep out of trouble for a few seconds.', 'Dodge at the last moment to slow time down.'];
function pause(on) { if (on && G.mode === 'fight') { G.was = G.mode; G.mode = 'pause'; $('how').innerHTML = (touch ? ['Drag on the left: move', 'Arm buttons: attack, or hold', 'Blue button: dodge', 'Tap a limb, or its bar at the top: aim', 'Both arms when the yellow bar is full: finisher'] : ['W A S D: move', 'J and K: left and right arm, or hold', 'Space: dodge', 'E: tear a loose arm', 'T or click: aim at a limb', 'J and K together when the yellow bar is full: finisher']).map(x => `<li>${x}</li>`).join(''); only('pause'); } else if (!on && G.mode === 'pause') { G.mode = 'fight'; only(null); } }

// ---------- input ----------
function bind() {
  const v = $('view'), st = $('stick'), nub = st.firstElementChild, home = () => { st.style.cssText = ''; nub.style.transform = ''; };
  v.addEventListener('pointerdown', e => { const q = $('game').getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top; const tap = { x, y, t: performance.now(), id: e.pointerId }; input.taps ||= {}; input.taps[e.pointerId] = tap; if (input.id === null && x < W * .55) { input.id = e.pointerId; input.sx = x; input.sy = y; } try { v.setPointerCapture(e.pointerId); } catch (_) { } });
  v.addEventListener('pointermove', e => {
    const q = $('game').getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top, tp = input.taps?.[e.pointerId]; if (tp && Math.hypot(x - tp.x, y - tp.y) > 14) tp.drag = true;
    if (e.pointerId !== input.id) return; let dx = x - input.sx, dy = y - input.sy, l = Math.hypot(dx, dy); if (l < 8 && !input.moved) return; input.moved = true; const m = 50; if (l > m * 1.5) { input.sx += dx * (1 - m * 1.5 / l); input.sy += dy * (1 - m * 1.5 / l); }
    const f = Math.min(1, l / m); input.x = dx / l * f; input.y = dy / l * f; st.style.left = input.sx + 'px'; st.style.top = input.sy + 'px'; st.style.bottom = 'auto'; nub.style.transform = `translate(${input.x * 42}px,${input.y * 42}px)`;
  });
  const up = e => { const tp = input.taps?.[e.pointerId]; if (tp && !tp.drag && e.type === 'pointerup' && performance.now() - tp.t < 320) pickPart(tp.x, tp.y); if (input.taps) delete input.taps[e.pointerId]; if (e.pointerId === input.id) { input.id = null; input.moved = false; input.x = input.y = 0; home(); } };
  v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
  const hold = (id, on, off) => { const e = $(id); e.addEventListener('pointerdown', x => { x.preventDefault(); e.classList.add('down'); try { e.setPointerCapture(x.pointerId); } catch (_) { } on(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, () => { e.classList.remove('down'); off && off(); }); };
  hold('padL', () => press('L'), () => release('L')); hold('padR', () => press('R'), () => release('R')); hold('padD', dodge); hold('tear', tear);
  for (const [id, n] of [['fR', 'armR'], ['fB', 'body'], ['fL', 'armL']]) hold(id, () => { if (G.tgt && !G.tgt.r.gone[n]) { G.tgt.part = n; Snd.play('tap'); } });
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'j', 'k', 'e', 't'].includes(k) && (G.mode === 'fight' || G.mode === 'won')) e.preventDefault(); if (e.repeat) return; input.keys[k] = true; if (k === 'j') press('L'); if (k === 'k') press('R'); if (k === ' ' && G.mode === 'fight') dodge(); if (k === 'e') tear(); if (k === 'p' || k === 'escape') pause(G.mode !== 'pause'); if (k === 't' && G.tgt) { const o = ['body', 'armR', 'armL'].filter(n => !G.tgt.r.gone[n]); G.tgt.part = o[(o.indexOf(G.tgt.part) + 1) % o.length]; Snd.play('tap'); } });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); input.keys[k] = false; if (k === 'j') release('L'); if (k === 'k') release('R'); });
  addEventListener('blur', () => { input.keys = {}; release('L'); release('R'); pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); Snd.ctx?.suspend(); } else Snd.ctx?.resume(); });
  addEventListener('contextmenu', e => e.preventDefault());
  $('start').onclick = () => { Snd.start(); if (G.round > 1) openBench('Welcome back. Pick your arms for the next fight.'); else startFight(); };
  $('fresh').onclick = () => { Snd.start(); Object.assign(G, { round: 1, scrap: 0, arms: { L: 'human', R: 'human' }, owned: { swift: false, breaker: false }, cond: { swift: 100, breaker: 100 }, hints: {} }); save(); startFight(); };
  $('next').onclick = startFight; $('retry').onclick = startFight; $('toBench').onclick = () => openBench('Patch yourself up and change your arms if you like.'); $('pauseBtn').onclick = () => pause(true); $('resume').onclick = () => pause(false);
  $('sound').onclick = () => { Snd.mute(Snd.on); $('sound').textContent = Snd.on ? 'Sound is on' : 'Sound is off'; };
  $('full').hidden = !document.fullscreenEnabled; $('full').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await screen.orientation?.lock?.('landscape'); } } catch (_) { } };
  $('fix').onclick = () => { for (const a of ['breaker', 'swift']) if (G.owned[a]) { const n = Math.min(G.scrap, Math.ceil((100 - G.cond[a]) / 8)); G.scrap -= n; G.cond[a] = Math.min(100, G.cond[a] + n * 8); } Snd.play('fit'); word('トンテン', boy.J.torso, '#ffc928', 1.1); wearAll(); drawBench(); save(); };
  $('bench').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) fit(b.dataset.s, b.dataset.k); });
  $('game').addEventListener('scroll', () => { $('game').scrollTop = $('game').scrollLeft = 0; });
  new ResizeObserver(resize).observe($('game')); $('keys').hidden = touch; $('stick').hidden = !touch;
}
function pickPart(x, y) { // a tap picks the closest limb on screen, with generous room for thumbs
  if (G.mode !== 'fight') return; let b = null; for (const r of G.robots) if (r.alive && r.st !== 'drop') for (const n of ['body', 'armL', 'armR']) if (!r.gone[n]) { r.part(n, t1); project(t1, t2); let d = Math.hypot(t2.x - x, t2.y - y); if (n !== 'body') { r.J['fore' + n.slice(3)].getWorldPosition(t1); project(t1, t2); d = Math.min(d, Math.hypot(t2.x - x, t2.y - y)); } if (d < 95 && (!b || d < b.d)) b = { r, part: n, d }; }
  if (b) { G.tgt = { r: b.r, part: b.part }; Snd.play('tap'); }
}

// ---------- loop ----------
function resize() { const e = $('game'); W = e.clientWidth || 1; H = e.clientHeight || 1; R3.setPixelRatio(G.pr); R3.setSize(W, H, false); camera.aspect = W / H; G.view = null; camera.updateProjectionMatrix(); if (G.mode === 'title' || G.mode === 'bench') updateCamera(0, true); }
const neck = out => { boy.J.head.getWorldPosition(out); out.x -= Math.sin(P.yaw) * .17; out.z -= Math.cos(P.yaw) * .17; out.y -= .02; return out; };
function step(real) {
  let dt = Math.min(real, .05); if (G.mode === 'pause') return;
  if (G.stop > 0) { G.stop -= dt; dt = 0; } else if (G.slowT > 0) { G.slowT -= dt; dt *= G.slow; }
  G.time += dt;
  if (dt > 0) {
    if (G.mode === 'title') { applyPose(POSE.hero, 8, dt); boy.root.position.copy(P.p); boy.root.rotation.y = P.yaw; const r = G.robots[0]; if (r) { r.J.body.rotation.x = Math.sin(G.time * 1.5) * .02; r.J.head.rotation.y = Math.sin(G.time * .6) * .25; } }
    else if (G.mode === 'bench') { boy.root.position.copy(P.p); boy.root.rotation.y = P.yaw + Math.sin(G.time * .6) * .12; boy.spinner.rotation.set(0, 0, 0); applyPose(POSE.show, 8, dt); }
    else { for (const r of G.robots) r.update(dt); updateBoy(dt); updateFly(dt); }
    world.sea.offset.y += dt * .012; fx.update(dt, t1.set(P.p.x, .9, P.p.z), () => { G.scrap++; Snd.play('pick'); });
    boy.root.updateMatrixWorld(true); neck(t1); t2.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); if (G.mode === 'title' || G.mode === 'bench') t2.set(.75, 0, -.3); scarves.forEach(s => s.update(dt, t1, t2));
  }
  if (G.mode === 'won') { G.endT += real; if (G.endT > .5 && !G.cheer) { G.cheer = true; banner(G.robots.length > 1 ? 'Loaders down' : 'Loader down'); } if (G.endT > 2.7) { G.cheer = false; win(); } }
  if (G.mode === 'ko') { G.endT += real; if (G.endT > 1.5) { G.mode = 'down'; $('tip').textContent = TIPS[(G.tipN = (G.tipN || 0) + 1) % TIPS.length]; only('down'); } }
  updateCamera(Math.min(real, .05)); if (!$('hud').hidden) updateHud(Math.min(real, .05)); Snd.music(G.mode === 'fight');
}
let last = 0, slowN = 0, frames = 0;
function loop(now) {
  if (G.auto) requestAnimationFrame(loop); const ms = now - last; last = now; step(ms / 1000 || 0); R3.render(scene, camera);
  if (ms > 0 && ms < 200 && G.mode === 'fight') { frames++; slowN += ms; if (frames === 80) { const avg = slowN / frames; frames = slowN = 0; if (avg > 25) { if (G.pr > 1.01) { G.pr = Math.max(1, G.pr * .78); resize(); } else if (R3.shadowMap.enabled && avg > 30) { R3.shadowMap.enabled = false; sun.castShadow = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } } } }
}
async function boot(saved) {
  try { await Promise.race([Promise.all([document.fonts.load('40px "Dela Gothic One"', '安全第一廃材置場注意修理工07ドン'), document.fonts.load('40px "Dela Gothic One"', 'Wrenchling')]), new Promise(r => setTimeout(r, 2500))]); } catch (_) { }
  try { R3 = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('start').textContent = 'This browser cannot show 3D'; self.WRENCH = 1; return; }
  G.pr = Math.min(devicePixelRatio || 1, 2); R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xf3b088, 34, 135); camera = new THREE.PerspectiveCamera(50, 1, .1, 400);
  scene.add(new THREE.HemisphereLight(0xffe9d6, 0x8a74a8, 2.0)); sun = new THREE.DirectionalLight(0xfff0cf, 2.5); sun.position.set(-13, 15, 4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = sc.bottom = -17; sc.right = sc.top = 17; sc.near = 1; sc.far = 50; sun.shadow.bias = -.002; sun.shadow.normalBias = .03; scene.add(sun);
  world = buildWorld(scene); fx = new FX(scene, $('words')); boy = makeBoy(); scene.add(boy.root); scarves = [new Scarf(scene, 1, 1.05), new Scarf(scene, -1, .85)];
  const back = load(saved || (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } })());
  G.pool.push(new Loader(0)); const r = G.pool[0]; P.p.set(.55, 0, 4.6); r.reset(1, -1.9, -1.4, 0); r.y = 0; r.yaw = .35; r.place(); r.J.armL.rotation.set(-.5, 0, .25); r.J.armR.rotation.set(-1.1, 0, -.3); r.J.foreR.rotation.x = -.7; G.robots = [r];
  P.yaw = .15; wearAll(); for (let i = 0; i < 40; i++) applyPose(POSE.hero, 20, .05); boy.root.position.copy(P.p); boy.root.rotation.y = P.yaw; boy.root.updateMatrixWorld(true); neck(t1); scarves.forEach(s => s.reset(t1));
  bind(); resize(); updateCamera(0, true); R3.render(scene, camera);
  const b = $('start'); b.disabled = false; b.textContent = back ? 'Go to workbench' : 'Start fight'; $('fresh').hidden = !back; self.WRENCH = 1; self.claude?.hot?.snapshot?.(saveState);
  if (G.auto) requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
}
if (self.claude?.hot?.ready) self.claude.hot.ready(boot); else boot(self.claude?.hot?.data);
