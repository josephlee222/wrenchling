// What robotic eyes, ears and heads let him notice: robots glowing through walls, weak spots, attacks about to land,
// things buried in the ground, and places without light. Which part does what is data (data/heads.js); this file only runs it.
// Everything here shows on the screen, so none of it needs sound.
'use strict';
const Sense = { pool: [], dark: 0, ping: 0, on: false };

// ---------- seeing through walls ----------
const glowThrough = color => new THREE.ShaderMaterial({ // drawn only where something else is in front of it, in thin stripes
  depthFunc: THREE.GreaterDepth, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) }, px: { value: 4 } },
  vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform vec3 c; uniform float px; void main(){ if (mod(gl_FragCoord.y, px) < px * .34) discard; gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }`
});
const SEEN = { awake: glowThrough(0xff4a30), asleep: glowThrough(0xffc928), hidden: glowThrough(0x4dffb8) };
const solid = root => { const l = []; root.traverse(o => { if (o.isMesh && o.geometry.attributes.smoothN && !o.material.isShaderMaterial) l.push(o); }); return l; };
const inFront = root => root.traverse(o => { if (o.isMesh) o.renderOrder = 2; }); // drawn after the glow, so the glow never covers it
function glowOf(root, mat) { return solid(root).map(o => { const g = new THREE.Mesh(o.geometry, mat); g.renderOrder = 1; o.add(g); return g; }); }
function show(o, on, mat) { if (o.lit === on && o.litAs === mat) return; o.lit = on; o.litAs = mat; for (const g of o.glow) { g.visible = on; if (mat) g.material = mat; } }
function lookThrough(far) {
  if (!far && !Sense.on) return; if (far && !Sense.on) { inFront(boy.root); } Sense.on = !!far; for (const k in SEEN) SEEN[k].uniforms.px.value = 4 * G.pr;
  for (const r of G.robots) { if (far && !r.glow) { inFront(r.root); r.glow = glowOf(r.root, SEEN.awake); } if (r.glow) show(r, !!far && r.alive && r.st !== 'drop' && r.dist() < far, r.awake ? SEEN.awake : SEEN.asleep); }
  if (!G.yard) return; const near = q => !!far && Math.hypot(q.x - P.p.x, q.z - P.p.z) < far;
  for (const o of Y.picks) { if (far && !o.glow) o.glow = glowOf(o.g, SEEN.hidden); if (o.glow) show(o, near(o), SEEN.hidden); }
  for (const q of Y.things) { if (!q.hides || q.needs) continue; if (far && !q.glow) { const f = findOf(q.hides), m = makeFind(f.kind, f.gives); m.halo.visible = false; m.g.scale.setScalar(.8); m.g.position.y = .2; q.g.add(m.g); q.glow = glowOf(m.g, SEEN.hidden); for (const s of solid(m.g)) { s.castShadow = false; s.material = CLEAR; s.children.forEach(c => { if (!q.glow.includes(c)) c.visible = false; }); } } if (q.glow) show(q, near(q) && q.alive && !Y.found[q.hides], SEEN.hidden); }
}
const CLEAR = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

// ---------- weak spots ----------
function weakSpots(w, dt) {
  for (const r of G.robots) {
    if (!w || !r.alive || !r.awake || r.st === 'drop' || r.dist() > w.far) { r.weak = null; continue; }
    const ok = n => !r.gone[n] && !r.shut(n) && !r.isLoose(n); r.weakT = (r.weakT || 0) - dt; if (r.weak && ok(r.weak) && r.weakT > 0) continue;
    const l = ['body', ...r.limbs].filter(n => ok(n) && n !== r.weak); if (l.length) { r.weak = l[Math.floor(Math.random() * l.length)]; r.weakT = w.every; }
  }
  const r = G.tgt?.r, on = !!r?.weak && P.act?.kind !== 'tear', e = $('weak'); if (on) { r.part(r.weak, t1); project(t1, t2); e.style.transform = `translate(${t2.x.toFixed(1)}px,${t2.y.toFixed(1)}px)`; } setIf('weak', on, v => e.style.visibility = v ? 'visible' : 'hidden');
}

// ---------- hearing ----------
function pointer(i) { // arrows on the ground round him
  if (!Sense.pool[i]) { const s = new THREE.Shape(); s.moveTo(0, .42); s.lineTo(.4, -.1); s.lineTo(.17, -.05); s.lineTo(0, .1); s.lineTo(-.17, -.05); s.lineTo(-.4, -.1); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); const o = new THREE.Group(), m = [[0x1c1a2b, 1.35, 0], [0xffffff, 1, .012]].map(([c, k, y]) => { const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); q.scale.setScalar(k); q.position.y = y; o.add(q); return q; }); scene.add(o); Sense.pool[i] = { o, m: m[1] }; }
  return Sense.pool[i];
}
const reachOf = a => a.length || (a.radius || a.reach || 4) + (Array.isArray(a.aim) ? a.aim[1] : a.aim === 'you' ? 12 : 0);
function listenOut(w, dt) {
  let n = 0; const point = (x, z, color, size, out) => { const q = pointer(n++), a = Math.atan2(x - P.p.x, z - P.p.z); q.o.visible = true; q.o.position.set(P.p.x + Math.sin(a) * out, P.p.y + .07, P.p.z + Math.cos(a) * out); q.o.rotation.y = a; q.o.scale.setScalar(size); q.m.material.color.setHex(color); };
  if (w && G.mode === 'fight') for (const r of G.robots) {
    if (!r.alive || r.st !== 'windup' || !r.a?.windup) { r.warned = false; continue; } if (r.dist() > reachOf(r.a) + 2) continue;
    const u = clamp(r.t / (r.a.windup * r.fast), 0, 1); point(r.x, r.z, u > .68 ? 0xff3b1f : 0xffc928, .85 + u * .5, 1.55 - u * .35);
    if (u > .72 && !r.warned) { r.warned = true; G.hints.warned = 1; G.slow = w.slow; G.slowT = w.time; Snd.play('ping'); word('ピキーン', boy.J.head, '#8ffff0', 1.15); }
  }
  const h = G.yard && !Y.hot && P.p.y < 1 ? sense('hears') : null; let best = null;
  if (G.yard) for (const q of Y.things) { if (q.needs !== 'hears') continue; const d = q.dist(); q.found = !!h && q.alive && d < h; q.g.visible = !q.alive || q.found && d < 7; if (q.found && (!best || d < best.d)) best = { q, d }; }
  if (best && G.mode === 'fight') { const { q, d } = best; tell('hears', 'Something hums under the ground. Follow the green arrow and hit the spot.', 6); if (d > 2) point(q.x, q.z, 0x4dffb8, .95, 1.9); if ((Sense.ping -= dt) <= 0) { Sense.ping = lerp(.4, 1.5, d / h); fx.ring(t1.set(q.x, .05, q.z), 1.5, 0x4dffb8, .7); fx.ring(t1.set(P.p.x, .05, P.p.z), .9, 0x4dffb8, .4); Snd.play('ping', lerp(1.5, .7, d / h)); } }
  for (let i = n; i < Sense.pool.length; i++) Sense.pool[i].o.visible = false;
}

// ---------- places without light ----------
function darkness(dt, cut) {
  const pl = G.yard && G.mode !== 'bench' && Object.values(YARD.places).find(q => q.dark && Math.hypot(P.p.x - q.x, P.p.z - q.z) < q.r + .5), can = !!sense('dark');
  Sense.dark = cut ? 0 : damp(Sense.dark, pl ? 1 : 0, 3.5, dt); const e = $('dark'), v = Sense.dark < .01 ? 0 : Math.round(Sense.dark * (can ? .5 : 1) * 50) / 50; setIf('dark', v, () => { e.style.opacity = v; e.hidden = !v; }); setIf('darkSee', can, () => e.classList.toggle('see', can));
  if (!v) return; if (pl && !can) { const k = EXTRA.find(k => PARTS[k].dark); tell('dark', `Too dark to see much. ${G.owned[k] ? `Your ${PARTS[k].name} ${SLOT_OF[k].noun} would help. Fit them at a workbench.` : `The ${droppers(k)[0]} has ${SLOT_OF[k].noun} that could help.`}`, 5); } t1.set(P.p.x, P.p.y + .9, P.p.z); project(t1, t2); setIf('darkAt', Math.round(t2.x / 4) + ',' + Math.round(t2.y / 4), () => { e.style.setProperty('--x', t2.x.toFixed(0) + 'px'); e.style.setProperty('--y', t2.y.toFixed(0) + 'px'); });
}

const restSenses = () => { for (const q of Sense.pool) q.o.visible = false; Sense.dark = 0; darkness(0, true); }; // on the title screen and at the workbench
function updateSenses(dt) { lookThrough(sense('sees')); weakSpots(sense('weak'), dt); listenOut(sense('warns'), dt); darkness(dt); }
