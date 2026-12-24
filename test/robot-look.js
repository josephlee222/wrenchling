// Stills of every robot by itself, from the front, the side and the back. node robot-look.js [name] [loader,courier,welder,foreman,heads,card] [site]
const run = require('./run.js'), name = process.argv[2] || 'now', want = (process.argv[3] || 'loader,courier,welder').split(','), site = process.argv[4], T = Math.PI;
const SETS = {
  loader: { w: 1500, h: 760, cam: [2.0, 14, 1.72, 22], gap: 4.3, kids: [['loader', .5], ['loader', 1.7], ['loader', T - .35]] },
  courier: { w: 1500, h: 760, cam: [1.5, 9, 1.18, 21], gap: 2.6, kids: [['courier', .5], ['courier', 1.7], ['courier', T - .45]] },
  welder: { w: 1500, h: 760, cam: [1.6, 11, 1.22, 19], gap: 3.1, kids: [['welder', .5], ['welder', 1.7], ['welder', T - .45]] },
  heads: { w: 1500, h: 560, cam: [2.2, 7, 2.0, 24], gap: 2.6, kids: [['loader', .35, -1.4], ['courier', .35, .25], ['welder', .35, .25]] },
  card: { w: 860, h: 470, dpr: 2, z: -3, cam: [2.3, 12, 1.72, 26], kids: [['loader', .36], ['courier', .2], ['welder', -.45]], at: [-2.55, .75, 3.35] }
};
(async () => {
  for (const k of want) if (k === 'foreman') await run({ w: 860, h: 640, dpr: 2, site }, async (p, go, shot) => {
    await p.addStyleTag({ content: '#hud,#banner,#words,#hint,#lines,#flash{display:none!important}' }); await p.evaluate(() => { G.hints = { move: 1, aim: 1, 'met-foreman': 1 }; G.round = BOSS; startFight(); const r = G.robots[0]; P.inv = 99; r.wait = 0; r.st = 'idle'; r.x = 0; r.z = -4; r.y = 0; r.yaw = 0; r.t = 0; r.cool = 99; r.px = r.x; r.pz = r.z; for (const f of r.feet) { r.spot(f.home[0], f.home[1], f.p); f.t = 1; } P.p.set(0, 0, 5); }); await go(.5);
    for (const [n, x, y, z, lx, ly, lz] of [['front', 6.5, 3.2, 9.5, .2, 3.2, -2], ['face', 2.2, 4.2, 5.5, 0, 4.4, -2], ['back', -8, 5.5, -14, 0, 3.4, -3]]) { await p.evaluate(v => { boy.root.visible = false; scarves.forEach(s => s.mesh.visible = false); camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); }, [x, y, z, lx, ly, lz]); await shot(`robot-${name}-foreman-${n}`); }
  });
  else await run({ w: SETS[k].w, h: SETS[k].h, dpr: SETS[k].dpr, site }, async (p, go, shot) => {
    await p.addStyleTag({ content: '#title,#hud,#dark,#banner,#words,#hint{display:none!important}' });
    await p.evaluate(s => {
      updateCamera = () => { camera.clearViewOffset(); camera.fov = s.cam[3]; camera.updateProjectionMatrix(); const z = s.z ?? 2; camera.position.set(1, s.cam[0], z + s.cam[1]); camera.lookAt(1, s.cam[2], z); };
      for (const r of G.robots) r.root.visible = false; boy.root.visible = false; scarves.forEach(s => s.mesh.visible = false);
      s.kids.forEach(([t, turn, up], i) => { const m = ROBOTS[t].build(0); for (const [j, v] of Object.entries(ROBOTS[t].poses.idle)) if (m.J[j]) m.J[j].rotation.set(v[0] || 0, v[1] || 0, v[2] || 0); m.root.position.set(1 + (s.at ? s.at[i] : (i - (s.kids.length - 1) / 2) * s.gap), (up || 0) + .02, s.z ?? 2); m.root.rotation.y = turn; scene.add(m.root); });
    }, SETS[k]);
    await go(.05); await shot(`robot-${name}-${k}`);
  });
})();
