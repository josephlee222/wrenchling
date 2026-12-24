// Flying pieces, camera and the on-screen readouts.
'use strict';
// ---------- pieces in flight ----------
function updateFly(dt) {
  G.fly = G.fly.filter(f => {
    f.t += dt;
    if (f.v) { f.v.y -= 20 * dt; f.o.position.addScaledVector(f.v, dt); f.o.rotation.x += f.w.x * dt; f.o.rotation.y += f.w.y * dt; f.o.rotation.z += f.w.z * dt; if (f.o.position.y < .35) { f.o.position.y = .35; f.v.y *= -.35; f.v.x *= .6; f.v.z *= .6; f.w.multiplyScalar(.5); } if (f.t > 1.7) f.o.scale.setScalar(f.s * Math.max(0, 1 - (f.t - 1.7) / .5)); if (f.t > 2.2) { f.o.visible = false; return false; } return true; }
    const u = f.t / .95; t1.set(P.p.x, 1.1, P.p.z); f.o.position.lerpVectors(f.from, t1, ease(clamp(u * 1.3 - .3, 0, 1))); f.o.position.y += Math.sin(clamp(u, 0, 1) * Math.PI) * 2.6; f.o.rotation.x += dt * 9; f.o.scale.setScalar(f.s * (u < .6 ? 1 : lerp(1, f.shrink, (u - .6) / .4)));
    if (u >= 1) { f.o.visible = false; fx.star(t1, 'hit', 1.8); Snd.play('fit'); return false; } return true;
  });
}

// ---------- camera ----------
const camP = new V3(), camL = new V3(), BENCH = new V3(8.4, 0, -8.2); G.bench = BENCH.clone(); // where he stands at the workbench
function updateCamera(dt, cut) {
  const wide = W > H; let k = 7, off = 0, fov = wide ? 46 : 58; const c = G.cam;
  if (G.mode === 'title') { const s = Math.sin(G.time * .35) * .25; if (wide) { t1.set(1.35 + s, 1.0, 8.6); t2.set(-1.0, 1.75, 0); } else { t1.set(1.0 + s, 1.1, 9.4); t2.set(-.1, 1.75, 0); } fov = wide ? 40 : 52; }
  else if (G.mode === 'bench') { // stand him in the free space beside or above the cards
    fov = 40; const q = G.stage, d = H * 2.05 / (2 * Math.tan(fov * Math.PI / 360) * q.h), a = -.28 + Math.sin(G.time * .5) * .03; const q0 = G.bench, S = SLOTS[G.slot], z = d * (S.zoom || 1), y = S.high || .92; t1.set(q0.x + Math.sin(a) * z, y + .23, q0.z + Math.cos(a) * z); t2.set(q0.x, y, q0.z); k = 5; } // closer for the small parts on his head
  else {
    const tg = P.act?.kind === 'tear' ? { r: P.act.r } : G.tgt, r = tg?.r, big = wide && r?.d.cam?.wide || r?.d.cam; let want = c.yaw, dist = wide ? 6.2 : 7.6, h = wide ? 2.7 : 3.6, mid = .42;
    if (r) { const dx = P.p.x - r.x, dz = P.p.z - r.z, d = Math.hypot(dx, dz); if (d > 1) want = Math.atan2(dx, dz) - .3; if (big) { dist += big.dist * (P.act?.kind === 'tear' ? .5 : 1); h += big.h; mid = big.mid; } dist += clamp((d - 3) * .32, 0, 3); if (P.act?.kind === 'tear') { dist = wide ? 4.6 : 5.8; h = 1.9; want += .5; k = 9; } }
    else mid = 0; let rate = 2.6; if (G.yard && !r) { const b = P.yaw + Math.PI, off = Math.abs(turn(c.yaw, b)); c.look = (c.look || 0) - dt; rate = c.look > 0 || P.run < 1 ? 0 : 1.1 * Math.min(1, P.run / 5) * Math.sin(Math.min(off, Math.PI)); want = b; } // walking about: swing round behind him, unless you just turned the view yourself
    if (P.act?.fin) { dist *= .86; } if (G.mode === 'ko') { dist = 4.4; h = 1.7; }
    c.yaw += turn(c.yaw, want) * (cut ? r || !G.yard ? 1 : 0 : 1 - Math.exp(-rate * dt)); c.d = cut ? dist : damp(c.d, dist, 4, dt); c.h = cut ? h : damp(c.h, h, 4, dt);
    t2.set(P.p.x, 1.25, P.p.z); if (r) { t2.x = lerp(P.p.x, r.x, mid); t2.z = lerp(P.p.z, r.z, mid); t2.y = 1.45 + Math.min(1.5, r.y * .15) + (big ? big.look * (r.low() ? .3 : 1) : 0); }
    if (c.tilt) { const up = Math.atan2(c.h - 1.25, c.d) + c.tilt, l = Math.hypot(c.d, c.h - 1.25), d = Math.cos(up) * l; t1.set(P.p.x + Math.sin(c.yaw) * d, Math.max(.3, 1.25 + Math.sin(up) * l), P.p.z + Math.cos(c.yaw) * d); } else t1.set(P.p.x + Math.sin(c.yaw) * c.d, c.h, P.p.z + Math.cos(c.yaw) * c.d); const q = Math.hypot(t1.x, t1.z); if (G.yard) { yardCam(t1, dt, cut); t1.y += P.p.y; t2.y += P.p.y * (r ? .5 : 1); } else if (q > 16.5) { t1.x *= 16.5 / q; t1.z *= 16.5 / q; t1.y += (q - 16.5) * .35; }
  }
  if (cut) { camP.copy(t1); camL.copy(t2); } else { camP.lerp(t1, 1 - Math.exp(-k * dt)); camL.lerp(t2, 1 - Math.exp(-(k + 2) * dt)); }
  camera.position.copy(camP); camera.lookAt(camL); if (Math.abs(camera.fov - fov) > .1) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (fx.shake > .003) { const s = fx.shake; camera.position.x += (Math.random() - .5) * s * .7; camera.position.y += (Math.random() - .5) * s * .7; camera.rotation.z += (Math.random() - .5) * s * .06; fx.shake *= Math.exp(-9 * dt); }
  const b = G.mode === 'bench', q = G.stage, key = b ? [W, H, q.x, q.y, q.w, q.h].join() : 'full' + W + H; if (G.view !== key) { G.view = key; if (b) camera.setViewOffset(W, H, W / 2 - q.x - q.w / 2, H / 2 - q.y - q.h / 2, W, H); else camera.clearViewOffset(); }
}
function measureStage() { // the part of the screen the cards leave free
  const s = $('sheet'), l = $('loot'), t = $('tags-left'); $('bench').style.setProperty('--sheet', s.offsetHeight + 'px'); $('bench').style.setProperty('--top', l.offsetTop + l.offsetHeight + 9 + 'px'); $('bench').classList.toggle('tight', t.clientHeight < 3 * 50 + 16); // three tags a side, smaller when there is little room
  const top = l.offsetTop + l.offsetHeight + 4, wide = W > H; G.stage = wide ? { x: 0, y: top, w: s.offsetLeft, h: H - top - 10 } : { x: 0, y: top, w: W, h: Math.max(120, s.offsetTop - top - 8) };
}
const dotOf = (s, out) => { const S = SLOTS[s], d = S.dot; return d ? boy.J[S.at].localToWorld(out.set(...d)) : boy.J[S.at].getWorldPosition(out); }; // the spot on his body a tag points to
function updateWires() { // lines from each tag to his body
  for (const s in SLOTS) { const e = $('slot' + s), g = $('wire' + s); if (!e || !g) continue; const left = SLOTS[s].side === 'left', p = e.offsetParent, x = p.offsetLeft + e.offsetLeft + (left ? e.offsetWidth : 0), y = p.offsetTop + e.offsetTop + e.offsetHeight / 2; dotOf(s, t1); project(t1, t2);
    const d = `M${x} ${y.toFixed(1)}H${(x + (left ? 9 : -9))}L${t2.x.toFixed(1)} ${t2.y.toFixed(1)}`; for (const q of g.children) if (q.tagName === 'path') q.setAttribute('d', d); else { q.setAttribute('cx', t2.x.toFixed(1)); q.setAttribute('cy', t2.y.toFixed(1)); } }
}
const project = (v, out) => { out.copy(v).project(camera); out.x = (out.x * .5 + .5) * W; out.y = (-out.y * .5 + .5) * H; return out; };
const wp = new V3(); const wordAt = (text, v, color, size) => { project(v, wp); if (wp.z < 1) fx.word(text, wp.x, wp.y, color, size); };
const w0 = new V3(); const word = (text, o, color, size) => { o.getWorldPosition(w0); wordAt(text, w0, color, size); };

// ---------- on-screen readouts ----------
const pulse = id => { const e = $(id); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); };
const banner = t => { $('banner').textContent = t; pulse('banner'); };
let sayT = 0; const say = (t, s) => { $('hint').textContent = words(t); sayT = s; };
const tell = (key, t, s) => { if (!G.hints[key]) { G.hints[key] = 1; say(t, s); } };
const lesson = () => { for (const s of ['L', 'R', ...SINGLE]) { const k = wornAt(s), l = tuned(k).lesson; if (l && !G.hints[k] && works(s) && !noRoom(s)) return [k, { ...l, text: words(l.text || l, s) }]; } return null; }; // how to use a part you haven't mastered yet
const seen = {}; // last value shown for each readout
function pads() {
  for (const s of ['L', 'R']) { const e = $('pad' + s); e.classList.toggle('broke', isBroken(s)); e.style.setProperty('--arm', armData(s).color); e.innerHTML = '<em></em>' + icon(sided(armData(s).icon, s)) + badge('arm' + s) + (armData(s).starter ? '' : '<small></small>'); delete seen['cond' + s]; }
  const e = $('padD'), L = LEGS[G.legs]; e.classList.toggle('broke', !L.starter && G.cond[G.legs] <= 0); e.style.setProperty('--arm', L.color); e.innerHTML = icon('dodge') + badge('dodge') + (L.starter ? '' : '<small></small>'); delete seen.condD;
  const h = $('padH'), H = PARTS[G.head]; h.hidden = !H.use; h.classList.toggle('broke', !works('head')); h.style.setProperty('--arm', H.color); h.innerHTML = '<em></em>' + icon(H.icon) + badge('head') + '<small></small>'; delete seen.condH; delete seen.headCd; // only for a head with a power of its own
  $('bits').innerHTML = ['eyes', 'ears'].filter(s => !PARTS[wornAt(s)].starter && !noRoom(s)).map(s => `<i id="bit${s}" class="${works(s) ? '' : 'broke'}" style="--arm:${PARTS[wornAt(s)].color}">${icon(PARTS[wornAt(s)].icon)}</i>`).join(''); delete seen.condeyes; delete seen.condears;
}
const partLabel = (r, n) => n === 'body' ? r.shut(n) ? r.d.shutLabel : r.d.bodyLabel || 'Body' : r.d.limbs[n].label;
function foePanel(r) { // one button per part, in the order you see them when it faces you, coloured like the arm you would get
  const L = r.d.limbs, order = r.d.panel || [...r.arms.filter(n => L[n].side < 0), 'body', ...r.limbs.filter(n => L[n].head), ...r.limbs.filter(n => L[n].leg), ...r.arms.filter(n => L[n].side >= 0)];
  $('foe').innerHTML = order.map(n => `<button data-part="${n}"${n === 'body' ? '' : ` style="--arm:${PARTS[L[n].drop]?.color || '#f0ab2c'}"`}><i></i><span>${partLabel(r, n)}</span></button>`).join(''); for (const n of order) delete seen['foe-' + n];
}
const setIf = (k, v, f) => { if (seen[k] !== v) { seen[k] = v; f(v); } };
function updateHud(dt) {
  setIf('hp', Math.round(P.hp), v => $('hp').firstElementChild.style.transform = `scaleX(${v / 100})`); setIf('cb', Math.round(P.combo), v => { $('combo').firstElementChild.style.transform = `scaleX(${v / 100})`; $('combo').classList.toggle('full', v >= 100); $('both').hidden = v < 100; $('padL').classList.toggle('full', v >= 100); $('padR').classList.toggle('full', v >= 100); });
  setIf('meta', G.yard ? yardMeta() : `Fight ${G.round}, scrap ${G.scrap}`, v => { $('meta').innerText = v; });
  for (const s of ['eyes', 'ears']) { const e = $('bit' + s); if (e) setIf('cond' + s, Math.ceil(G.cond[wornAt(s)]), v => e.style.setProperty('--c', v + '%')); }
  if (headUse()) setIf('headCd', Math.round(clamp(P.headCd / headUse().wait, 0, 1) * 20) / 20, v => { $('padH').style.setProperty('--c', v); $('padH').classList.toggle('wait', v > 0); });
  for (const [s, id] of [['L', 'L'], ['R', 'R'], ['legs', 'D'], ['head', 'H']]) if (!PARTS[wornAt(s)].starter) setIf('cond' + id, Math.ceil(G.cond[wornAt(s)]) + '%', v => { $('pad' + id).lastElementChild.textContent = v; }); // how worn each part is, on the button that uses it
  const tg = G.tgt, r = tg?.r; if (r) setIf('foeType', r.type, () => foePanel(r)); setIf('foe', !!r && r.st !== 'drop', v => $('foe').style.visibility = v ? 'visible' : 'hidden');
  if (r) for (const e of $('foe').children) { const n = e.dataset.part, id = 'foe-' + n, gone = !!r.gone[n], loose = !gone && r.loose[n] > 0; setIf(id, `${gone}|${loose}|${r.shut(n)}|${tg.part === n}|${r.weak === n}|${Math.ceil(r.hp[n] / r.max[n] * 100)}`, () => { e.className = (gone ? 'gone ' : '') + (loose ? 'loose ' : '') + (r.shut(n) ? 'shut ' : '') + (tg.part === n ? 'aim ' : '') + (r.weak === n ? 'spot' : ''); e.firstElementChild.style.transform = `scaleX(${Math.max(0, r.hp[n] / r.max[n])})`; e.lastElementChild.textContent = gone ? r.d.limbs[n].breaks ? 'Broken' : 'Gone' : loose ? 'Loose' : partLabel(r, n); }); }
  const aim = $('aim'); if (r && r.st !== 'drop' && P.act?.kind !== 'tear') { r.part(tg.part, t1); project(t1, t2); aim.style.transform = `translate(${(t2.x + mouse.x * .3).toFixed(1)}px,${(t2.y + mouse.y * .3).toFixed(1)}px)`; setIf('aimv', true, () => aim.style.visibility = 'visible'); setIf('aiml', r.loose[tg.part] > 0, v => aim.classList.toggle('loose', v)); } else setIf('aimv', false, () => aim.style.visibility = 'hidden');
  setIf('use', G.yard && Y.near?.bench || '', v => $('use').hidden = !v); setIf('tear', !!tearable() && P.act?.kind !== 'tear', v => $('tear').hidden = !v);
  showSetups(dt); const can = tearable(); setIf('clean', !!can && cleanTear(can.r, can.part), v => { $('tear').innerHTML = (v ? 'Clean tear!' : 'Tear!') + badge('tear'); $('tear').classList.toggle('clean', v); });
  // teaching, one step at a time
  sayT -= dt; if (sayT <= 0 && G.mode === 'fight') {
    let h = ''; const H1 = G.hints;
    if (r?.d.giant) h = r.st === 'drop' ? '' : r.guide();
    else if (!H1.move) { h = `[Drag anywhere on the left to move.|Move with W A S D.${G.yard ? ' Look around with the mouse.' : ''}]`; if ((G.moved || 0) > .5) H1.move = 1; }
    else if (G.yard && !r?.awake) h = yardHint();
    else if (!H1.aim && r) { const what = [...new Set(r.limbs.map(n => r.d.limbs[n].label.toLowerCase()))].join(', ').replace(/, ([^,]*)$/, ' or $1'); h = `[Tap the ${r.d.name}'s ${what} to aim at it.|Push the mouse towards the ${r.d.name}'s ${what} to aim at it, or turn the wheel.]`; if (tg.part !== 'body') H1.aim = 1; }
    else if (!H1.loose) h = 'Hit one limb until it comes loose. Dodge when the ground turns red.';
    else if (!H1.tear && G.robots.some(q => q.alive && q.limbs.some(n => q.isLoose(n)))) h = 'A limb is loose. Get close and press [Tear|<tear>]!';
    else if (P.combo >= 100 && !H1.both) h = 'Finisher ready. [Press both arm buttons|Click both mouse buttons] together!';
    else if (lesson()) { const [a, l] = lesson(); h = l.text; if (l.step && P.act?.kind === a && P.act.step >= l.step) H1[a] = 1; }
    else if (G.round === 1 && H1.tear && r && !G.yard) h = `Now finish the ${r.d.name}.`;
    h = words(h); setIf('hint', h, v => $('hint').textContent = v); seen.hint = $('hint').textContent;
  } else if (sayT <= 0) { if ($('hint').textContent) $('hint').textContent = ''; seen.hint = ''; } else seen.hint = null;
}

