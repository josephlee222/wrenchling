// The robot engine. It runs any robot described in data/robots.js and knows nothing about a particular one.
'use strict';
const flip = (v, o) => v && [v[0], (v[1] || 0) * o, (v[2] || 0) * o];
const D_ZAP = '#ffe14d'; // colour of electric sound words
const other = s => s === 'L' ? 'R' : 'L';
const ARENA = { x: 0, z: 0, r: 12 }; // where a robot stays, unless it is given a yard of its own
class Robot {
  constructor(type, i) {
    this.type = type; this.d = ROBOTS[type]; this.m = this.d.build(i); this.root = this.m.root; this.J = this.m.J; this.limbs = Object.keys(this.d.limbs); this.arms = this.limbs.filter(n => !this.d.limbs[n].leg && !this.d.limbs[n].head); this.limbOf = Object.fromEntries(this.limbs.map(n => [this.d.limbs[n].root, n])); this.rest = [];
    this.root.traverse(o => { if (o.isGroup && o !== this.root) this.rest.push({ o, parent: o.parent, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }); });
    const mat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide });
    this.tele = {}; // the red warning on the ground, one per attack
    for (const [n, a] of Object.entries(this.d.attacks)) {
      const g = a.shape === 'circle' ? new THREE.CircleGeometry(1, 40) : a.shape === 'fan' ? a.inner ? new THREE.RingGeometry(a.inner / a.radius, 1, 34, 1, -Math.PI / 2 - a.angle, a.angle * 2) : new THREE.CircleGeometry(1, 30, -Math.PI / 2 - a.angle + .05, a.angle * 2 - .1) : new THREE.PlaneGeometry(a.width, 1).translate(0, -.5, 0); // 'line' and 'strip'
      const o = new THREE.Group(), base = new THREE.Mesh(g, mat(0xe5323b)), fill = new THREE.Mesh(g, mat(0xff3b1f)); base.rotation.x = fill.rotation.x = -Math.PI / 2; fill.position.y = .01; o.add(base, fill); o.visible = false; scene.add(o); this.tele[n] = { o, fill };
    }
  }
  reset(round, x, z, wait, home = ARENA) {
    this.home = home; this.level = round; this.awake = true; for (const r of this.rest) { r.parent.add(r.o); r.o.position.copy(r.p); r.o.quaternion.copy(r.q); r.o.scale.copy(r.s); r.o.visible = true; }
    const n = round - 1, g = this.d.grow; this.max = {}; for (const k in this.d.hp) this.max[k] = Math.round(this.d.hp[k] * (1 + n * g.hp)); this.hp = { ...this.max };
    this.loose = {}; this.gone = {}; this.flash = {}; for (const k in this.hp) this.flash[k] = 0; this.fast = Math.max(g.fastest, 1 - n * g.haste); this.pw = 1 + n * g.power;
    this.stun = 0; this.frozen = 0; this.proof = 0; this.brief = 0; this.tugged = 0; this.phase = 1; this.lame = this.blind = false; this.heard = { t: 0 }; this.weak = null; this.air = null; forgetSetups(this); this.orb = this.d.orbit && Math.random() < .5 ? -1 : 1; this.orbT = 0; this.x = x; this.z = z; this.y = 13; this.vy = 0; this.yaw = Math.atan2(P.p.x - x, P.p.z - z); this.st = 'drop'; this.t = 0; this.wait = wait; this.cool = .8; this.poise = 0; this.walk = 0; this.alive = true; this.kx = this.kz = 0; this.atk = null; this.a = null; this.hitP = null;
    this.root.visible = true; scene.add(this.root); this.hide(); this.place();
  }
  hide() { for (const k in this.tele) this.tele[k].o.visible = false; }
  place() { this.root.position.set(this.x, this.y, this.z); this.root.rotation.y = this.yaw; }
  set(st) { this.st = st; this.t = 0; }
  dist() { return Math.hypot(P.p.x - this.x, P.p.z - this.z); }
  out() { return Math.hypot(this.x - this.home.x, this.z - this.home.z); } // how far it is from the middle of its yard
  part(n, out) { const l = this.d.limbs[n]; this.J[n === 'body' ? this.d.core : l.tip].getWorldPosition(out); if (l?.lift) out.y += l.lift; return out; }
  get crown() { return this.blind ? this.J.core : this.J.head; } // where its sound words appear
  // where to stand to hit a part, what blocks your way, and what can be hit. The same for the whole robot here, but not for a giant
  at(n) { return { x: this.x, z: this.z, r: this.d.radius }; }
  solids() { return [{ x: this.x, z: this.z, m: this.d.block }]; }
  shut(n) { return false; }
  aimPart(n) { return n !== 'body' && this.gone[n] ? 'body' : n; }
  reachTo(n) { return this.dist(); } // how far you are from a loose limb
  isLoose(n) { return this.loose[n] > 0 && !this.gone[n]; }
  sides() { return ['L', 'R'].filter(s => this.arms.some(n => !this.gone[n] && (this.d.limbs[n].side > 0) === (s === 'L'))); } // sides that still have an arm
  start(name, side) { this.atk = name; this.a = this.d.attacks[name]; this.side = side; this.hitP = null; this.set('windup'); Snd.play('warn'); }
  choose() { // pick an attack that suits the distance, then the limb to use
    const have = this.arms.filter(n => !this.gone[n]), dist = this.dist(), ok = Object.entries(this.d.attacks).filter(([, a]) => !this.gone[a.needs] && a.when.some(w => (w.limbs === undefined || w.limbs === have.length > 0) && (!w.phase || w.phase.includes(this.phase)) && dist >= (w.min || 0) && dist < (w.max || 99)));
    if (!ok.length) return; let roll = ok.length > 1 ? Math.random() * ok.reduce((n, [, a]) => n + a.weight, 0) : 0; const [name] = ok.find(([, a]) => (roll -= a.weight) < 0) || ok[ok.length - 1];
    const sides = this.sides(); this.start(name, sides.length ? sides[Math.floor(Math.random() * sides.length)] : 'L'); word('！', this.crown, '#ffc928', 1.4);
  }
  pose(name) { // a pose from the data, turned round if the right side is attacking
    let p = this.a.poses[name]; if (!p) return {}; if (Array.isArray(p)) p = p.find(([until]) => this.t < until)[1];
    const o = this.side === 'L' ? 1 : -1, S = this.side, out = {};
    for (const k in p) if (k === 'arm') out['arm' + S] = flip(p[k], o); else if (k === 'fore') out['fore' + S] = flip(p[k], o); else if (k === 'other') out['arm' + other(S)] = flip(p[k], o); else out[k] = k === 'body' ? flip(p[k], o) : p[k];
    return out;
  }
  aim(u, near) { // place and fill the warning on the ground; it stops following you at 62%
    const a = this.a, te = this.tele[this.atk], fxn = Math.sin(this.yaw), fzn = Math.cos(this.yaw), o = te.o;
    if (a.shape === 'circle') {
      if (a.aim === 'self') this.hitP = { x: this.x, z: this.z }; else if (a.aim === 'you') { if (u <= .62 || !this.hitP) { const dx = P.p.x - this.x, dz = P.p.z - this.z, k = Math.min(1, a.far / (Math.hypot(dx, dz) || 1)); this.hitP = { x: this.x + dx * k, z: this.z + dz * k }; } } else if (u <= .62 || !this.hitP) { const r = clamp(near, a.aim[0], a.aim[1]); this.hitP = { x: this.x + fxn * r, z: this.z + fzn * r }; }
      o.position.set(this.hitP.x, .05, this.hitP.z); o.scale.setScalar(a.radius);
    } else { o.position.set(this.x, .05, this.z); o.rotation.y = this.yaw; if (a.length) o.scale.set(1, 1, a.length); else o.scale.setScalar(a.radius); }
    o.visible = true; if (a.length) te.fill.scale.set(1, u, 1); else te.fill.scale.setScalar(u);
  }
  strike(near, want) {
    const a = this.a; fx.kick(a.light ? .1 : .32); Snd.play(a.zap ? 'shock' : a.light ? 'cutair' : 'boom'); if (a.zap) this.lightning();
    if (a.shape === 'strip') { const dx = P.p.x - this.x, dz = P.p.z - this.z, s = Math.sin(this.yaw), c = Math.cos(this.yaw), ahead = dx * s + dz * c; word(a.word, this.J.core, D_ZAP, 1.2); if (ahead > 0 && ahead < a.length + .2 && Math.abs(dx * c - dz * s) < a.width / 2 + .2) hurt(a.dmg * this.pw, this, a.push, a.numb); }
    else if (a.shape === 'fan') { if (near < a.reach && Math.abs(turn(this.yaw, want)) < a.angle) hurt(a.dmg * this.pw, this, a.push, a.numb); if (!a.light) Snd.play('swing'); this.slash(); word(a.word, this.J.core, '#fff', 1.2); }
    else { const d = Math.hypot(P.p.x - this.hitP.x, P.p.z - this.hitP.z); fx.puff(t1.set(this.hitP.x, 0, this.hitP.z), 12, a.radius * .5, 4); fx.ring(t1, a.radius * 1.25, 0xfff0d0); word(a.word, this.J.core, a.zap ? D_ZAP : '#ff7f1f', 1.4); if (d < a.radius + .25) hurt(a.dmg * this.pw, this, a.push, a.numb); }
    this.end(a.rest);
  }
  tips() { return this.sides().map(s => this.J['tip' + s].getWorldPosition(new V3())); }
  lightning() { // what an electric attack looks like when it goes off
    const a = this.a, s = Math.sin(this.yaw), c = Math.cos(this.yaw), tip = this.J['tip' + this.side].getWorldPosition(t2);
    if (a.shape === 'circle') return fx.shockwave(this.hitP.x, this.hitP.z, a.radius, this.tips());
    const far = a.length || a.reach; for (let i = 0; i < 3; i++) { const o = (i - 1) * (a.width || 1) * .3; fx.arc(tip, t3.set(this.x + s * far + c * o, a.length ? .1 : 1, this.z + c * far - s * o), i === 1 ? .16 : .09, .26 + i * .04, a.length ? .45 : .22); }
  }
  shock(t) { // a stun from electricity. Afterwards it can't be frozen again for a few seconds
    if (!this.alive || this.st === 'held' || this.st === 'drop' || this.stun || this.air) return;
    if (this.d.grounded) return tell('grounded-' + this.type, `Electricity can't freeze the ${this.d.name}.`, 3);
    if (this.proof > 0) return; this.cancel(); this.poise = 0; this.frozen = t; this.proof = t + 4; this.clean = G.time + t + CLEAN.frozen; this.set('frozen'); word('ビリビリ', this.crown, D_ZAP, 1.3); Snd.play('shock');
  }
  listen(dt) { // without a head it only knows roughly where you were a moment ago
    const h = this.heard; if ((h.t -= dt) <= 0) Object.assign(h, { t: .9 + Math.random() * .8, x: P.p.x + (Math.random() - .5) * 3.6, z: P.p.z + (Math.random() - .5) * 3.6 }); return Math.atan2(h.x - this.x, h.z - this.z);
  }
  tug(hold = 0) { // pulled off balance by the Magnet arm: a short stagger, but not again for a few seconds
    if (!this.alive || this.stun || this.air || this.tugged > 0 || ['held', 'drop', 'stagger', 'frozen'].includes(this.st)) return; this.cancel(); this.tugged = 3.5; this.brief = .55 + hold; this.set('stagger'); word('グイッ', this.crown, '#ff8a7a', 1.2);
  }
  slash() { const s = this.a.slash; if (s) fx.slash(t1.set(this.x, s.y, this.z), this.yaw, (s.tilt || 0) * (this.side === 'L' ? 1 : -1), s.color, s.size, .2); }
  hop() { // jump away from you, or to the side if the fence is behind it
    const h = this.d.hop, far = a => Math.hypot(this.x - this.home.x + Math.sin(a) * h.speed * h.time, this.z - this.home.z + Math.cos(a) * h.speed * h.time), back = this.yaw + Math.PI;
    this.hopA = [0, .8, -.8, 1.5, -1.5].map(o => back + o).reduce((b, a) => far(b) < this.home.r - 1 || far(a) >= far(b) ? b : a); this.set('hop'); Snd.play('dodge'); if (h.word) word(h.word, this.crown, '#fff', .9);
  }
  update(dt) {
    this.t += dt; const J = this.J, D = this.d, T = this.t;
    for (const k in this.flash) { this.flash[k] = Math.max(0, this.flash[k] - dt); const m = this.m.mats[k], lit = this.flash[k] > 0; m.emissive.setHex(lit ? 0xffffff : this.isLoose(k) && Math.sin(G.time * 22) > .2 ? 0x8a5a00 : 0); m.emissiveIntensity = lit ? .55 : 1; }
    if (!this.alive) { if (T > 2.6) this.root.visible = false; return; }
    const near = this.dist(), real = Math.atan2(P.p.x - this.x, P.p.z - this.z), want = this.blind ? this.listen(dt) : real, fighting = G.mode === 'fight' && P.hp > 0 && this.awake; let pz = {}, k = 9, speed = 0, dir = 0; // dir: which way it walks, measured from where it faces
    this.poise = Math.max(0, this.poise - dt * 14); this.cool -= dt; this.proof -= dt; this.tugged -= dt;
    this.kx = damp(this.kx, 0, 6, dt); this.kz = damp(this.kz, 0, 6, dt); this.x += this.kx * dt; this.z += this.kz * dt;
    if (this.y && this.st !== 'drop' && this.st !== 'hop' && !this.air) this.y = damp(this.y, 0, 18, dt);
    if (this.st === 'drop') {
      if (T > this.wait) { this.vy -= 34 * dt; this.y += this.vy * dt; }
      if (this.y <= 0) { this.y = 0; this.set('idle'); this.cool = 1; const l = D.landing; fx.puff(t1.set(this.x, 0, this.z), l.dust, l.dust / 10, 5); fx.kick(l.shake); Snd.play(l.sound); word(l.word, this.J.core, l.color, 1.5); if (D.intro) tell('met-' + this.type, D.intro, 5); }
      pz = { ...D.poses.drop }; k = 20;
    } else if (this.st === 'idle') {
      this.yaw += turn(this.yaw, this.awake ? want : this.watch + Math.sin(G.time * .5 + this.x) * .8) * Math.min(1, dt * (this.awake ? D.turn : 1));
      const walk = (D.speed + this.level * D.grow.speed) * (this.lame ? D.lame : 1), o = !this.lame && D.orbit;
      if (o && fighting) { // circle round you at arm's length instead of walking straight in
        const wall = this.out() > this.home.r - 1; this.orbT -= dt; if (this.orbT <= 0 || (wall && this.orbT < o.swap[0])) { if (wall || Math.random() < .5) this.orb *= -1; this.orbT = o.swap[0] + Math.random() * o.swap[1] + (wall ? .6 : 0); }
        if (near > o.far) speed = walk; else { speed = walk * o.pace; dir = this.orb * (near < o.near ? 2.2 : Math.PI / 2); }
      } else if (near > (this.lame ? D.stop * .8 : D.stop) && fighting) speed = walk;
      if (this.cool <= 0 && fighting && P.act?.kind !== 'tear' && !G.robots.some(r => r !== this && r.alive && (r.st === 'windup' || r.st === 'strike')) && (near < D.engage[0] || near > D.engage[1])) this.choose();
      pz = { ...D.poses.idle, ...(speed && !dir && D.poses.run) };
    } else if (this.st === 'windup') {
      const a = this.a, u = Math.min(1, T / (a.windup * this.fast)); if (u <= .62) this.yaw += turn(this.yaw, want) * Math.min(1, dt * (D.aimTurn || 5));
      this.aim(u, near); pz = this.pose('windup'); if (pz.body) pz.body[2] = Math.sin(G.time * 60) * .03 * u;
      if (a.zap && Math.random() < dt * (8 + u * 16)) for (const q of this.tips()) fx.crackle(q, .3 + u * .3, .035 + u * .03);
      if (a.smoke && Math.random() < dt * 20) fx.puff(t1.set(this.x - Math.sin(this.yaw), 0, this.z - Math.cos(this.yaw)), 1, .4, 1);
      if (u >= 1) { this.set('strike'); this.did = false; this.hitP ||= { x: this.x, z: this.z }; if (a.go) { Snd.play('cutair'); word(a.go, this.crown, '#fff', 1.2); } }
    } else if (this.st === 'strike') {
      const a = this.a; k = 30; pz = this.pose('strike');
      if (a.shape === 'line') {
        speed = a.speed * this.pw; if (!this.did && near < a.reach) { this.did = true; this.slash(); hurt(a.dmg * this.pw, this, a.push); }
        if (Math.random() < dt * 30) fx.puff(t1.set(this.x, 0, this.z), 1, .5, 1); if (a.trail) fx.sparks(t1.set(this.x, 1.1, this.z), 1, a.trail, 1.5);
        const wall = this.out() > this.home.r - .1; if (T > a.time || wall) { if (wall && a.wallWord) { fx.kick(.4); Snd.play('boom'); word(a.wallWord, this.J.core, '#ff7f1f', 1.3); } this.end(wall && a.wallRest || a.rest); }
      } else if (T >= a.at && !this.did) { this.did = true; this.strike(near, real); }
    } else if (this.st === 'recover') {
      pz = this.pose('rest'); if (this.a.steam && Math.random() < dt * 16) fx.steam(this.J.core.getWorldPosition(t1)); if (this.a.dizzy) { pz.body = [.3, 0, Math.sin(G.time * 5) * .12]; pz.head = [.2, Math.sin(G.time * 6) * .5, 0]; }
      if (T / this.restT >= 1) { if (this.a.hop && !this.lame) this.hop(); else { this.set('idle'); this.cool = (D.rest[0] + Math.random() * D.rest[1]) * this.fast; } }
    } else if (this.st === 'hop') {
      const h = D.hop, u = Math.min(1, T / h.time); this.x += Math.sin(this.hopA) * h.speed * dt; this.z += Math.cos(this.hopA) * h.speed * dt; this.y = Math.sin(u * Math.PI) * h.height; this.yaw += turn(this.yaw, want) * Math.min(1, dt * D.turn); pz = { ...D.poses.hop }; k = 18;
      if (u >= 1) { this.y = 0; this.set('idle'); this.cool = (D.rest[0] + Math.random() * D.rest[1]) * this.fast; fx.puff(t1.set(this.x, 0, this.z), 5, .4, 2); }
    } else if (this.st === 'stagger') { pz = { ...(this.stun ? D.poses.fall : D.poses.stagger) }; if (T > (this.stun || this.brief || D.stagger)) { this.stun = this.brief = 0; if (D.hop && !this.lame) this.hop(); else { this.set('idle'); this.cool = .5; } } }
    else if (this.st === 'frozen') { pz = { ...D.poses.stagger }; const b = pz.body || [0]; pz.body = [b[0] * .5, 0, Math.sin(G.time * 75) * .07]; pz.head = [-.2, Math.sin(G.time * 60) * .15, 0]; k = 26; if (Math.random() < dt * 22) fx.crackle(this.J.core.getWorldPosition(t1), .9, .07); if (T > this.frozen) { this.set('idle'); this.cool = .5; } }
    else if (this.st === 'thrown') { const a = this.air, u = Math.min(1, T / a.f.time); if (a.to?.alive) { const dx = a.to.x - a.x0, dz = a.to.z - a.z0, d = Math.hypot(dx, dz) || 1, k = Math.max(0, d - a.to.d.radius) / d; a.x1 = a.x0 + dx * k; a.z1 = a.z0 + dz * k; } // it lands against the other one, not inside it
      this.kx = this.kz = 0; this.x = lerp(a.x0, a.x1, u); this.z = lerp(a.z0, a.z1, u); this.y = Math.sin(u * Math.PI) * a.high; pz = { ...D.poses.stagger, body: [-.9 * Math.sin(u * Math.PI), 0, .5] }; k = 20; if (Math.random() < dt * 30) fx.sparks(this.J.core.getWorldPosition(t1), 1, [0xff8a7a, 0xffffff], 2); if (u >= 1) { crash(this); if (!this.alive) return; } }
    else if (this.st === 'held') { pz.body = [-.1, 0, Math.sin(G.time * 45) * .05]; k = 20; }
    if (speed) { // walking, or running when it charges
      const w = D.gait, fast = this.st === 'strike'; this.x += Math.sin(this.yaw + dir) * speed * dt; this.z += Math.cos(this.yaw + dir) * speed * dt; const a = this.walk; this.walk += dt * (fast ? w.run : w.walk); const s = Math.sin(this.walk), c = Math.cos(this.walk);
      pz.legL = [s * w.swing]; pz.legR = [-s * w.swing]; pz.shinL = [Math.max(0, c) * w.swing + w.bend]; pz.shinR = [Math.max(0, -c) * w.swing + w.bend]; pz.hipY = Math.abs(s) * (w.bob ?? .1) - .05; if (w.wheels) for (const n of w.wheels) J[n].rotation.x += speed * dt / w.size; pz.body ||= [.08, 0, s * .05]; if (dir) pz.body = [pz.body[0], 0, -Math.sin(dir) * .16];
      if (!fast && Math.floor(a / Math.PI) !== Math.floor(this.walk / Math.PI)) { fx.puff(t1.set(this.x, 0, this.z), w.dust, w.dust * .23, 1.2); if (near < 7 && w.shake) fx.kick(w.shake); }
    }
    if (this.lame && !this.stun) { const b = pz.body || [0]; pz.body = [b[0], b[1] || 0, (b[2] || 0) - .13]; pz.legL ||= [-.1, 0, -.1]; } // leaning over the leg it has left
    const out = this.out(), H = this.home; if (out > H.r) { this.x = H.x + (this.x - H.x) * (H.r / out); this.z = H.z + (this.z - H.z) * (H.r / out); }
    for (const r of G.robots) if (r !== this && r.alive && !this.air && !r.air) { const dx = this.x - r.x, dz = this.z - r.z, d = Math.hypot(dx, dz) || 1, m = (D.spacing + r.d.spacing) / 2; if (d < m) { this.x += dx / d * (m - d) * .5; this.z += dz / d * (m - d) * .5; } }
    for (const n of D.joints) {
      const g = pz[n] || (n === 'body' ? [Math.sin(G.time * 2) * .02] : [0]), j = J[n], limb = this.limbOf[n], q = this.gone[limb] ? 0 : k, jit = this.loose[limb] ? Math.sin(G.time * 40) * .07 : 0;
      j.rotation.x = damp(j.rotation.x, g[0], q, dt); j.rotation.y = damp(j.rotation.y, g[1] || 0, q, dt); j.rotation.z = damp(j.rotation.z, (g[2] || 0) + jit, q, dt);
    }
    J.hips.position.y = damp(J.hips.position.y, (this.stand ?? D.stand) + (pz.hipY || 0), k * 1.3, dt);
    this.m.eye.material.color.setHex(this.st === 'windup' || this.st === 'strike' ? 0xff2a1f : this.st === 'recover' || this.st === 'stagger' || this.st === 'frozen' ? 0x9fb8c8 : D.eye);
    for (const n of this.limbs) if (this.isLoose(n) && Math.random() < dt * 14) { this.J[D.limbs[n].root].getWorldPosition(t1); fx.sparks(t1, 2, [0xffc928, 0xffffff], 2.4); }
    this.place();
  }
  end(rest) { // rest, or go straight into the follow-up attack
    this.hide(); this.hitP = null; const a = this.a, o = other(this.side);
    if (a.then && G.mode === 'fight' && this.dist() < a.thenWithin) return this.start(a.then, this.sides().includes(o) ? o : this.side);
    this.restT = rest; this.set('recover');
  }
  cancel() { this.hide(); this.hitP = null; }
  hit(part, dmg, o) { // o.arm: which of your parts landed it
    if (!this.awake) { dmg *= 2 + (sense('sneak') || 0); word('！？', this.crown, '#fff', 1.6); wake(this.group); } // it didn't see you coming
    if (!this.alive) return; if (this.gone[part]) part = 'body'; const bonus = tuned(o.arm).bonus || {}; if (this.st === 'recover' && this.a.open) dmg *= this.a.open;
    if (this.weak === part) dmg *= this.found(part); if (this.blind) Object.assign(this.heard, { t: .7, x: P.p.x, z: P.p.z }); // a hit tells it where you are
    this.poise += o.poise; this.flash[part] = .07;
    if (part === 'body') { this.hp.body -= dmg * (bonus.body || 1); if (this.hp.body <= 0) return this.die(); }
    else {
      const L = this.d.limbs[part]; dmg *= (bonus.limb || 1) * (this.st === 'recover' && this.a.stuck && !L.leg && (L.side > 0) === (this.side === 'L') ? this.a.stuck : 1);
      if (this.loose[part]) { this.loose[part] -= dmg; if (this.loose[part] <= 0) this.smash(part); }
      else if ((this.hp[part] -= dmg) <= 0) { this.hp[part] = 0; this.loose[part] = this.d.looseHp; Snd.play('loose'); word('ガタガタ', this.J[L.tip], '#ffc928', 1.1); fx.sparks(this.part(part, t1), 16, [0xffc928, 0xffffff], 5); if (G.tgt?.r === this && G.tgt.part === part) G.tgt.part = 'body'; tell('loose', `The ${L.label.toLowerCase()} is loose. Get close and press [Tear|<tear>]!`, 6); }
    }
    if (this.poise > this.d.poise && this.st !== 'held' && !this.air) { this.poise = 0; this.brief = 0; this.cancel(); this.set('stagger'); word('グラッ', this.crown, '#fff', 1.1); }
  }
  found(part) { const w = sense('weak'); if (!w) return 1; this.part(part, t3); fx.star(t3, 'hit', 2.3); fx.sparks(t3, 8, [0xb6ffca, 0xffffff], 6); G.hints[w.from] = 1; return w.bonus; } // you hit its weak spot
  smash(part) { // hit a loose limb too hard and all you get is scrap
    const L = this.d.limbs[part]; this.gone[part] = true; this.loose[part] = 0; this.part(part, t1); this.J[L.root].visible = false; fx.sparks(t1, 26, [0xff7f1f, 0x3c4152, 0xffc928], 7); fx.scrap(t1, this.d.smashedScrap); fx.star(t1, 'heavy', 3); Snd.play('boom'); word('グシャッ', this.J.core, '#fff', 1.4); G.smashed = L.label.toLowerCase(); this.blind ||= !!L.head; this.fall(L); say(`Smashed! That ${L.label.toLowerCase()} is only scrap now.`, 3);
  }
  fall(L) { if (!L.leg) return; this.lame = true; this.stun = L.fall; this.cancel(); this.set('stagger'); word('ドサッ', this.J.core, '#ff7f1f', 1.4); }
  detach(part) { this.gone[part] = true; this.blind ||= !!this.d.limbs[part].head; this.loose[part] = 0; const a = this.J[this.d.limbs[part].root]; scene.attach(a); G.fly.push({ o: a, t: 0, from: a.position.clone(), s: a.scale.x, shrink: this.d.limbs[part].shrink }); }
  die() {
    this.alive = false; this.cancel(); this.set('dead'); this.part('body', t1); fx.star(t1, 'heavy', 6.5); fx.puff(t1, 18, 1, 6); fx.ring(t1, 5.5, 0xffe0a0, .5); fx.sparks(t1, 40, [0xff7f1f, 0xffc928, 0xffffff], 9); fx.scrap(t1, this.d.scrap); fx.kick(.8); Snd.play('boom'); Snd.play('snap'); pulse('lines'); pulse('flash'); word('ドカーン', this.J.core, '#ff7f1f', 1.8);
    for (const n of this.d.debris) { const j = this.J[n]; if (this.gone[this.limbOf[n]]) continue; scene.attach(j); G.fly.push({ o: j, t: 0, v: new V3((Math.random() - .5) * 9, 4 + Math.random() * 6, (Math.random() - .5) * 9), w: new V3(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3), s: j.scale.x }); }
    G.slowT = .55; G.slow = .22; if (G.tgt?.r === this) G.tgt = null;
    if (G.yard) groupOver(this); else if (!G.robots.some(r => r.alive)) { G.mode = 'won'; G.endT = 0; }
  }
}
const makeRobot = (type, i) => new (ROBOTS[type].giant ? Giant : Robot)(type, i);
