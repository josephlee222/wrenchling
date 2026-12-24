// The boy: attacks, charging, finishers, dodging, tearing, getting hurt, and how he moves.
'use strict';
// ---------- the boy ----------
const armOf = s => G.arms[s], armData = s => tuned(G.arms[s]), isBroken = s => !armData(s).starter && G.cond[armOf(s)] <= 0;
const wornAt = s => s in G.arms ? G.arms[s] : G[s], works = s => PARTS[wornAt(s)].starter || G.cond[wornAt(s)] > 0, legs = () => works('legs') ? tuned(G.legs) : BROKEN_LEGS;
const noRoom = s => (PARTS[G.head].closes || []).includes(s); // a robotic head has no place for eyes or ears
const sense = n => { for (const s in SLOTS) { const v = tuned(wornAt(s))[n]; if (v && !noRoom(s) && works(s)) return typeof v === 'object' ? { ...v, from: wornAt(s) } : v; } return null; }; // what his parts let him notice. See data/heads.js
const headUse = () => works('head') && tuned(G.head).use, usedBy = s => s === 'H' ? G.head : armOf(s);
const movesOf = s => isBroken(s) ? 'broken' : sided(armData(s).moves, s); // which set in moves.js this arm uses
const robotNear = () => G.robots.filter(r => r.alive && r.st !== 'drop' && (!G.yard || r.dist() < (r.awake ? 16 : 6))).sort((a, b) => a.dist() - b.dist())[0];
const gapTo = (r, n) => { const q = r.at(n); return Math.hypot(P.p.x - q.x, P.p.z - q.z) - q.r; }; // from him to the surface of a part
const faceTo = t => { const q = t.r.at(t.part); return Math.atan2(q.x - P.p.x, q.z - P.p.z); };
function aimAt() { if (!G.tgt || !G.tgt.r.alive || (G.tgt.part !== 'body' && G.tgt.r.gone[G.tgt.part])) { const r = G.tgt?.r.alive ? G.tgt.r : robotNear(); G.tgt = r ? { r, part: 'body' } : null; } if (G.tgt) G.tgt.part = G.tgt.r.aimPart(G.tgt.part); if (G.yard && !(G.tgt && (G.tgt.r.awake || G.tgt.r.dist() < 4))) return thingNear() || G.tgt; return G.tgt; }
function press(s) {
  if (G.mode !== 'fight' && G.mode !== 'won') return; if (s === 'H') { if (headUse() && P.headCd < .15) { P.buf = 'H'; P.bufT = .3; } return; } const now = performance.now() / 1000; P.held[s] = true; P.pressT[s] = now; const o = other(s);
  if (P.combo >= 100 && P.held[o] && now - P.pressT[o] < .28 && P.act?.kind !== 'tear' && G.tgt) return finisher();
  P.buf = s; P.bufT = .28;
}
const release = s => { P.held[s] = false; };
function finisher() {
  P.combo = 0; P.queue = []; P.act = null; P.buf = null; P.inv = 9; pulse('lines'); Snd.play('full'); G.hints.both = 1;
  banner(FINISHERS[[...new Set([G.arms.L, G.arms.R])].filter(k => !ARMS[k].starter).sort().join()] || FINISHERS['']);
  for (const s of ['L', 'R'].sort((a, b) => !!armData(a).last - !!armData(b).last)) if (!isBroken(s)) for (const [step, mult] of sided(armData(s).finisher, s)) P.queue.push([movesOf(s), s, step, mult]);
  if (!P.queue.length) P.queue.push(['broken', 'L', 0, 1], ['broken', 'R', 0, 1]); // both arms are broken
}
function begin(kind, side, step, mult, fin) {
  const set = hitsOf(kind, usedBy(side)), m = set[step % set.length], a = { kind, side, step: step % set.length, m, t: 0, did: false, mult, fin, from: snap(), speed: fin ? 1.35 : 1 }; P.act = a; const tg = aimAt();
  if (tg) { P.yaw = faceTo(tg); const gap = gapTo(tg.r, tg.part) - m.reach * .72; const l = clamp(gap, 0, fin ? 6 : m.lunge + 1); a.vx = Math.sin(P.yaw) * l / (m.hit / a.speed); a.vz = Math.cos(P.yaw) * l / (m.hit / a.speed); }
  else { P.yaw = attackYaw(); a.vx = Math.sin(P.yaw) * m.lunge / m.hit * .5; a.vz = Math.cos(P.yaw) * m.lunge / m.hit * .5; }
  Snd.play(STYLE[kind].swing);
}
const snap = () => { const o = { hipY: boy.J.hips.position.y - .64 }; for (const n of JOINTS) { const r = boy.J[n].rotation; o[n] = [r.x, r.y, r.z]; } return o; };
function startAttack(s) {
  if (s === 'H') { const u = headUse(); if (!u) return; P.headCd = u.wait; P.inv = Math.max(P.inv, u.safe); G.hints[G.head] = 1; return begin(u.move, 'H', 0, 1); }
  const k = movesOf(s);
  if (armData(s).charge && !isBroken(s)) { P.act = { kind: 'charge', side: s, t: 0, from: snap(), c: armData(s).charge }; const tg = aimAt(); P.yaw = tg ? faceTo(tg) : attackYaw(); Snd.play('charge'); return; }
  const c = P.chain[s], step = c && c.k === k && G.time - c.t < .6 ? c.n + 1 : 0; begin(k, s, step, 1);
}
function land(a) {
  const m = a.m, s = a.side, arm = usedBy(s), look = STYLE[a.kind], fxn = Math.sin(P.yaw), fzn = Math.cos(P.yaw); let tg = aimAt();
  if (m.arc !== undefined) fx.slash(t1.set(P.p.x + fxn * .5, 1.0, P.p.z + fzn * .5), P.yaw, (m.arc || 0) * (s === 'L' ? -1 : 1), look.trail, look.trailSize + (m.spin ? .5 : 0));
  const inReach = (r, n = r.aimPart('body')) => r.alive && r.st !== 'drop' && gapTo(r, n) < m.reach + .5;
  const hand = (m.zap || m.pull) && boy.J['tip' + s].getWorldPosition(new V3());
  if (m.slam) { t1.set(P.p.x + fxn * 1.3, 0, P.p.z + fzn * 1.3); fx.ring(t1, 2.4 + a.mult * 1.2 + (m.wide || 0), 0xffd9a0, .35); fx.puff(t1, 10, .8, 4 + a.mult); }
  if (tg && !inReach(tg.r, tg.part)) { const alt = G.robots.find(r => inReach(r)); tg = alt ? { r: alt, part: alt.aimPart('body') } : null; }
  if (!tg) { if (m.pull) fx.hookshot(boy.J['tip' + s], t1.set(P.p.x + fxn * m.reach, .7, P.p.z + fzn * m.reach)); if (m.zap) { fx.arc(hand, t1.set(P.p.x + fxn * 2.8, .1, P.p.z + fzn * 2.8), .05); Snd.play('zap'); } if (m.slam) { Snd.play('boom'); fx.kick(.2); } if (look.miss) word(look.miss, boy.J.head, '#fff', 1); return; }
  const r = tg.r, part = r.gone[tg.part] ? 'body' : tg.part, heavy = m.slam || m.big, u = a.kind === 'broken' ? null : setupFor(r, part, arm, a.step); let dmg = m.dmg * a.mult;
  r.part(part, t1); if (m.pull) { fx.hookshot(boy.J['tip' + s], t1); if (u?.fling) fling(r, u.fling, arm); else grab(a, r, part); } if (m.zap) { fx.arc(hand, t1, m.big ? .2 : .1, m.big ? .3 : .13); if (m.big) for (let i = 0; i < 2; i++) fx.arc(hand, t1, .06, .26, .7); } t1.lerp(t2.set(P.p.x, 1.1, P.p.z), m.zap || m.pull ? .1 : .32); fx.star(t1, look.star || (heavy ? 'heavy' : 'hit'), look.starSize ? look.starSize * (m.big ? 2.2 : 1) + (m.spin ? 1 : 0) : heavy ? 2.6 + a.mult * .5 : 1.7);
  fx.sparks(t1, heavy ? 18 : 6, look.sparks, heavy ? 7 : 4.5); if (m.word) wordAt(m.word, t1, look.word, heavy ? 1.1 + a.mult * .22 : .85);
  Snd.play(look.hit); if (m.big) Snd.play(m.zap ? 'shock' : 'punch');
  G.stop = m.stop * (m.slam ? .7 + a.mult * .45 : 1); fx.kick(m.shake * (m.slam ? .5 + a.mult * .45 : 1)); if (m.slam && a.mult > 1.8) pulse('lines');
  r.kx += fxn * m.poise * .05 * a.mult; r.kz += fzn * m.poise * .05 * a.mult;
  const wide = 1.6 + a.mult + (m.wide || 0); if (m.slam) for (const q of G.robots) if (q.alive && q.st !== 'drop' && (q.d.giant || q.dist() - q.d.radius < wide)) for (const n of ['body', ...q.limbs]) if (!(q === r && n === part) && !q.gone[n] && !q.d.limbs[n]?.head && !q.loose[n] && !q.shut(n) && gapTo(q, n) < wide) q.hit(n, dmg * .3, { arm, poise: 0 });
  const first = dmg; if (u) { // it completes a set-up
    tellSetup(u, r, part); dmg *= part === 'body' ? u.body ?? u.damage ?? 1 : u.damage ?? 1; if (u.loosen && part !== 'body') { dmg = r.isLoose(part) ? 0 : 1e4; r.clean = G.time + CLEAN.shatter; } if (u.ends) STATES[u.when].clear?.(r); P.combo = Math.min(100, P.combo + (a.fin ? 0 : u.gain)); G.hints['setup-' + u.when] = 1;
  }
  r.hit(part, dmg, { arm, poise: m.poise * a.mult }); if (m.cut) cutOpen(r, part, m.cut); if (m.stun) { r.shock(m.stun); if (m.chain) jump(r, m, first * m.pass, arm); } if (!a.fin) P.combo = Math.min(100, P.combo + m.gain); G.hits = (G.hits || 0) + 1;
}
function grab(a, r, part) { // the Magnet arm: light robots come to you, and you fly to heavy ones
  const q = r.at(part), dx = q.x - P.p.x, dz = q.z - P.p.z, d = Math.hypot(dx, dz) || 1, gap = d - q.r - 1, hold = a.m.hold || 0; if (r.pull) return r.pull(a); r.pulled = G.time + PULLED + hold; if (gap < .3) return; Snd.play('hum');
  if (r.d.giant || r.d.radius > 1.2) a.zip = { vx: dx / d * gap / .17, vz: dz / d * gap / .17, until: a.t + .17 }; else { r.kx = -dx / d * gap * 6; r.kz = -dz / d * gap * 6; r.tug(hold); }
}
function jump(from, m, dmg, arm) { // the shock leaps from robot to robot, always to the closest one left
  const left = G.robots.filter(q => q !== from && q.alive && q.st !== 'drop'); let a = from.part('body', new V3());
  while (left.length) { const gap = q => Math.hypot(q.x - from.x, q.z - from.z); left.sort((x, y) => gap(x) - gap(y)); const q = left.shift(); if (gap(q) > m.chain) return; const b = q.part('body', new V3()); for (let i = 0; i < 2; i++) fx.arc(a, b, i ? .09 : .22, .4, .5 + i * .3); fx.star(b, 'volt', 2.2); q.hit('body', dmg, { arm, poise: 0 }); q.shock(m.stun); from = q; a = b; G.jumps = (G.jumps || 0) + 1; }
}
function dodge() {
  const d = legs().dodge, again = P.dodgeCd > 0; if (again && (P.extra <= 0 || (P.act?.kind === 'dodge' && P.act.t < .16))) return;
  if (P.act?.kind === 'tear' || P.act?.fin || P.queue.length || (G.mode !== 'fight' && G.mode !== 'won')) return;
  const mv = moveDir(t1); if (mv.lengthSq() < .05) mv.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)).multiplyScalar(1); mv.normalize();
  P.act = { kind: 'dodge', d, t: 0, vx: mv.x * d.speed, vz: mv.z * d.speed, back: mv.x * Math.sin(P.yaw) + mv.z * Math.cos(P.yaw) < -.4, from: snap() }; if (!P.act.back) P.yaw = Math.atan2(mv.x, mv.z);
  P.inv = d.safe; P.perfect = true; P.dodgeCd = d.wait; P.extra = again ? P.extra - 1 : d.extra || 0; if (again) G.hints[G.legs] = 1; P.buf = null; Snd.play('dodge'); fx.puff(P.p, 5, .2, 2);
}
function stomp(s) { // Breaker legs land hard
  fx.ring(P.p, s.radius * 1.2, 0xffd9a0, .35); fx.puff(P.p, 9, .7, 4); fx.kick(.22); Snd.play('punch'); word(s.word, boy.J.hips, '#ff9a3a', 1);
  for (const r of G.robots) if (r.alive && r.st !== 'drop' && gapTo(r, r.aimPart('body')) < s.radius) { const d = r.dist() || 1, n = r.aimPart('body'); r.kx += (r.x - P.p.x) / d * 3; r.kz += (r.z - P.p.z) / d * 3; r.part(n, t1); fx.star(t1, 'hit', 1.7); r.hit(n, s.dmg, { arm: G.legs, poise: s.poise }); P.combo = Math.min(100, P.combo + 6); G.hints[G.legs] = 1; }
}
function hurt(dmg, r, push, numb = 0) { // numb: extra seconds before he can act again
  if (P.hp <= 0 || G.mode !== 'fight' || P.p.y > 1.2) return;
  if (P.inv > 0) { if (P.act?.kind === 'dodge' && P.perfect) { P.perfect = false; P.sharp = G.time + CLEAN.dodge; G.slow = .25; G.slowT = .45; P.combo = Math.min(100, P.combo + 22); word('ヒラリ', boy.J.head, '#8ffff0', 1.3); say('Perfect dodge!', 1.2); } return; }
  const hyper = P.act?.kind === 'charge' && P.act.t > P.act.c.full, L = legs(); if (hyper) dmg *= .5; dmg *= L.tough || 1;
  P.hp -= dmg; P.calm = 0; P.flash = .12; Snd.play('hurt'); fx.kick(.5); pulse('ouch'); fx.star(t2.set(P.p.x, 1.1, P.p.z), 'hurt', 2.4); G.stop = .07; if (numb) word('ビリビリ', boy.J.head, '#ffe14d', 1.2); else word('ぐっ', boy.J.head, '#ff8a7a', 1);
  for (const s in SLOTS) { const a = wornAt(s), A = tuned(a); if (!A.starter && G.cond[a] > 0) { G.cond[a] = Math.max(0, G.cond[a] - dmg * A.wear); if (G.cond[a] <= 0) { word('バキン', boy.J[SLOTS[s].at], '#ff7f1f', 1.3); say(`Your ${A.name} ${SLOTS[s].noun} broke. Repair ${itOf(a)} at the workbench.`, 3); pads(); } } }
  if (P.hp <= 0) { P.hp = 0; P.act = { kind: 'ko', t: 0, from: snap() }; P.queue = []; G.slow = .3; G.slowT = .8; Snd.play('lose'); G.mode = 'ko'; G.endT = 0; return; }
  if (L.steady && !hyper) { P.inv = .55; word('ガシッ', boy.J.hips, '#ff9a3a', 1); return; }
  if (!hyper) { const dx = P.p.x - r.x, dz = P.p.z - r.z, d = Math.hypot(dx, dz) || 1; P.act = { kind: 'hurt', t: 0, numb, vx: dx / d * 7 * push, vz: dz / d * 7 * push, from: snap() }; P.queue = []; P.inv = .75 + numb; }
}
const tearReach = () => Math.max(3.9, ...['L', 'R'].map(s => !isBroken(s) && armData(s).tear || 0));
function tearable() { if (G.mode !== 'fight' || P.hp <= 0 || P.p.y > 1) return null; let b = null; for (const r of G.robots) if (r.alive && r.st !== 'drop' && !r.air) for (const s of r.limbs) if (r.isLoose(s) && r.reachTo(s) < tearReach()) { r.J[r.d.limbs[s].root].getWorldPosition(t1); const d = t1.distanceTo(P.p); if (!b || d < b.d) b = { r, part: s, d }; } return b; }
function tear() {
  const b = tearable(); if (!b || P.act?.kind === 'tear' || P.act?.kind === 'hurt') return; const { r, part } = b, l = r.d.limbs[part], s = l.side, at = l.tearAt || r.d.tearAt, clean = cleanTear(r, part); r.cancel(); r.set('held'); P.inv = 9; P.queue = [];
  const fx1 = Math.sin(r.yaw), fz1 = Math.cos(r.yaw), rx = Math.cos(r.yaw) * s, rz = -Math.sin(r.yaw) * s; // the robot's side that the arm hangs on
  P.act = { kind: 'tear', t: 0, r, part, clean, sx: P.p.x, sz: P.p.z, ex: r.x + rx * at[0] + fx1 * at[1], ez: r.z + rz * at[0] + fz1 * at[1], up: at[2] || 0, did: false, from: snap() }; Snd.play('creak'); word('ギギギ', r.J[r.d.limbs[part].tip], '#ffc928', 1.2);
}
function snapArm(a) {
  a.r.detach(a.part); a.r.flash.body = .15; const p = t1.copy(G.fly[G.fly.length - 1].from); fx.star(p, 'heavy', 5); fx.sparks(p, 34, [0xffc928, 0xffffff, 0xff7f1f], 8); fx.scrap(p, a.r.d.tornScrap); fx.kick(.7); pulse('lines'); pulse('flash'); Snd.play('snap'); wordAt('バキッ！！', p, '#ffc928', 2); G.stop = .16; G.slow = .35; G.slowT = .4; P.combo = Math.min(100, P.combo + 30);
  a.r.poise = 0; const limb = a.r.d.limbs[a.part]; if (a.clean) { wordAt('スパッ', t2.copy(p).setY(p.y + .7), '#8ffff0', 1.7); fx.sparks(p, 20, [0x8ffff0, 0xffffff], 7); Snd.play('full'); }
  say(takePart(limb.drop, a.clean, limb.last ? '' : a.r.blind ? ` Now the ${a.r.d.name} can't see you. It only hears you.` : ` Now finish the ${a.r.d.name}.`), a.clean ? 5 : 4); G.hints.tear = 1; save();
}
const moveDir = out => { let x = input.x, y = input.y; const on = a => CONTROLS[a].keys.some(k => input.keys[k]); if (on('left')) x -= 1; if (on('right')) x += 1; if (on('up')) y -= 1; if (on('down')) y += 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const c = Math.cos(G.cam.yaw), s = Math.sin(G.cam.yaw); return out.set(x * c + y * s, 0, -x * s + y * c); };
function loco() { // standing and running poses
  const sp = Math.min(1, P.run / 5.4), w = P.step, a = Math.sin(w), hv = s => armData(s).swing || 1, b = Math.sin(G.time * 3) * .03, near = G.tgt && G.tgt.r.dist() < 7 + (G.tgt.r.d.giant ? 2 : 0);
  const idle = near ? { torso: [.14 + b, -.3, 0], head: [-.05, .3, 0], armL: [-.75, .15, .15], foreL: [-1.35], armR: [-.4 + b, -.2, -.28], foreR: [-.75], legL: [-.42, .1, .08], shinL: [.45], legR: [.3, -.1, -.1], shinR: [.35], hipY: -.05 + b * .5 } : { torso: [.03 + b, 0, 0], armL: [-.08, 0, .16], foreL: [-.3], armR: [-.12, 0, -.18], foreR: [-.4], legL: [-.05, 0, .06], shinL: [.05], legR: [.05, 0, -.06], shinR: [.05], hipY: b * .3 };
  for (const s of ['L', 'R']) { const h = armData(s).idle, o = s === 'L' ? 1 : -1; if (!h) continue; idle['arm' + s] = [h.arm[0] + (h.breathes ? b : 0), h.arm[1] * o, h.arm[2] * o]; idle['fore' + s] = h.fore; }
  const run = { torso: [.38 * legs().lean, a * .16, 0], head: [-.25, -a * .1, 0], armL: [a * 1.0 * hv('L') + .1, 0, .18], foreL: [-1.1 * hv('L')], armR: [-a * 1.0 * hv('R') + .1, 0, -.18], foreR: [-1.0 * hv('R')], legL: [-a * 1.05 - .15], legR: [a * 1.05 - .15], shinL: [Math.max(0, Math.cos(w)) * 1.4 + .15], shinR: [Math.max(0, -Math.cos(w)) * 1.4 + .15], hipY: Math.abs(Math.cos(w)) * .07 - .03 };
  for (const s of ['L', 'R']) { const h = armData(s).run; if (h) { run['arm' + s] = flip(h.arm, s === 'L' ? 1 : -1); run['fore' + s] = h.fore; } }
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
  const J = boy.J; P.inv = Math.max(0, P.inv - dt); P.dodgeCd -= dt; P.headCd -= dt; P.bufT -= dt; if (P.bufT <= 0 && !(P.held[P.buf] && P.buf !== 'H' && armData(P.buf).charge)) P.buf = null; /* a charge you are already holding starts as soon as it can */ P.calm += dt; P.flash -= dt;
  const live = G.mode === 'fight' || G.mode === 'won', a0 = P.act; let vx = 0, vz = 0, pose = null, spin = 0, roll = 0;
  if (live && P.hp > 0 && P.calm > 3.5) P.hp = Math.min(100, P.hp + dt * (partsOn().reduce((n, k) => n + (tuned(k).heals || 0), 0)) * (G.yard && !Y.hot ? 3 : 1)); // human parts heal on their own
  // what to do next
  const free = !a0 || (a0.m && a0.t * a0.speed >= a0.m.go);
  if (live && P.hp > 0 && free) {
    if (a0?.m) { P.chain[a0.side] = { k: a0.kind, n: a0.step, t: G.time }; }
    if (P.queue.length) { const [k, s, i, m] = P.queue.shift(); begin(k, s, i, m, true); if (!P.queue.length) P.lastFin = true; }
    else if (a0?.fin) { if (a0.t * a0.speed >= a0.m.d) { P.act = null; P.inv = .3; } }
    else if (P.buf) { const s = P.buf; P.buf = null; startAttack(s); }
    else for (const s of ['R', 'L']) if (P.held[s] && G.time > 0 && (!armData(s).charge || isBroken(s)) && (!a0 || a0.side === s)) { startAttack(s); break; }
  }
  const a = P.act, base = loco(), mv = moveDir(t3), can = live && P.hp > 0;
  if (a) {
    a.t += dt;
    if (a.m) {
      const t = a.t * a.speed; if (t < a.m.hit) { vx = a.vx; vz = a.vz; } else if (a.m.walk && !a.fin) { vx = mv.x * a.m.walk; vz = mv.z * a.m.walk; } if (a.zip && a.t < a.zip.until) { vx = a.zip.vx; vz = a.zip.vz; } if (!a.did && t >= a.m.hit) { a.did = true; land(a); }
      pose = keyed(a.m['keys' + a.side], t, a.from, base); if (a.m.spin) spin = ease(clamp(t / .3, 0, 1)) * Math.PI * 2 * (a.side === 'L' ? -1 : 1); if (a === P.act && t >= a.m.d) { P.chain[a.side] = { k: a.kind, n: a.step, t: G.time }; P.act = null; if (a.fin) P.inv = .3; }
      if (t > a.m.go && mv.lengthSq() > .1 && !a.fin && !P.held[a.side]) P.act = null;
    } else if (a.kind === 'charge') {
      const c = clamp((a.t - a.c.min) / (a.c.full - a.c.min), 0, 1); pose = toward(CHARGE[a.side], a.from, base, a.t / .16); pose.torso[2] += Math.sin(G.time * 70) * .025 * c; vx = mv.x * a.c.walk; vz = mv.z * a.c.walk; const tg = aimAt(); if (tg) P.yaw += turn(P.yaw, faceTo(tg)) * Math.min(1, dt * 12);
      if (Math.random() < dt * 26 * c) { J['tip' + a.side].getWorldPosition(t1); fx.sparks(t1, 1, [0xffc928, 0xffffff], 2); }
      if (c >= 1 && !a.full) { a.full = true; Snd.play('full'); J['tip' + a.side].getWorldPosition(t1); fx.star(t1, 'heavy', 1.3); wordAt('キュイン', t1, '#ffc928', .9); }
      $('pad' + a.side).firstElementChild?.style.setProperty('--c', c);
      if ((!P.held[a.side] && a.t > a.c.min) || a.t > a.c.max) { $('pad' + a.side).firstElementChild?.style.setProperty('--c', 0); begin(movesOf(a.side), a.side, 0, 1 + c * a.c.power); if (c > (armData(a.side).lesson?.charge ?? 9)) G.hints[armOf(a.side)] = 1; }
    } else if (a.kind === 'dodge') { const u = a.t / a.d.time, f = 1 - u * .55; vx = a.vx * f; vz = a.vz * f; pose = toward(POSE.tuck, a.from, base, a.t / .07); roll = ease(clamp(u, 0, 1)) * Math.PI * 2 * (a.back ? -1 : 1); if (u >= 1) { P.act = null; if (a.d.stomp) stomp(a.d.stomp); } }
    else if (a.kind === 'hurt') { const u = Math.min(1, a.t / .42); vx = a.vx * (1 - u); vz = a.vz * (1 - u); pose = toward(POSE.hurt, a.from, base, a.t / .07); if (a.numb) { pose.torso[2] += Math.sin(G.time * 80) * .09; if (Math.random() < dt * 26) fx.crackle(t1.set(P.p.x, .9, P.p.z), .5); } if (a.t >= .42 + a.numb) P.act = null; }
    else if (a.kind === 'tear') {
      const u = ease(clamp(a.t / .2, 0, 1)); P.p.x = lerp(a.sx, a.ex, u); P.p.z = lerp(a.sz, a.ez, u); a.r.J[a.r.d.limbs[a.part].root].getWorldPosition(t1); if (!a.did) P.yaw += turn(P.yaw, Math.atan2(t1.x - P.p.x, t1.z - P.p.z)) * Math.min(1, dt * 14);
      if (a.up) P.p.y = a.t < .85 ? a.up * u + Math.sin(u * Math.PI) * .35 : a.up * (1 - ease(clamp((a.t - .85) / .32, 0, 1))); // up on its chest to reach the head, and down again
      if (!a.did) { pose = toward(a.up ? POSE.pullHigh : a.r.d.limbs[a.part].leg ? POSE.pullLow : POSE.pull, a.from, base, a.t / .16); pose.torso[0] -= clamp((a.t - .25) * 1.3, 0, .5); pose.torso[2] += Math.sin(G.time * 55) * .05; if (Math.random() < dt * 30) fx.sparks(t1, 1, [0xffc928, 0xffffff], 3.5); a.r.J[a.r.d.limbs[a.part].root].rotation.z += a.r.d.limbs[a.part].side * dt * .7; a.r.kx = a.r.kz = 0; }
      if (a.t > .8 && !a.did) { a.did = true; snapArm(a); a.from = snap(); } if (a.did) pose = toward(POSE.yank, a.from, base, (a.t - .8) / .08);
      if (a.t > 1.35) { P.act = null; P.inv = .6; if (a.up) P.p.y = 0; if (a.r.d.limbs[a.part].last) P.inv = 3; else if (a.r.d.limbs[a.part].leg) a.r.fall(a.r.d.limbs[a.part]); else a.r.set('stagger'); if (a.r.alive) G.tgt = { r: a.r, part: 'body' }; }
    } else if (a.kind === 'climb') { // pulled up by the Magnet arm
      const u = clamp((a.t - .1) / .5, 0, 1), k = ease(u); P.p.set(lerp(a.x0, a.x1, clamp(k * 1.5 - .5, 0, 1) * .75 + k * .25), lerp(a.y0, a.y1 + Math.sin(u * Math.PI) * .7, k), lerp(a.z0, a.z1, clamp(k * 1.5 - .5, 0, 1) * .75 + k * .25)); P.yaw += turn(P.yaw, Math.atan2(a.x1 - a.x0, a.z1 - a.z0)) * Math.min(1, dt * 14); pose = toward(u < .75 ? POSE.climb : POSE.tuck, a.from, base, a.t / .1); if (a.side === 'L') pose = { ...pose, armL: flip(pose.armR, -1), foreL: pose.foreR, armR: flip(pose.armL, -1), foreR: pose.foreL };
      if (u >= 1) { P.act = null; Y.on = a.ledge; Y.vy = 0; fx.puff(P.p, 8, .4, 3); fx.kick(.15); Snd.play('fit'); word('スタッ', boy.J.hips, '#fff', 1.1); }
    } else if (a.kind === 'ko') pose = toward(POSE.down, a.from, base, a.t / .5);
  } else if (can && mv.lengthSq() > .02) { const s = legs().run; vx = mv.x * s; vz = mv.z * s; P.yaw += turn(P.yaw, Math.atan2(vx, vz)) * Math.min(1, dt * 14); G.moved = (G.moved || 0) + dt; }
  else if (G.tgt && can && G.tgt.r.dist() < 7) P.yaw += turn(P.yaw, faceTo(G.tgt)) * Math.min(1, dt * 8);
  const want = a ? 0 : Math.hypot(vx, vz); P.run = damp(P.run, want, 14, dt); const s0 = P.step; P.step += dt * P.run * 2.5; if (P.run > 3 && Math.floor(s0 / Math.PI) !== Math.floor(P.step / Math.PI)) { const f = legs().step; fx.puff(P.p, f.dust, .1, .6); if (f.shake) fx.kick(f.shake); }
  P.p.x += vx * dt; P.p.z += vz * dt;
  for (const r of G.robots) if (r.alive && r.st !== 'drop' && a?.kind !== 'tear') for (const o of r.solids()) { const dx = P.p.x - o.x, dz = P.p.z - o.z, d = Math.hypot(dx, dz) || 1, m = P.act?.kind === 'dodge' ? o.m * .73 : o.m; if (d < m) { P.p.x = o.x + dx / d * m; P.p.z = o.z + dz / d * m; } }
  const d = Math.hypot(P.p.x, P.p.z); if (G.yard) yardWalk(dt); else if (d > 12.6) { P.p.x *= 12.6 / d; P.p.z *= 12.6 / d; }
  applyPose(pose || base, pose ? 60 : 16, dt); boy.spinner.rotation.set(roll, spin, 0); boy.root.position.copy(P.p); boy.root.rotation.y = P.yaw;
}
// Which of the FACES in art-boy.js he shows
const moodNow = shut => { const a = P.act?.kind; return a === 'hurt' || a === 'ko' ? 'hurt' : P.act && a !== 'dodge' && a !== 'climb' ? 'grit' : shut ? 'shut' : G.mode === 'won' || (G.mode === 'bench' && G.time < P.glad) ? 'glad' : 'calm'; };
function applyPose(pose, k, dt) {
  const J = boy.J; for (const n of JOINTS) { const r = J[n].rotation, p = pose[n] || [0]; r.x = damp(r.x, p[0] || 0, k, dt); r.y = damp(r.y, p[1] || 0, k, dt); r.z = damp(r.z, p[2] || 0, k, dt); }
  J.hips.position.y = damp(J.hips.position.y, .64 + (pose.hipY || 0), k, dt);
  for (const s of ['L', 'R']) { if (P.fit[s] <= 0) continue; P.fit[s] = Math.max(0, P.fit[s] - dt / .22); const g = boy.parts[s].socket, o = s === 'L' ? 1 : -1, u = P.fit[s]; g.position.x = o * (.27 + u * u * .9); g.scale.setScalar(1 + Math.sin(u * Math.PI) * .22); if (!u) { fx.kick(.12); Snd.play('fit'); J['arm' + s].getWorldPosition(t1); fx.star(t1, armData(s).snap || 'hit', .8); wordAt('カチッ', t1, '#fff', 1); fx.sparks(t1, 10, [0xffffff, 0xffc928], 2.5); } }
  if (P.fit.legs > 0) { const u = P.fit.legs = Math.max(0, P.fit.legs - dt / .22); for (const [n, o] of [['legL', 1], ['legR', -1]]) { J[n].position.x = o * (.1 + u * u * .7); J[n].scale.setScalar(1 + Math.sin(u * Math.PI) * .22); } if (!u) { fx.kick(.12); Snd.play('fit'); J.shinL.getWorldPosition(t1); fx.star(t1, LEGS[G.legs].snap || 'hit', .8); wordAt('カチッ', t1, '#fff', 1); fx.sparks(t1, 10, [0xffffff, 0xffc928], 2.5); } }
  for (const s in boy.bits) if (P.fit[s] > 0) { const u = P.fit[s] = Math.max(0, P.fit[s] - dt / .24), g = boy.bits[s], v = SLOTS[s].from; g.position.set(v[0] * u * u, v[1] * u * u, v[2] * u * u); g.scale.setScalar(1 + Math.sin(u * Math.PI) * .12); if (!u) { fx.kick(.12); Snd.play('fit'); dotOf(s, t1); fx.star(t1, PARTS[wornAt(s)].snap || 'hit', .7); wordAt('カチッ', t1, '#fff', 1); fx.sparks(t1, 10, [0xffffff, 0xffc928], 2.5); } }
  for (const s of ['L', 'R']) if (armData(s).crackle && !isBroken(s) && Math.random() < dt * 5) fx.crackle(J['tip' + s].getWorldPosition(t1), .11, .014);
  P.blink -= dt; const shut = P.blink < 0 || P.act?.kind === 'hurt' || P.act?.kind === 'ko'; boy.look(moodNow(shut)); boy.lamps.scale.y = shut ? .15 : 1; if (P.blink < -.11) P.blink = 1.6 + Math.random() * 3;
  boy.mat.emissive.setHex(P.flash > 0 ? 0xff5a4a : 0);
}

