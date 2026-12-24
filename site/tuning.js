// Upgrades at work: a part as it is after tuning, and what a torn part comes with. The upgrades themselves are in data/tuning.js.
'use strict';
function alter(o, [n, ...rest], how, amount) { // a copy of o with one thing changed. Everything else is shared, so the lists in data/ never change
  if (o === undefined || o === null) return o; if (n === '*') return o.map((_, i) => i).reduce((c, i) => alter(c, [i, ...rest], how, amount), o);
  const i = n === 'last' ? o.length - 1 : n, c = Array.isArray(o) ? [...o] : { ...o }; if (rest.length) { if (c[i] === undefined) return o; c[i] = alter(c[i], rest, how, amount); return c; }
  if (how === 'drop') c.splice(i, 1); else if (how === '=') c[i] = amount; else if (how === '+') c[i] = (c[i] || 0) + amount; else if (c[i] === undefined) return o; else c[i] *= amount; return c;
}
const picked = k => (G.tune[k] || []).map((id, i) => TUNING[k][i][id]); // the upgrades bought for a part
const built = {}; // each part as it was last worked out
function tuned(k) { // a part with its trait and upgrades worked in. Without any it is simply the entry from data/
  const t = G.tune[k], q = G.trait[k]; if (!t?.length && !q) return PARTS[k]; const b = built[k]; if (b && b.t === t && b.q === q) return b.part;
  const p = PARTS[k], set = p.use?.move || p.moves; let part = set ? { ...p, hits: MOVES[set] } : p; for (const u of [TRAITS[q], ...picked(k)]) for (const [what, how, amount] of u?.change || []) part = alter(part, what.split('.'), how, amount);
  built[k] = { t, q, part }; return part;
}
const hitsOf = (kind, k) => kind !== 'broken' && tuned(k).hits || MOVES[kind]; // the steps of an attack, as this part does them

// ---------- tuning with scrap ----------
function tune(k, i, id) { // buy, swap or undo one step. Returns what to say if it can't be done
  const now = G.tune[k] || [], had = now[i]; if (i > now.length) return 'Pick one of the first two before these.';
  if (had === id) { for (let j = i; j < now.length; j++) G.scrap += TUNE_COST[j]; G.tune[k] = now.slice(0, i); return ''; } // undo, with everything built on top of it
  if (!had) { if (G.scrap < TUNE_COST[i]) return `You need ${TUNE_COST[i] - G.scrap} more scrap for that.`; G.scrap -= TUNE_COST[i]; } // swapping one for the other is free
  G.tune[k] = Object.assign([...now], { [i]: id }); G.hints.tuned = 1; return '';
}

// ---------- parts that differ ----------
const traitsFor = k => Object.keys(TRAITS).filter(t => TRAITS[t].on.includes(SLOT_OF[k].noun) && PARTS[k].power >= (TRAITS[t].power || 0));
const cleanTear = (r, part) => r.st === 'frozen' || r.clean > G.time || P.sharp > G.time || !!r.d.limbs[part].last;
function takePart(k, clean, more = '') { // a part comes off in one piece. Returns what to tell the player
  const A = PARTS[k], S = SLOT_OF[k], q = clean && traitsFor(k).filter(t => t !== G.trait[k] && t !== G.rival[k]), t = q?.length ? q[Math.floor(Math.random() * q.length)] : null, T = TRAITS[t], it = `${A.name} ${S.noun}`;
  if (!G.owned[k]) { G.owned[k] = true; G.got.push(k); if (t) G.trait[k] = t; return t ? `Clean tear! You got the ${it}. Bonus: ${T.name}. ${T.text}` : `You got the ${it}!${more}`; }
  if (!t) { G.scrap += A.spare; return `${S.many ? 'Spare' : 'A spare'} ${A.name} ${S.one}. Stripped for ${A.spare} scrap.`; }
  G.scrap += G.trait[k] && !G.rival[k] ? 0 : A.spare; // the copy that has to go
  if (G.trait[k]) { G.rival[k] = t; return `Clean tear! Bonus: ${T.name}. Choose which ${it} to keep at a workbench.`; }
  G.trait[k] = t; G.cond[k] = 100; return `Clean tear! Bonus: ${T.name}. ${T.text} The plain one is now ${A.spare} scrap.`;
}
const lower = t => t[0].toLowerCase() + t.slice(1);
function keep(k, fresh) { if (!G.rival[k]) return; if (fresh) { G.trait[k] = G.rival[k]; G.cond[k] = 100; } delete G.rival[k]; G.scrap += PARTS[k].spare; } // of two copies, one stays and the other becomes scrap
