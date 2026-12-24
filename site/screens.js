// Fight start, workbench, win and lose screens, and touch and keyboard input.
'use strict';
// ---------- screens ----------
const only = id => { for (const n of ['title', 'bench', 'down', 'pause', 'done']) $(n).hidden = n !== id; };
function wearAll() { for (const s in SLOTS) boy.wear(s, wornAt(s)); pads(); }
const nextFight = () => FIGHTS.find(f => f.robots.length === 1 && f.robots[0] === G.intro[0]) || FIGHTS[G.round <= FIGHTS.length ? G.round - 1 : REPEAT_FROM - 1 + (G.round - FIGHTS.length - 1) % (FIGHTS.length - REPEAT_FROM + 1)];
const BOSS = FIGHTS.findIndex(f => ROBOTS[f.robots[0]].giant) + 1, BOSS_TYPE = FIGHTS[BOSS - 1]?.robots[0]; // which fight is the boss, 0 if there is none
const awake = () => { const b = BOSS_TYPE; if (b) world.crane.visible = (G.mode === 'bench' || !G.fight?.robots.includes(b)) && (!soloists().includes(b) || G.intro.includes(b)); }; // the sleeping crane by the sea is the boss itself
const passed = f => { G.intro = G.intro.filter(t => !f.robots.includes(t)); G.round++; };
function startFight() {
  only(null); $('hud').hidden = false; G.mode = 'fight'; Object.assign(P, { hp: 100, combo: 0, act: null, buf: null, queue: [], inv: 1, yaw: Math.PI, run: 0 }); P.held.L = P.held.R = false; P.p.set(0, 0, 5.5); G.fly = []; G.tgt = null; G.got = []; G.smashed = false; G.cam.yaw = -.3; G.slow = 1; G.slowT = 0; G.stop = 0; sayT = 0;
  G.fight = nextFight(); const list = G.fight.robots, n = list.length, used = new Set(); for (const r of G.pool) { r.root.visible = false; r.hide(); }
  G.robots = list.map(type => { let r = G.pool.find(q => q.type === type && !used.has(q)); if (!r) G.pool.push(r = makeRobot(type, G.pool.length)); used.add(r); return r; }); // robots are reused between fights
  G.robots.forEach((r, i) => r.reset(G.round, (i - (n - 1) / 2) * 5, -2.5 - (i % 2) * 2, .35 + i * .5)); G.tgt = { r: G.robots[0], part: 'body' };
  awake(); wearAll(); banner(n === 1 && G.robots[0].d.giant ? 'Boss' : 'Fight ' + G.round); boy.root.position.copy(P.p); boy.root.updateMatrixWorld(true); neck(t1); scarves.forEach(s => s.reset(t1)); updateCamera(0, true); updateHud(0);
}
// ---------- the workbench ----------
function openBench(loot) {
  only('bench'); $('hud').hidden = true; G.mode = 'bench'; if (!G.yard) { awake(); for (const r of G.pool) { r.root.visible = false; r.hide(); } G.robots = []; } G.tuning = null; G.tgt = null; G.fly.forEach(f => f.o.visible = false); G.fly = []; $('hint').textContent = ''; restSenses();
  G.fresh = [...new Set([...G.fresh, ...G.got])].filter(k => !Object.keys(SLOTS).some(s => wornAt(s) === k)); if (G.got.length) G.slot = Object.keys(SLOTS).find(s => G.got[G.got.length - 1] in SLOTS[s].list); // start with what you just took
  const two = Object.keys(G.rival)[0]; if (two) { G.slot = Object.keys(SLOTS).find(s => wornAt(s) === two) || Object.keys(SLOTS).find(s => two in SLOTS[s].list); G.tuning = two; } else if (!G.hints.tuned && loot.length < 70 && G.scrap >= TUNE_COST[0] && partsOn().some(k => TUNING[k])) loot += ' Tap a part he has on to tune it with scrap.';
  Object.assign(P, { act: null, queue: [], hp: 100 }); P.p.copy(G.bench); P.yaw = -.35; wearAll(); tellBench(loot, false); drawBench(); updateCamera(0, true); boy.root.position.copy(P.p); boy.root.updateMatrixWorld(true); neck(t1); scarves.forEach(s => s.reset(t1)); save();
}
const tellBench = (t, alert = true) => { const e = $('loot'); e.textContent = t; e.classList.toggle('alert', alert); }; // the bubble at the top
const partTitle = (s, k) => PARTS[k].starter ? sided(PARTS[k].label, s) || PARTS[k].name : PARTS[k].name;
const bar = k => PARTS[k].starter ? '' : `<u class="${G.cond[k] < 35 ? 'low' : ''}"><i style="width:${Math.ceil(G.cond[k])}%"></i></u>`; // condition
const bolts = (n, on = n) => Array.from({ length: n }, (_, i) => `<span class="bolt${i < on ? ' on' : ''}">${icon('bolt')}</span>`).join('');
const droppers = k => Object.values(ROBOTS).filter(r => Object.values(r.limbs).some(l => l.drop === k)).map(r => r.name); // robots that carry this part
function drawBench() {
  const s = G.slot, S = SLOTS[s], shut = noRoom(s), worn = shut ? null : wornAt(s), used = powerUsed();
  for (const side of ['left', 'right']) $('tags-' + side).innerHTML = Object.keys(SLOTS).filter(o => SLOTS[o].side === side).map(o => { const k = wornAt(o), none = noRoom(o), isNew = o !== s && G.fresh.some(f => f in SLOTS[o].list); return `<button id="slot${o}" class="tag" data-slot="${o}" aria-pressed="${o === s}" style="--arm:${none ? '#e6dac4' : PARTS[k].pick || PARTS[k].color}"><small>${SLOTS[o].name}</small><span>${icon(none ? 'lock' : sided(PARTS[k].icon, o))}<b>${none ? 'None' : partTitle(o, k)}</b></span>${none ? '' : bar(k)}${isNew ? '<em>New</em>' : ''}</button>`; }).join('');
  $('wires').innerHTML = Object.keys(SLOTS).map(o => `<g id="wire${o}" class="${o === s ? 'on' : ''}"><path class="under"/><path/><circle r="5"/></g>`).join('');
  $('slotName').textContent = S.name; $('power').innerHTML = 'Power ' + bolts(powerMax(), used); $('power').setAttribute('aria-label', `Power, ${used} of ${powerMax()} used`);
  $('cards').innerHTML = Object.entries(S.list).map(([k, A]) => {
    const own = A.starter || G.owned[k], on = worn === k, p = own && !on ? plan(s, k) : null, note = !p ? '' : p.moved ? `Moves from ${SLOTS[p.moved].name.toLowerCase()}` : p.off.length ? `Takes off ${p.off.join(' and ')}` : '';
    return `<button id="o${s}${k}" class="card${own ? '' : ' locked'}" style="--arm:${A.pick || A.color}" data-s="${s}" data-k="${k}" aria-pressed="${on}">${on ? '<em>On</em>' : G.fresh.includes(k) ? '<em class="new">New</em>' : ''}${icon(own ? sided(A.icon, s) : 'lock')}<b>${own && G.trait[k] ? '<s></s>' : ''}${partTitle(s, k)}</b>${own ? `<span class="cost">${tuned(k).power ? bolts(tuned(k).power) : 'Free'}</span>${bar(k)}${!A.starter && G.cond[k] <= 0 ? '<i class="note">Broken</i>' : on && TUNING[k] ? `<i class="tune">Tune${pips(k)}</i>` : note ? `<i class="note">${note}</i>` : ''}` : `<span class="from">${A.where || `From the ${droppers(k).join(' or ')}`}</span>`}</button>`;
  }).join('');
  $('points').innerHTML = shut ? `<p class="con">The ${PARTS[G.head].name} head is all one piece, so there is no room for ${S.noun}. Picking any here puts his own head back.</p>` : `<p class="pro">${sided(tuned(worn).pro, s)}</p><p class="con">${sided(tuned(worn).con, s).replace(/takes \d power/, `takes ${tuned(worn).power} power`)}</p>`;
  const need = EXTRA.reduce((n, a) => n + (G.owned[a] ? Math.ceil((100 - G.cond[a]) / REPAIR) : 0), 0), f = $('fix'); f.disabled = !need || !G.scrap; $('purse').textContent = G.scrap + ' scrap'; f.innerHTML = !need ? 'All repaired' : G.scrap ? `Repair all<small>${Math.min(need, G.scrap)} scrap</small>` : 'Repair all<small>needs scrap</small>';
  if (G.yard) { const g = goal(); $('next').innerHTML = `Back to the yard<small>${g?.wear && G.owned[g.wear] && !wearing(g.wear) ? `You need the ${PARTS[g.wear].name} ${SLOT_OF[g.wear].noun} next` : 'Beaten robots stay beaten'}</small>`; }
  const foes = {}; if (!G.yard) for (const t of nextFight().robots) foes[t] = (foes[t] || 0) + 1; if (!G.yard) $('next').innerHTML = `Start fight ${G.round}<small>${ROBOTS[nextFight().robots[0]].giant ? 'Boss: ' : ''}${Object.entries(foes).map(([t, n]) => n > 1 ? `${n} ${ROBOTS[t].plural}` : ROBOTS[t].name).join(', ').replace(/, ([^,]*)$/, ' and $1')}</small>`;
  const e = $('cards'), c = $('o' + s + (G.fresh.find(k => k in S.list) || worn || starterFor(s))); // when they don't all fit you can swipe sideways
  if (G.listed !== s) e.scrollLeft = c.offsetLeft - (e.clientWidth - c.offsetWidth) / 2; else { const w = $('o' + s + (worn || starterFor(s))); e.scrollLeft = clamp(e.scrollLeft, w.offsetLeft + w.offsetWidth + 14 - e.clientWidth, w.offsetLeft - 14); } G.listed = s; drawTuning(); // a new list opens on the part that matters, and after a tap it only moves if it has to
  measureStage();
}
const pips = k => TUNING[k].map((_, i) => `<q class="${G.tune[k]?.[i] ? 'on' : ''}"></q>`).join('');
const choice = (attrs, on, name, text, foot) => `<button ${attrs} aria-pressed="${on}"><b>${name}</b><span>${text}</span><small>${foot}</small></button>`;
function drawTuning() { // takes the place of the cards while you work on one part
  const k = G.tuning, on = !!k, e = $('tuning'), A = PARTS[k]; $('cards').hidden = $('info').hidden = $('fix').hidden = on; e.hidden = $('untune').hidden = !on; if (!on) return;
  const own = G.trait[k], new_ = G.rival[k], S = SLOT_OF[k], now = G.tune[k] || []; $('slotName').textContent = `${A.name} ${S.noun}`; e.style.setProperty('--arm', A.pick || A.color);
  e.innerHTML = new_ ? `<p>You have two ${S.pair || S.many ? 'sets of ' : ''}${A.name} ${S.many || S.pair ? S.noun : S.noun + 's'}. Keep one. The other becomes ${A.spare} scrap, and your tuning stays.</p><div class="two">${[[own, 'old', 'The one you had'], [new_, 'new', 'Just torn off']].map(([t, id, foot]) => choice(`data-keep="${id}"`, false, TRAITS[t].name, TRAITS[t].text, foot)).join('')}</div>`
    : `${own ? `<p class="trait"><s></s>${TRAITS[own].name}: ${lower(TRAITS[own].text)}</p>` : ''}${TUNING[k].map((step, i) => `<div class="two${i > now.length ? ' later' : ''}">${Object.entries(step).map(([id, u]) => choice(`data-step="${i}" data-tune="${id}"`, now[i] === id, u.name, u.text, now[i] === id ? 'On. Tap to undo' : now[i] ? 'Swap for free' : i > now.length ? 'After the first' : `${TUNE_COST[i]} scrap`)).join('')}</div>`).join('')}`;
}
function openTuning(k) { G.tuning = k; Snd.play('tap'); tellBench(k ? G.scrap || G.tune[k]?.length ? 'Pick one of each two. You can undo it and get all your scrap back.' : 'Tuning costs scrap. Beat robots and break crates to get some.' : 'Ready when you are.', false); drawBench(); }
function settle() { // after an upgrade changed how much power he uses: take something off if it is too much now
  const s = Object.keys(SLOTS).find(s => wornAt(s) === G.tuning); if (!s || powerUsed() <= powerMax()) return ''; const { w, off } = plan(s, G.tuning); for (const o in w) if (w[o] !== wornAt(o)) setWorn(o, w[o]); return `Not enough power any more, so the ${off.join(' and ')} came off.`;
}
function pickTune(b) { // a tap in the tuning panel
  const k = G.tuning, d = b.dataset; let t = ''; if (d.keep) { keep(k, d.keep === 'new'); Snd.play('snap'); t = settle() || `You kept the ${TRAITS[G.trait[k]].name} one.`; } else { const was = (G.tune[k] || []).join(), no = tune(k, +d.step, d.tune); if (no) { Snd.play('tap'); return tellBench(no); } Snd.play('fit'); const s = Object.keys(SLOTS).find(s => wornAt(s) === k); if (s && !noRoom(s)) { P.fit[s] = 1; P.glad = G.time + 1.6; } t = settle() || ((G.tune[k] || []).length < was.split(',').filter(Boolean).length ? 'Undone. You have your scrap back.' : `${TUNING[k][d.step][d.tune].name} is on.`); }
  const next = d.keep && Object.keys(G.rival)[0]; if (next) { G.tuning = next; G.slot = Object.keys(SLOTS).find(s => next in SLOTS[s].list); } tellBench(t, t.startsWith('Not enough')); pads(); drawBench(); save();
}
function pickSlot(s) { if (G.slot === s && !G.tuning) return; G.tuning = null; G.slot = s; Snd.play('tap'); drawBench(); }
const powerUsed = (w = null) => Object.keys(SLOTS).reduce((n, s) => n + tuned(w ? w[s] : wornAt(s)).power, 0);
const setWorn = (s, k) => { P.glad = G.time + 1.6; if (s in G.arms) G.arms[s] = k; else G[s] = k; boy.wear(s, k); P.fit[s] = noRoom(s) ? 0 : 1; };
function plan(s, k) { // what he would wear if you picked k, and what has to come off for it
  const w = Object.fromEntries(Object.keys(SLOTS).map(o => [o, wornAt(o)])), off = []; let moved = null;
  if (!PARTS[k].starter) for (const o in w) if (o !== s && w[o] === k) { w[o] = starterFor(o); moved = o; } // you only have one of each
  w[s] = k; let room = null; const strip = o => { off.push(`${PARTS[w[o]].name} ${SLOTS[o].noun}`); w[o] = starterFor(o); };
  if (PARTS[w.head].closes?.includes(s)) { room = w.head; strip('head'); } // a head with no eye or ear sockets has to make way for eyes and ears, and the other way round
  for (const o of PARTS[k].closes || []) if (!PARTS[w[o]].starter) { room = k; strip(o); }
  while (powerUsed(w) > powerMax()) { // take off as little as possible to get back under the limit
    const over = powerUsed(w) - powerMax(), on = Object.keys(w).filter(o => o !== s && tuned(w[o]).power).sort((a, b) => tuned(w[a]).power - tuned(w[b]).power), o = on.find(o => tuned(w[o]).power >= over) || on[on.length - 1];
    if (!o) break; room = null; strip(o);
  }
  return { w, off, moved, room };
}
function fit(s, k) {
  const A = PARTS[k], before = readySetups(); if (wornAt(s) === k && !noRoom(s)) return TUNING[k] ? openTuning(k) : undefined; // a second tap on what he has on opens its upgrades
  if (!A.starter && !G.owned[k]) { const r = Object.values(ROBOTS).find(r => Object.values(r.limbs).some(l => l.drop === k)), l = r && Object.values(r.limbs).find(l => l.drop === k); Snd.play('tap'); return tellBench(r ? `Tear ${l.head ? 'the head' : l.leg ? 'a leg' : 'an arm'} off the ${r.name} to get ${itOf(k) === 'it' ? 'this' : 'these'}.` : `${PARTS[k].where || 'You have not found this yet'}.`); }
  const { w, off, room } = plan(s, k); for (const o in w) if (w[o] !== wornAt(o)) setWorn(o, w[o]); G.fresh = G.fresh.filter(f => f !== k);
  Snd.play('swing'); if (off.length) tellBench(`${room ? `A ${PARTS[room].name} head has no room for robotic eyes or ears` : 'Not enough power for both'}, so the ${off.join(' and ')} came off.`); else { const u = readySetups().find(u => !before.includes(u)); if (u) tellBench(u.tip, false); else if ($('loot').classList.contains('alert') || Object.values(SETUPS).some(u => $('loot').textContent === u.tip)) tellBench('Ready when you are.', false); } pads(); drawBench(); save();
}
function win() {
  const f = G.fight, miss = G.robots.flatMap(r => r.limbs.map(n => ({ r, l: r.d.limbs[n] }))).find(m => m.l.drop && !G.owned[m.l.drop]), r = (miss?.r || G.robots[0]).d; passed(f); G.best = Math.max(G.best, G.round - 1);
  const pair = G.got.length === 1 && SLOT_OF[G.got[0]].pair;
  let t = G.got.length ? `You got ${G.got.map(oneOf).join(' and ')}${pair ? ' and built its twin. Try them on.' : G.got.length > 1 ? '. Try them on.' : ' in one piece. Try it on.'}`
    : !miss ? (new Set(G.robots.map(q => q.type)).size > 1 ? 'Robots scrapped.' : `${G.robots.length > 1 ? r.plural : r.name} scrapped.`)
    : G.smashed ? `You smashed the ${G.smashed}, so you only got scrap. Next time, press Tear when it comes loose.`
    : miss.l.leg ? `The ${r.name} still had its legs. Next time, aim for one and tear it off.` : miss.l.head ? `The ${r.name} still had its head. Next time, aim for it and tear it off.` : `The ${r.name} blew up with its arms still on. Next time, tear one off first.`;
  if (f.find && !G.owned[f.find]) { G.owned[f.find] = true; t += ` ${SLOT_OF[f.find].many ? 'There were' : 'There was'} ${oneOf(f.find)} on the bench too.`; } t += G.robots[0].d.outro || ''; Snd.play('win'); openBench(t);
}
function pause(on) { if (on && G.mode === 'fight') { G.was = G.mode; G.mode = 'pause'; $('toBoss').hidden = G.yard ? !!(Y.cleared.boss || Y.live.boss) : !BOSS || !!G.robots[0]?.d.giant; $('skip').hidden = G.yard; $('goal').hidden = !G.yard; $('goal').textContent = G.yard ? goal()?.text || YARD.after : ''; $('resume').textContent = G.yard ? 'Keep going' : 'Keep fighting'; $('how').innerHTML = (touch ? ['Drag on the left: move' + (G.yard ? ', on the right: look around' : ''), 'Arm buttons: attack, or hold', 'Blue button: dodge', 'Tap a limb, or its bar at the top: aim', 'Both arms when the yellow bar is full: finisher'] : ['W A S D: move', 'J and K: left and right arm, or hold', 'Space: dodge, L: a robotic head', 'E: tear a loose limb', 'T or click: aim at a limb', 'J and K together when the yellow bar is full: finisher']).map(x => `<li>${x}</li>`).join(''); $('together').innerHTML = readySetups().map(u => `<li><b>${u.name}</b> ${u.tip}</li>`).join(''); only('pause'); } else if (!on && G.mode === 'pause') { G.mode = 'fight'; only(null); } }

// ---------- input ----------
function bind() {
  const v = $('view'), st = $('stick'), nub = st.firstElementChild, home = () => { st.style.cssText = ''; nub.style.transform = ''; };
  v.addEventListener('pointerdown', e => { const q = $('game').getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top; const tap = { x, y, t: performance.now(), id: e.pointerId }; input.taps ||= {}; input.taps[e.pointerId] = tap; if (input.id === null && x < W * .55) { input.id = e.pointerId; input.sx = x; input.sy = y; } try { v.setPointerCapture(e.pointerId); } catch (_) { } });
  v.addEventListener('pointermove', e => {
    const q = $('game').getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top, tp = input.taps?.[e.pointerId]; if (tp && Math.hypot(x - tp.x, y - tp.y) > 14) tp.drag = true;
    if (tp && G.yard && e.pointerId !== input.id && tp.drag) { G.cam.yaw -= (x - (tp.lx ?? x)) * .0075; G.cam.look = 1.4; } if (tp) { tp.lx = x; }
    if (e.pointerId !== input.id) return; let dx = x - input.sx, dy = y - input.sy, l = Math.hypot(dx, dy); if (l < 8 && !input.moved) return; input.moved = true; const m = 50; if (l > m * 1.5) { input.sx += dx * (1 - m * 1.5 / l); input.sy += dy * (1 - m * 1.5 / l); }
    const f = Math.min(1, l / m); input.x = dx / l * f; input.y = dy / l * f; st.style.left = input.sx + 'px'; st.style.top = input.sy + 'px'; st.style.bottom = 'auto'; nub.style.transform = `translate(${input.x * 42}px,${input.y * 42}px)`;
  });
  const up = e => { const tp = input.taps?.[e.pointerId]; if (tp && !tp.drag && e.type === 'pointerup' && performance.now() - tp.t < 320) pickPart(tp.x, tp.y); if (input.taps) delete input.taps[e.pointerId]; if (e.pointerId === input.id) { input.id = null; input.moved = false; input.x = input.y = 0; home(); } };
  v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
  const hold = (id, on, off) => { const e = $(id); e.addEventListener('pointerdown', x => { x.preventDefault(); e.classList.add('down'); try { e.setPointerCapture(x.pointerId); } catch (_) { } on(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, () => { e.classList.remove('down'); off && off(); }); };
  hold('padL', () => press('L'), () => release('L')); hold('padR', () => press('R'), () => release('R')); hold('padD', dodge); hold('padH', () => press('H')); hold('tear', tear);
  $('foe').addEventListener('pointerdown', e => { const n = e.target.closest('[data-part]')?.dataset.part; if (n && G.tgt && !G.tgt.r.gone[n]) { G.tgt.part = n; G.tgt.by = G.time; Snd.play('tap'); } });
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'j', 'k', 'l', 'e', 't'].includes(k) && (G.mode === 'fight' || G.mode === 'won')) e.preventDefault(); if (e.repeat) return; input.keys[k] = true; if (k === 'j') press('L'); if (k === 'k') press('R'); if (k === 'l') press('H'); if (k === ' ' && G.mode === 'fight') dodge(); if (k === 'e') { if (G.yard && Y.near?.bench) useBench(); else tear(); } if (k === 'p' || k === 'escape') pause(G.mode !== 'pause'); if (k === 't' && G.tgt) { const o = ['body', ...G.tgt.r.limbs].filter(n => !G.tgt.r.gone[n] && !G.tgt.r.shut(n)); G.tgt.by = G.time; G.tgt.part = o[(o.indexOf(G.tgt.part) + 1) % o.length]; Snd.play('tap'); } });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); input.keys[k] = false; if (k === 'j') release('L'); if (k === 'k') release('R'); });
  addEventListener('blur', () => { input.keys = {}; release('L'); release('R'); pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); Snd.ctx?.suspend(); } else Snd.ctx?.resume(); });
  addEventListener('contextmenu', e => e.preventDefault());
  $('start').onclick = () => { Snd.start(); toFights(); if (G.round > 1) openBench('Welcome back. Pick your arms for the next fight.'); else startFight(); };
  $('fresh').onclick = () => { Snd.start(); toFights(); Object.assign(G, { round: 1, intro: [], scrap: 0, ...freshArms(), hints: {} }); save(); startFight(); };
  $('explore').onclick = () => { Snd.start(); enterYard(); };
  $('again').onclick = () => { const e = $('again'); if (e.dataset.sure) { Snd.start(); enterYard(true); } else { e.dataset.sure = 1; e.textContent = 'Tap again to erase it'; setTimeout(() => { delete e.dataset.sure; e.textContent = 'Start over'; }, 3500); } };
  $('use').onclick = useBench; $('keepOn').onclick = keepExploring; $('doneTitle').onclick = $('toTitle').onclick = showTitle;
  $('next').onclick = () => G.yard ? leaveBench() : startFight(); $('retry').onclick = () => G.yard ? standUp(YARD.benches[Y.bench]) : startFight(); $('toBench').onclick = () => { if (G.yard) restAt(Y.bench); openBench('Patch yourself up and change your arms if you like.'); }; $('pauseBtn').onclick = () => pause(true); $('resume').onclick = () => pause(false);
  $('skip').onclick = () => { passed(G.fight); openBench('Skipped ahead, for testing.'); };
  $('toBoss').onclick = () => { if (G.yard) return yardSkip(); G.round = BOSS; G.intro = []; openBench('Skipped to the boss, for testing.'); };
  $('sound').onclick = () => { Snd.mute(Snd.on); $('sound').textContent = Snd.on ? 'Sound is on' : 'Sound is off'; };
  $('full').hidden = !document.fullscreenEnabled; $('full').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await screen.orientation?.lock?.('landscape'); } } catch (_) { } };
  $('fix').onclick = () => { for (const a of EXTRA) if (G.owned[a]) { const n = Math.min(G.scrap, Math.ceil((100 - G.cond[a]) / REPAIR)); G.scrap -= n; G.cond[a] = Math.min(100, G.cond[a] + n * REPAIR); } Snd.play('fit'); word('トンテン', boy.J.torso, '#ffc928', 1.1); wearAll(); drawBench(); save(); };
  $('untune').onclick = () => openTuning(null); $('tuning').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pickTune(b); });
  $('bench').addEventListener('click', e => { const b = e.target.closest('[data-k]'), t = e.target.closest('[data-slot]'); if (b) fit(b.dataset.s, b.dataset.k); else if (t) pickSlot(t.dataset.slot); });
  $('game').addEventListener('scroll', () => { $('game').scrollTop = $('game').scrollLeft = 0; });
  new ResizeObserver(resize).observe($('game')); $('keys').hidden = touch; $('stick').hidden = !touch;
}
function pickPart(x, y) { // a tap picks the closest limb on screen, with generous room for thumbs
  if (G.mode === 'bench') { let b = null; for (const s in SLOTS) { dotOf(s, t1); project(t1, t2); const d = Math.hypot(t2.x - x, t2.y - y); if (d < 70 && (!b || d < b.d)) b = { s, d }; } if (b) pickSlot(b.s); return; }
  if (G.mode !== 'fight') return; let b = null; for (const r of G.robots) if (r.alive && r.st !== 'drop' && (!G.yard || r.dist() < 14)) for (const n of ['body', ...r.limbs]) if (!r.gone[n] && !(r.d.limbs[n]?.last && r.shut(n))) { r.part(n, t1); project(t1, t2); let d = Math.hypot(t2.x - x, t2.y - y); if (n !== 'body') { r.d.limbs[n].lift ? r.part(n, t1) : r.J[r.d.limbs[n].mid].getWorldPosition(t1); project(t1, t2); d = Math.min(d, Math.hypot(t2.x - x, t2.y - y)); } if (d < 95 && (!b || d < b.d)) b = { r, part: n, d }; }
  if (b) { G.tgt = { r: b.r, part: b.part, by: G.time }; Snd.play('tap'); }
}

