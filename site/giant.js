// The engine for giant robots: feet that stay planted while they walk, legs that break, and a crane that reaches anywhere.
// Like robot.js it only runs what the data describes. Everything a Robot can do still works here.
'use strict';
const DOWN = new V3(0, -1, 0), g1 = new V3(), g2 = new V3(), g3 = new V3(), g4 = new V3();
class Giant extends Robot {
  constructor(type, i) {
    super(type, i); this.feet = this.d.feet.map(f => ({ ...f, p: new V3(), a: new V3(), b: new V3(), t: 1, dur: .3 }));
    this.hook = [0, 0, 0]; this.magnet = new V3(); this.throwFrom = new V3(); this.wreck = this.m.wreck; scene.add(this.wreck);
  }
  reset(round, x, z, wait) {
    super.reset(round, x, z, wait); const E = this.d.enter, from = G.hints['met-' + this.type] ? E.near : E.from; // it walks in all the way only the first time
    this.phase = 1; this.opened = 0; this.bang = 0; this.stamp = null; this.pick = null; this.wreck.visible = false; this.y = 0; this.from = from; this.x = from[0]; this.z = from[1]; this.yaw = Math.atan2(E.to[0] - from[0], E.to[1] - from[1]);
    this.stand = this.d.posture.up[0]; this.tilt = [0, 0]; this.hook = [...this.d.hook.idle]; for (const f of this.feet) { f.p.copy(this.spot(f.home[0], f.home[1])); f.p.y = this.floor(f.p); f.t = 1; } this.px = this.x; this.pz = this.z; this.place(); this.rig(0);
  }
  hide() { super.hide(); if (this.wreck) this.wreck.visible = false; }
  // ---------- places ----------
  spot(x, z, out = new V3()) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return out.set(this.x + x * c + z * s, 0, this.z - x * s + z * c); } // from its own axes to the yard
  floor(p) { return Math.hypot(p.x, p.z) > 30 ? -1.4 : 0; } // out there it stands in the sea
  legOf(part) { return this.feet.find(f => f.limb === part); }
  low() { return this.phase > 2 || ['down', 'beaten', 'held'].includes(this.st); }
  shut(part) { return part === 'body' && !this.low() || !!this.d.limbs[part]?.last && !this.isLoose(part); } // can't be hit right now
  at(part) { const f = this.legOf(part); if (f) return { x: f.p.x, z: f.p.z, r: .5 }; if (part !== 'body') return { x: this.magnet.x, z: this.magnet.z, r: .8 }; this.J.core.getWorldPosition(g1); return { x: g1.x, z: g1.z, r: .75 }; }
  part(part, out) { const f = this.legOf(part); if (!f) return super.part(part, out); this.J['lo' + f.n].getWorldPosition(out); return out.lerp(f.p, .55); }
  solids() { const l = this.feet.filter(f => !this.gone[f.limb] && f.p.y < 1).map(f => ({ x: f.p.x, z: f.p.z, m: .95 })); if (this.low()) { l.push({ x: this.x, z: this.z, m: 2 }); const c = this.at('body'); l.push({ x: c.x, z: c.z, m: 1.15 }); } return l; }
  reachTo(part) { return Math.hypot(P.p.x - this.magnet.x, P.p.z - this.magnet.z); }
  sides() { return ['L', 'R']; }
  aimPart(part) { // the closest leg you can break, unless you tapped the other one a moment ago
    if (this.st === 'beaten' || this.st === 'held') return 'magnet'; if (this.low()) return 'body';
    if (part === 'body' && G.tgt?.by > G.time - .1) say(this.d.guide.high, 2.5);
    if (part !== 'body' && !this.gone[part] && !this.shut(part) && G.tgt?.by > G.time - 4) return part;
    const far = f => Math.hypot(f.p.x - P.p.x, f.p.z - P.p.z) - (f.limb === part ? .8 : 0); return this.feet.filter(f => f.limb && !this.gone[f.limb]).sort((a, b) => far(a) - far(b))[0]?.limb || 'body';
  }
  choose() { const o = this.d.opens[this.phase]; if (!o || this.opened === this.phase) return super.choose(); this.opened = this.phase; this.start(o, Math.random() < .5 ? 'L' : 'R'); word('！', this.J.head, '#ffc928', 1.4); }
  guide() { // what to do now. Once you have broken a leg you know how that goes
    const g = this.d.guide; return this.st === 'beaten' ? g.beaten : this.phase > 2 ? '' : this.st === 'down' ? g.down : G.hints['leg-' + this.type] ? '' : g.up; }
  // ---------- being hit ----------
  hit(part, dmg, o) {
    if (!this.alive || this.st === 'drop' || this.bang || this.st === 'beaten') return; if (this.gone[part] || this.shut(part)) part = this.aimPart('body'); const bonus = tuned(o.arm).bonus || {}; this.flash[part] = .07;
    if (part === 'body') { this.hp.body -= dmg * (bonus.body || 1); const low = this.phase < 3 ? this.max.body * this.d.guard : 0; if (this.hp.body <= low) { this.hp.body = low; if (low) this.getUp(); else this.beat(); } return; }
    this.hp[part] -= dmg * (bonus.limb || 1) * (this.st === 'recover' && this.a.stuck && this.stamp?.limb === part ? this.a.stuck : 1); if (this.hp[part] <= 0) this.buckle(part);
  }
  buckle(part) { // a leg breaks and the cab comes crashing down
    const f = this.legOf(part), J = this.J; this.hp[part] = 0; this.gone[part] = true; this.phase++; this.cancel(); this.stamp = null; this.side = f.hip[0] > 0 ? 'L' : 'R'; this.set('down'); this.lame = this.phase > 2; G.hints['leg-' + this.type] = 1; if (this.lame) say(this.d.guide.fallen, 4);
    this.part(part, t1); for (const n of ['lo', 'foot']) { const j = J[n + f.n]; scene.attach(j); G.fly.push({ o: j, t: 0, v: new V3((Math.random() - .5) * 7 + (f.p.x - this.x) * 1.5, 6 + Math.random() * 3, (Math.random() - .5) * 7 + (f.p.z - this.z) * 1.5), w: new V3(5, 2, 6), s: j.scale.x }); }
    fx.star(t1, 'heavy', 5); fx.sparks(t1, 36, [0xffc928, 0xffffff, 0xff7f1f], 9); fx.scrap(t1, 8); fx.kick(.7); pulse('lines'); pulse('flash'); Snd.play('snap'); Snd.play('boom'); wordAt('バキィン！！', t1, '#ffc928', 1.8); G.stop = .14; G.slow = .3; G.slowT = .5; P.combo = Math.min(100, P.combo + 25); this.landed = false;
  }
  getUp() { if (this.st !== 'down') return; this.set('rise'); word('ギギギ', this.J.head, '#fff', 1.4); Snd.play('creak'); Snd.play('horn'); say(this.d.guide.rise, 3); }
  beat() { // the cab gives out: only the magnet still holds it together
    this.hp.body = 0; this.cancel(); this.stamp = null; this.set('beaten'); const last = this.limbs.find(n => this.d.limbs[n].last); this.loose[last] = 1; G.tgt = { r: this, part: last };
    this.part('body', t1); fx.star(t1, 'heavy', 6); fx.sparks(t1, 40, [0xffc928, 0xffffff, 0xff7f1f], 9); fx.kick(.7); pulse('flash'); Snd.play('boom'); Snd.play('loose'); word('グラァッ', this.J.head, '#ffc928', 1.8); G.slow = .3; G.slowT = .6; say(this.d.guide.beaten, 4);
  }
  detach(part) { super.detach(part); this.J.cable.visible = false; this.bang = 1.5; this.pop = 0; Snd.play('horn'); }
  cancel() { super.cancel(); this.wreck.visible = false; }
  die() { this.wreck.visible = false; super.die(); for (const f of this.feet) fx.puff(f.p, 6, .8, 5); fx.kick(1); }
  // ---------- every frame ----------
  enter(dt) { // walks in from where it was standing asleep
    const E = this.d.enter, T = this.from === E.from ? E.time : E.quick, u = Math.min(1, (this.t += dt) / T), k = 1 - Math.pow(1 - u, 1.25); this.x = lerp(this.from[0], E.to[0], k); this.z = lerp(this.from[1], E.to[1], k); if (u > .7) this.yaw += turn(this.yaw, Math.atan2(P.p.x - this.x, P.p.z - this.z)) * Math.min(1, dt * 4);
    if (u >= 1) { this.set('idle'); this.cool = 1; Snd.play('horn'); fx.kick(.5); word('ブオオオオ', this.J.head, '#fff', 1.8); banner('The ' + this.d.name); tell('met-' + this.type, this.d.intro, 5); }
  }
  update(dt) {
    if (this.st === 'drop') { this.enter(dt); this.place(); this.rig(dt); return; }
    this.kx = this.kz = 0; super.update(dt); if (!this.alive) { const h = this.J.hips; h.position.y = damp(h.position.y, .5, 7, dt); h.rotation.x = damp(h.rotation.x, .12, 7, dt); return; } // what is left of it drops to the ground
    const D = this.d, T = this.t, r = Math.hypot(this.x, this.z);
    if (r > D.leash) { this.x *= D.leash / r; this.z *= D.leash / r; this.place(); }
    if (this.st === 'down') { if (this.phase < 3 ? T > D.downTime : T > 2) { if (this.phase < 3) this.getUp(); else { this.set('idle'); this.cool = .6; } } }
    else if (this.st === 'rise') { if (T > 1.2) { this.set('idle'); this.cool = .3; } }
    if (this.low() && Math.random() < dt * (this.st === 'beaten' ? 18 : 7)) fx.steam(this.J.core.getWorldPosition(t1));
    if (this.st === 'beaten' && Math.random() < dt * 9) fx.sparks(this.J.core.getWorldPosition(t1), 4, [0xffc928, 0xffffff], 4);
    if (this.bang) { this.bang -= dt; if ((this.pop -= dt) <= 0) { this.pop = .16; this.J.hips.getWorldPosition(t1); t1.x += (Math.random() - .5) * 3; t1.y += Math.random() * 2; t1.z += (Math.random() - .5) * 3; fx.star(t1, 'heavy', 2.4 + Math.random() * 2); fx.sparks(t1, 8, [0xff7f1f, 0xffc928], 6); fx.kick(.35); Snd.play('punch'); } if (this.bang <= 0) return this.die(); }
    if (G.tgt?.r === this) G.tgt.part = this.aimPart(G.tgt.part);
    if (this.st === 'windup' && this.a.pull && this.hitP) this.drag(dt);
    if (this.st !== 'windup' && this.st !== 'strike' && this.st !== 'recover') this.stamp = null;
    this.rig(dt);
  }
  drag(dt) { // the magnet only pulls on robotic parts, so a human body feels nothing
    const n = Object.keys(SLOTS).filter(s => !PARTS[wornAt(s)].starter).length, dx = this.hitP.x - P.p.x, dz = this.hitP.z - P.p.z, d = Math.hypot(dx, dz); if (this.t % .3 < dt) { fx.ring(this.hitP, this.a.radius * 1.5, 0xff8a7a, .5); Snd.play('hum'); }
    if (n) { tell('magnet-pull', 'The magnet drags you in by your robotic parts. Run!', 3); if (d > .5 && P.act?.kind !== 'dodge') { const v = this.a.pull * n * dt; P.p.x += dx / d * v; P.p.z += dz / d * v; } if (Math.random() < dt * 14) fx.sparks(t1.set(P.p.x, .9, P.p.z), 1, [0xff8a7a, 0xffffff], 2); }
  }
  strike(near, want) {
    const a = this.a, h = this.hitP; fx.kick(.45); Snd.play('boom');
    if (a.shape === 'fan') { if (near > (a.inner || 0) && near < a.reach && Math.abs(turn(this.yaw, want)) < a.angle) hurt(a.dmg * this.pw, this, a.push); Snd.play('swing'); this.slash(); word(a.word, this.J.core, '#fff', 1.4); }
    else { const d = Math.hypot(P.p.x - h.x, P.p.z - h.z); t1.set(h.x, 0, h.z); fx.puff(t1, 14, a.radius * .5, 5); fx.ring(t1, a.radius * 1.25, 0xfff0d0); this.slash(); wordAt(a.word, t2.set(h.x, 1.4, h.z), '#ff7f1f', 1.5); if (a.carry) { this.wreck.visible = false; t1.y = .6; fx.star(t1, 'heavy', 3.4); fx.sparks(t1, 22, [0x4f8f8b, 0x3c4152, 0xa9b4c0], 8); fx.scrap(t1, this.d.wreckScrap); } if (d < a.radius + .2) hurt(a.dmg * this.pw, d > .3 ? h : this, a.push); }
    this.end(a.rest);
  }
  rig(dt) { this.posture(dt); this.walkFeet(dt); this.legs(); this.crane(dt); this.carry(); }
  posture(dt) { // how high the deck is, and which way it leans
    const O = this.d.posture, [y, pitch, roll] = this.st === 'beaten' || this.st === 'held' ? O.beaten : this.phase > 2 ? O.fallen : this.st === 'down' ? O.kneel : this.phase === 2 ? O.limp : O.up, k = y < this.stand - .02 ? 7 : 2.4, s = this.gone.legL && this.phase === 2 ? -1 : 1, was = this.stand;
    this.stand = dt ? damp(this.stand, y, k, dt) : y; this.tilt[0] = damp(this.tilt[0], pitch, k, dt); this.tilt[1] = damp(this.tilt[1], roll * s, k, dt); const h = this.J.hips; if (this.st === 'drop') h.position.y = this.stand; const shake = this.st === 'beaten' || this.bang ? Math.sin(G.time * 50) * .03 : 0; h.rotation.set(this.tilt[0], 0, this.tilt[1] + shake);
    if (this.st === 'down' && !this.landed && this.stand < y + .25) { this.landed = true; const c = this.at('body'); fx.puff(t1.set(c.x, 0, c.z), 16, 1.4, 6); fx.ring(t1, 5, 0xfff0d0); fx.kick(.8); Snd.play('boom'); word('ズズゥン', this.J.core, '#ff7f1f', 1.9); }
  }
  walkFeet(dt) { // a foot steps when the deck has moved too far away from it
    const vx = dt ? (this.x - this.px) / dt : 0, vz = dt ? (this.z - this.pz) / dt : 0, sp = Math.hypot(vx, vz); this.px = this.x; this.pz = this.z; const a = this.a;
    if (a?.foot && this.hitP && this.st === 'windup' && !this.stamp) this.stamp = this.feet.filter(f => !this.gone[f.limb]).sort((p, q) => Math.hypot(p.p.x - this.hitP.x, p.p.z - this.hitP.z) - Math.hypot(q.p.x - this.hitP.x, q.p.z - this.hitP.z))[0];
    const moving = this.feet.find(f => f.t < 1), dur = clamp(.38 - sp * .025, .17, .38); let go = null, most = .7 + sp * .05; // feet move in pairs, and the pair that is furthest behind goes first
    for (const f of this.feet) { this.spot(f.home[0], f.home[1], f.to ||= new V3()); f.to.x += vx * dur * 1.45; f.to.z += vz * dur * 1.45; if (this.low()) { f.to.x += (f.to.x - this.x) * .12; f.to.z += (f.to.z - this.z) * .12; } f.off = Math.hypot(f.to.x - f.p.x, f.to.z - f.p.z); if (!moving && f !== this.stamp && !this.gone[f.limb] && f.off > most) { most = f.off; go = f.pair; } }
    for (const f of this.feet) {
      if (this.gone[f.limb]) continue; const floor = this.floor(f.p);
      if (f === this.stamp && a?.foot) { f.t = 1; if (this.hitP) { const u = this.st === 'windup' ? Math.min(1, this.t / a.windup * 2.2) : 0; f.p.x = damp(f.p.x, this.hitP.x, 9, dt); f.p.z = damp(f.p.z, this.hitP.z, 9, dt); f.p.y = this.st === 'windup' ? damp(f.p.y, 2.3 * u, 10, dt) : lerp(f.p.y, 0, Math.min(1, dt * 28)); } else f.p.y = 0; continue; }
      if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.dur); f.p.lerpVectors(f.a, f.b, ease(f.t)); f.p.y += Math.sin(f.t * Math.PI) * .85; if (f.t === 1) { const d = Math.hypot(f.p.x - P.p.x, f.p.z - P.p.z); fx.puff(f.p, 5, .6, 2); fx.kick(clamp(.34 - d * .02, .03, .2)); Snd.play('step'); } continue; }
      f.p.y = damp(f.p.y, floor, 14, dt); if (f.pair === go && f.off > .5) { f.a.copy(f.p); f.b.copy(f.to); f.b.y = this.floor(f.b); f.t = 0; f.dur = dur; }
    }
  }
  legs() { // bend each knee so the leg reaches from the deck to its foot
    const J = this.J, H = J.hips, [L1, L2] = this.d.bones, c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    for (const f of this.feet) {
      const A = g1.set(f.hip[0], -.2, f.hip[1]).applyQuaternion(H.quaternion).add(H.position), up = J['up' + f.n], out = Math.sign(f.hip[0]);
      if (this.gone[f.limb]) { up.position.copy(A); up.quaternion.setFromUnitVectors(DOWN, g2.set(out * .75, -.5, .45).normalize()); continue; } // the stump
      const dx = f.p.x - this.x, dz = f.p.z - this.z, F = g2.set(dx * c - dz * s, f.p.y + this.d.ankle, dx * s + dz * c), v = g3.copy(F).sub(A), d = clamp(v.length(), .6, (L1 + L2) * .995); v.normalize();
      const along = (L1 * L1 - L2 * L2 + d * d) / (2 * d), high = Math.sqrt(Math.max(0, L1 * L1 - along * along)), pole = g4.set(out * 1.1, 1.1, Math.sign(f.hip[1]) * .6); pole.addScaledVector(v, -pole.dot(v)).normalize();
      const K = pole.multiplyScalar(high).addScaledVector(v, along).add(A), lo = J['lo' + f.n]; up.position.copy(A); up.quaternion.setFromUnitVectors(DOWN, v.copy(K).sub(A).normalize()); lo.position.copy(K); lo.quaternion.setFromUnitVectors(DOWN, v.copy(F).sub(K).normalize()); J['foot' + f.n].position.set(F.x, f.p.y, F.z);
    }
  }
  hookSpot(q, h) { // turn a hook entry from the data into [angle, distance, height]
    const o = this.side === 'R' ? -1 : 1; if (q[0] !== 'over') return [q[0] * o, q[1], q[2]]; if (!h) return this.hook; const dx = h.x - this.x, dz = h.z - this.z; return [turn(this.yaw, Math.atan2(dx, dz)), Math.hypot(dx, dz), q[1]];
  }
  crane(dt) { // the boom tip always hangs right above the magnet
    const H = this.d.hook, a = this.a?.hook, st = this.st, T = this.t; if (st === 'windup' && this.hitP) this.mark = { x: this.hitP.x, z: this.hitP.z }; let want = H.idle, k = H.speed;
    if (st === 'beaten' || st === 'held' || this.bang) want = H.beaten; else if (st === 'down') want = H.down;
    else if (a && st === 'windup') { const u = T / (this.a.windup * this.fast); want = this.hookSpot((a.windup.find(([to]) => u < to) || a.windup[a.windup.length - 1])[1], this.hitP); k = 6; this.swingFrom = [...this.hook]; }
    else if (a && st === 'strike') { const to = this.hookSpot(a.strike, this.mark), u = ease(clamp(T / (a.swing || this.a.at || .15), 0, 1)); for (let i = 0; i < 3; i++) this.hook[i] = lerp(this.swingFrom[i], to[i], u); want = null; }
    else if (a && st === 'recover' && T < this.restT * .7) { want = this.hookSpot(a.rest || a.strike, this.mark); k = 14; }
    if (want === H.idle && Math.abs(this.hook[0]) > Math.PI) this.hook[0] = turn(0, this.hook[0]);
    if (want && dt) for (let i = 0; i < 3; i++) this.hook[i] = damp(this.hook[i], want[i] + (i === 0 && st === 'idle' ? Math.sin(G.time * 1.3) * .12 : 0), k, dt);
    const J = this.J, [ang, r, y] = this.hook, x = Math.sin(ang) * r, z = Math.cos(ang) * r, B = g1.set(0, .95, -.7).applyQuaternion(J.hips.quaternion).add(J.hips.position), dx = x - B.x, dz = z - B.z, flat = Math.hypot(dx, dz), LB = 6.2, e = Math.acos(clamp(flat / LB, .05, .97));
    J.boom.position.copy(B); J.boom.rotation.set(-e, Math.atan2(dx, dz), 0); const tip = g2.set(B.x + Math.sin(Math.atan2(dx, dz)) * Math.cos(e) * LB, B.y + Math.sin(e) * LB, B.z + Math.cos(Math.atan2(dx, dz)) * Math.cos(e) * LB);
    if (!this.gone.magnet) { J.magnet.position.set(x, y, z); J.magnet.rotation.y = ang; } J.cable.position.copy(tip); const v = g3.set(x, y + .72, z).sub(tip), l = v.length() || 1; J.cable.scale.set(1, l, 1); J.cable.quaternion.setFromUnitVectors(DOWN, v.multiplyScalar(1 / l)); const c = Math.cos(this.yaw), s = Math.sin(this.yaw); if (!this.gone.magnet) this.magnet.set(this.x + x * c + z * s, y + this.y, this.z - x * s + z * c);
  }
  carry() { // the wreck: picked up by the magnet, then thrown at the marked spot
    const a = this.a, W = this.wreck; if (!a?.carry) return;
    if (this.st === 'windup') { const u = this.t / (a.windup * this.fast); if (u > .4) { if (!W.visible) { W.visible = true; fx.puff(t1.set(this.magnet.x, 0, this.magnet.z), 8, .9, 3); Snd.play('clang'); W.rotation.set(0, Math.random() * 6, 0); } W.position.set(this.magnet.x, this.magnet.y - .95, this.magnet.z); W.rotation.z = Math.sin(G.time * 9) * .12; this.throwFrom.copy(W.position); } }
    else if (this.st === 'strike' && this.hitP && W.visible) { const u = clamp(this.t / a.at, 0, 1); W.position.lerpVectors(this.throwFrom, g1.set(this.hitP.x, .5, this.hitP.z), u); W.position.y += Math.sin(u * Math.PI) * 2.2; W.rotation.x = u * 7; W.rotation.z = u * 3; }
  }
}
