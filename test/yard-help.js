// Walking, fighting and changing parts in the scrapyard, for the tests that play through it. Runs inside the page.
const HELP = `
  self.S = { errors: [] };
  self.steer = (x, z) => { const l = Math.hypot(x, z) || 1, c = Math.cos(G.cam.yaw), s = Math.sin(G.cam.yaw); x /= l; z /= l; input.x = x * c - z * s; input.y = x * s + z * c; };
  self.check = () => { if (!Y.on && P.p.y < .1 && P.act?.kind !== 'climb') { const g = walkGap(P.p.x, P.p.z); if (g > .1) S.errors.push('outside by ' + g.toFixed(2) + ' at ' + P.p.x.toFixed(1) + ',' + P.p.z.toFixed(1)); } if (![P.p.x, P.p.y, P.p.z, camera.position.x].every(isFinite)) S.errors.push('not a number'); };
  self.walk = (x, z, max = 14, near = .5) => { let t = 0; for (; t < max * 60; t++) { const dx = x - P.p.x, dz = z - P.p.z; if (Math.hypot(dx, dz) < near) break; steer(dx, dz); step(1 / 60); check(); } input.x = input.y = 0; return t < max * 60; };
  self.tour = l => l.every(([x, z]) => walk(x, z) || (S.errors.push('stuck at ' + P.p.x.toFixed(1) + ',' + P.p.z.toFixed(1) + ' on the way to ' + x + ',' + z), false));
  self.rest = s => { for (let i = 0; i < s * 60; i++) { step(1 / 60); check(); } };
  self.hitIt = (arm, max = 6) => { let n = 0; for (; n < max * 60; n++) { const T = thingNear(4); if (G.arms[arm] === 'breaker') { if (P.act?.kind === 'charge') { if (P.act.t > .62) release(arm); } else if (!P.act) press(arm); } else if (!P.held[arm]) press(arm); step(1 / 60); check(); if (n > 20 && !T && !P.act) break; } release(arm); rest(1.4); };
  self.fight = (f, id, max = 90) => { const F = new Function('i', f); let i = 0, ko = 0; for (; i < max * 60 && !(Y.live[id] === undefined || Y.live[id].over !== undefined); i++) { if (G.mode === 'down') { S.kos = (S.kos || 0) + 1; return 'knocked out'; } const T = G.tgt; if (T && !T.r.d.giant && T.part === 'body') { const n = T.r.arms.find(n => !T.r.gone[n] && !T.r.loose[n]); if (n && !G.owned[T.r.d.limbs[n].drop]) T.part = n; } F(i); step(1 / 60); check(); } input.x = input.y = 0; release('L'); release('R'); const lost = Y.live[id] && Y.live[id].over === undefined; rest(3.5); return lost ? 'still going' : (i / 60).toFixed(0) + ' s, health ' + Math.round(P.hp); };
  self.mend = () => { rest(.3); if (!Y.near?.bench) return; $('use').click(); $('fix').click(); $('next').click(); rest(.2); }; // what a person would do after a knock-out
  self.dress = (...l) => { if (!Y.near?.bench) { S.errors.push('no workbench here'); return; } $('use').click(); if (G.mode !== 'bench') S.errors.push('bench did not open'); for (const [s, k] of l) { $('slot' + s).click(); $('o' + s + k).click(); if (wornAt(s) !== k) S.errors.push('could not wear ' + k); } $('next').click(); rest(.3); };
`;
module.exports = HELP;
