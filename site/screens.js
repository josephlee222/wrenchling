// Fight start, workbench, win and lose screens, and touch and keyboard input.
'use strict';
// ---------- screens ----------
const only = id => { for (const n of ['title', 'bench', 'down', 'pause']) $(n).hidden = n !== id; };
function wearAll() { for (const s in SLOTS) boy.wear(s, wornAt(s)); pads(); }
function startFight() {
  only(null); $('hud').hidden = false; G.mode = 'fight'; Object.assign(P, { hp: 100, combo: 0, act: null, buf: null, queue: [], inv: 1, yaw: Math.PI, run: 0 }); P.held.L = P.held.R = false; P.p.set(0, 0, 5.5); G.fly = []; G.tgt = null; G.got = []; G.smashed = false; G.cam.yaw = -.3; G.slow = 1; G.slowT = 0; G.stop = 0; sayT = 0;
  const list = FIGHTS[Math.min(G.round, FIGHTS.length) - 1].robots, n = list.length, used = new Set(); for (const r of G.pool) { r.root.visible = false; r.hide(); }
  G.robots = list.map(type => { let r = G.pool.find(q => q.type === type && !used.has(q)); if (!r) G.pool.push(r = new Robot(type, G.pool.length)); used.add(r); return r; }); // robots are reused between fights
  G.robots.forEach((r, i) => r.reset(G.round, (i - (n - 1) / 2) * 5, -2.5 - (i % 2) * 2, .35 + i * .5)); G.tgt = { r: G.robots[0], part: 'body' };
  wearAll(); banner('Fight ' + G.round); boy.root.position.copy(P.p); boy.root.updateMatrixWorld(true); neck(t1); scarves.forEach(s => s.reset(t1)); updateCamera(0, true); updateHud(0);
}
function openBench(loot) {
  only('bench'); $('hud').hidden = true; G.mode = 'bench'; for (const r of G.pool) { r.root.visible = false; r.hide(); } G.robots = []; G.tgt = null; G.fly.forEach(f => f.o.visible = false); G.fly = []; $('hint').textContent = '';
  Object.assign(P, { act: null, queue: [], hp: 100 }); P.p.copy(BENCH); P.yaw = -.35; wearAll(); $('loot').textContent = loot; $('about').textContent = 'Tap a part to fit it. Your human arms and legs are kept safe on the bench.'; drawBench(); updateCamera(0, true); boy.root.position.copy(P.p); boy.root.updateMatrixWorld(true); neck(t1); scarves.forEach(s => s.reset(t1)); save();
}
function drawBench() {
  $('slots').innerHTML = Object.entries(SLOTS).map(([s, S]) => `<div class="slot"><h3>${S.name}</h3><div class="opts">${Object.entries(S.list).map(([k, A]) => { const own = A.starter || G.owned[k]; return `<button id="o${s}${k}" style="--arm:${A.pick || A.color}" data-s="${s}" data-k="${k}" aria-pressed="${wornAt(s) === k}" ${own ? '' : 'disabled'}>${icon(sided(A.icon, s))}<span>${A.starter ? sided(A.label, s) || A.name : A.name}${own && !A.starter ? '<br>' + Math.ceil(G.cond[k]) + '%' : ''}${own ? '' : '<br>Not yet'}</span></button>`; }).join('')}</div></div>`).join('');
  const used = powerUsed(); $('power').innerHTML = 'Power ' + Array.from({ length: POWER }, (_, i) => `<b class="${i < used ? 'on' : ''}"></b>`).join('') + ` ${used} of ${POWER} used`;
  const need = EXTRA.reduce((n, a) => n + (G.owned[a] ? Math.ceil((100 - G.cond[a]) / REPAIR) : 0), 0), f = $('fix'); f.disabled = !need || !G.scrap; $('purse').textContent = G.scrap + ' scrap'; f.textContent = !need ? 'All repaired' : G.scrap ? `Repair, ${Math.min(need, G.scrap)} scrap` : 'Repair needs scrap'; f.style.opacity = f.disabled ? .6 : 1; $('next').textContent = 'Start fight ' + G.round;
}
const powerUsed = () => Object.keys(SLOTS).reduce((n, s) => n + PARTS[wornAt(s)].power, 0);
const setWorn = (s, k) => { if (s === 'legs') G.legs = k; else G.arms[s] = k; boy.wear(s, k); P.fit[s] = 1; };
function fit(s, k) {
  const A = PARTS[k]; if (wornAt(s) === k) return; const off = [];
  for (const o in SLOTS) if (o !== s && !A.starter && wornAt(o) === k) setWorn(o, starterFor(o)); // you only have one of each
  setWorn(s, k);
  while (powerUsed() > POWER) { // take off as little as possible to get back under the limit
    const over = powerUsed() - POWER, on = Object.keys(SLOTS).filter(o => o !== s && PARTS[wornAt(o)].power).sort((a, b) => PARTS[wornAt(a)].power - PARTS[wornAt(b)].power), o = on.find(o => PARTS[wornAt(o)].power >= over) || on[on.length - 1];
    if (!o) break; off.push(`${PARTS[wornAt(o)].name} ${SLOTS[o].noun}`); setWorn(o, starterFor(o));
  }
  Snd.play('swing'); $('about').textContent = sided(A.about, s) + (off.length ? ` Not enough power, so the ${off.join(' and ')} came off.` : ''); pads(); drawBench(); save();
}
function win() {
  const f = FIGHTS[Math.min(G.round, FIGHTS.length) - 1], miss = G.robots.flatMap(r => r.limbs.map(n => ({ r, l: r.d.limbs[n] }))).find(m => !G.owned[m.l.drop]), r = (miss?.r || G.robots[0]).d; G.round++; G.best = Math.max(G.best, G.round - 1);
  const pair = G.got.length === 1 && SLOT_OF[G.got[0]].pair;
  let t = G.got.length ? `You tore off a ${G.got.map(k => `${PARTS[k].name} ${SLOT_OF[k].one}`).join(' and a ')}${pair ? ' and built its twin. Try them on.' : G.got.length > 1 ? '. Try them on.' : ' in one piece. Try it on.'}`
    : !miss ? (new Set(G.robots.map(q => q.type)).size > 1 ? 'Robots scrapped.' : `${G.robots.length > 1 ? r.plural : r.name} scrapped.`)
    : G.smashed ? `You smashed the ${G.smashed}, so you only got scrap. Next time, press Tear when it comes loose.`
    : miss.l.leg ? `The ${r.name} still had its legs. Next time, aim for one and tear it off.` : `The ${r.name} blew up with its arms still on. Next time, tear one off first.`;
  if (f.find && !G.owned[f.find]) { G.owned[f.find] = true; t += ` There was a ${PARTS[f.find].name} ${SLOT_OF[f.find].one} on the bench too.`; } Snd.play('win'); openBench(t);
}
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
  $('foe').addEventListener('pointerdown', e => { const n = e.target.closest('[data-part]')?.dataset.part; if (n && G.tgt && !G.tgt.r.gone[n]) { G.tgt.part = n; Snd.play('tap'); } });
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'j', 'k', 'e', 't'].includes(k) && (G.mode === 'fight' || G.mode === 'won')) e.preventDefault(); if (e.repeat) return; input.keys[k] = true; if (k === 'j') press('L'); if (k === 'k') press('R'); if (k === ' ' && G.mode === 'fight') dodge(); if (k === 'e') tear(); if (k === 'p' || k === 'escape') pause(G.mode !== 'pause'); if (k === 't' && G.tgt) { const o = ['body', ...G.tgt.r.limbs].filter(n => !G.tgt.r.gone[n]); G.tgt.part = o[(o.indexOf(G.tgt.part) + 1) % o.length]; Snd.play('tap'); } });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); input.keys[k] = false; if (k === 'j') release('L'); if (k === 'k') release('R'); });
  addEventListener('blur', () => { input.keys = {}; release('L'); release('R'); pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); Snd.ctx?.suspend(); } else Snd.ctx?.resume(); });
  addEventListener('contextmenu', e => e.preventDefault());
  $('start').onclick = () => { Snd.start(); if (G.round > 1) openBench('Welcome back. Pick your arms for the next fight.'); else startFight(); };
  $('fresh').onclick = () => { Snd.start(); Object.assign(G, { round: 1, scrap: 0, ...freshArms(), hints: {} }); save(); startFight(); };
  $('next').onclick = startFight; $('retry').onclick = startFight; $('toBench').onclick = () => openBench('Patch yourself up and change your arms if you like.'); $('pauseBtn').onclick = () => pause(true); $('resume').onclick = () => pause(false);
  $('skip').onclick = () => { G.round++; openBench('Skipped ahead, for testing.'); };
  $('sound').onclick = () => { Snd.mute(Snd.on); $('sound').textContent = Snd.on ? 'Sound is on' : 'Sound is off'; };
  $('full').hidden = !document.fullscreenEnabled; $('full').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await screen.orientation?.lock?.('landscape'); } } catch (_) { } };
  $('fix').onclick = () => { for (const a of EXTRA) if (G.owned[a]) { const n = Math.min(G.scrap, Math.ceil((100 - G.cond[a]) / REPAIR)); G.scrap -= n; G.cond[a] = Math.min(100, G.cond[a] + n * REPAIR); } Snd.play('fit'); word('トンテン', boy.J.torso, '#ffc928', 1.1); wearAll(); drawBench(); save(); };
  $('bench').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) fit(b.dataset.s, b.dataset.k); });
  $('game').addEventListener('scroll', () => { $('game').scrollTop = $('game').scrollLeft = 0; });
  new ResizeObserver(resize).observe($('game')); $('keys').hidden = touch; $('stick').hidden = !touch;
}
function pickPart(x, y) { // a tap picks the closest limb on screen, with generous room for thumbs
  if (G.mode !== 'fight') return; let b = null; for (const r of G.robots) if (r.alive && r.st !== 'drop') for (const n of ['body', ...r.limbs]) if (!r.gone[n]) { r.part(n, t1); project(t1, t2); let d = Math.hypot(t2.x - x, t2.y - y); if (n !== 'body') { r.J[r.d.limbs[n].mid].getWorldPosition(t1); project(t1, t2); d = Math.min(d, Math.hypot(t2.x - x, t2.y - y)); } if (d < 95 && (!b || d < b.d)) b = { r, part: n, d }; }
  if (b) { G.tgt = { r: b.r, part: b.part }; Snd.play('tap'); }
}

