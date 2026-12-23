// stills of the Foreman: standing, each attack, a broken leg, down for good, and beaten
const run = require('./run'); const only = process.argv.slice(2); (async () => { await run({ w: 860, h: 480, dpr: 2 }, async (p, go, shot) => {
  await p.addStyleTag({ content: '#hud,#banner,#words,#hint,#lines,#flash{display:none!important}' });
  await p.evaluate(() => { G.hints = { move: 1, aim: 1, 'met-foreman': 1 }; G.round = BOSS; startFight(); });
  const still = async (n, st, atk, side, t, px, pz, o = {}) => { if (only.length && !only.includes(n)) return;
    await p.evaluate(([st, atk, side, px, pz, o]) => { const r = G.robots[0]; startFight(); P.inv = 99; r.wait = 0; r.st = 'idle'; r.x = 0; r.z = -4; r.y = 0; r.yaw = 0; r.t = 0; r.cool = 99; r.px = r.x; r.pz = r.z; for (const f of r.feet) { r.spot(f.home[0], f.home[1], f.p); f.t = 1; } P.p.set(px, 0, pz); P.yaw = Math.PI; if (o.broken) for (const l of o.broken) r.buckle(l); G.stop = 0; }, [st, atk, side, px, pz, o]);
    if (o.broken) await go(o.wait ?? 3); if (atk) await p.evaluate(([atk, side]) => { const r = G.robots[0]; r.start(atk, side); }, [atk, side]); await go(t); if (o.then) { await p.evaluate(o.then); await go(o.after || .5); }
    await p.evaluate(o => { const r = G.robots[0]; camera.position.set(o.x ?? 9, o.y ?? 4.5, o.z ?? 9); camera.lookAt(o.lx ?? r.x, o.ly ?? 2.4, o.lz ?? r.z + 1); }, o); await shot('f-' + n); console.log(n, await p.evaluate(() => { const r = G.robots[0]; return r.st + ' ' + r.t.toFixed(2) + ' phase ' + r.phase + ' hook ' + r.hook.map(v => v.toFixed(1)); })); };
  await still('idle', 'idle', null, 'L', .5, 0, 5); await still('front', 'idle', null, 'L', .5, 3, 5, { x: 0, y: 2.2, z: 7 }); await still('back', 'idle', null, 'L', .5, 3, 5, { x: -7, y: 5, z: -13 });
  await still('toss1', 'windup', 'toss', 'L', 1.1, 1, 6); await still('toss2', 'windup', 'toss', 'L', 1.8, 1, 6, { x: 12 });
  await still('stomp1', 'windup', 'stomp', 'L', .7, 1, 0); await still('stomp2', 'windup', 'stomp', 'L', 1.4, 1, 0);
  await still('sweep1', 'windup', 'sweep', 'L', 1.0, 0, 2); await still('sweep2', 'windup', 'sweep', 'L', 1.33, 0, 2);
  await still('down', 'idle', null, 'L', 0, 0, 3, { broken: ['legL'], wait: 2 }); await still('three', 'idle', null, 'L', 0, 0, 5, { broken: ['legL'], wait: 9.5 });
  await still('slam1', 'windup', 'slam', 'L', 1.7, 0, 1.5, { broken: ['legL'], wait: 9.5 }); await still('slam2', 'windup', 'slam', 'L', 2.3, 0, 1.5, { broken: ['legL'], wait: 9.5 });
  await still('fallen', 'idle', null, 'L', 0, 0, 3, { broken: ['legL', 'legR'], wait: 3 }); await still('spin1', 'windup', 'spin', 'L', 1.1, 0, 0, { broken: ['legL', 'legR'], wait: 3 }); await still('spin2', 'windup', 'spin', 'L', 1.5, 0, 0, { broken: ['legL', 'legR'], wait: 3 });
  await still('beaten', 'idle', null, 'L', 0, 0, 3, { broken: ['legL', 'legR'], wait: 3, then: 'G.robots[0].beat()', after: 1.5 });
}); })();
