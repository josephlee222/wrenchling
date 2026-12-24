// Stills of the boy by himself, close up. node boy-look.js [name] [full,face,parts,moves,moods,close,turn,card] [site] saves shots/boy-<name>-*.png
const run = require('./run.js'), name = process.argv[2] || 'now', want = (process.argv[3] || 'full,face').split(',');
const T = Math.PI, SETS = {
  full: { w: 1500, h: 760, cam: [0, 1.1, 9.4, 0, 1.0, 24.5], gap: 1.12, kids: [[.25], [.9], [1.9], [T], [-.55]] },
  face: { w: 1500, h: 700, cam: [0, 1.55, 9.4, 0, 1.45, 13], gap: .84, kids: [[0], [.6], [1.5], [3.0]] },
  parts: { w: 1500, h: 760, cam: [0, 1.1, 9.4, 0, 1.0, 24.5], gap: 1.12, kids: [[.3, 'breaker', 'breaker', 'breakerLegs'], [.3, 'swift', 'swift', 'swiftLegs', 'swiftEars'], [.3, 'volt', 'volt', 0, 0, 'voltEyes'], [.3, 'magnet', 'magnet', 0, 0, 'trackerEyes'], [.3, 'breaker', 'swift', 'swiftLegs', 0, 0, 'breakerHead']] },
  moves: { w: 1500, h: 760, cam: [0, 1.1, 9.4, 0, .95, 24.5], gap: 1.15, kids: [[.7, { pose: { torso: [.38, .1, 0], head: [-.25], armL: [.9, 0, .18], foreL: [-1.1], armR: [-.8, 0, -.18], foreR: [-1], legL: [-1.1], legR: [.8], shinL: [.3], shinR: [1.4] } }], [2.4, { pose: 'pull' }], [.9, { pose: 'hurt', mood: 'hurt' }], [1.2, { pose: 'tuck' }], [.3, { pose: 'hero', mood: 'glad' }]] },
  moods: { w: 1500, h: 480, cam: [0, 1.5, 9.4, 0, 1.42, 9], gap: .62, kids: ['calm', 'shut', 'grit', 'hurt', 'glad'].map((mood, i) => [(i - 2) * -.12, { mood }]) },
  close: { w: 1500, h: 760, cam: [0, 1.0, 9.4, 0, 1.0, 13], gap: .98, kids: [[.9, { pose: 'tuck' }], [.35, {}], [T, {}]] },
  card: { w: 860, h: 640, dpr: 2, cam: [0, 1.15, 9.4, 0, .985, 24.8], gap: 1.2, kids: [[.5, {}], [2.75, {}]] },
  turn: { w: 1500, h: 760, cam: [0, 1.1, 9.4, 0, 1.0, 24.5], gap: 1.12, kids: [[2.6, 'breaker', 'human', 'breakerLegs'], [T, 'swift', 'swift', 'swiftLegs', 'swiftEars'], [2.2, 'volt', 'volt', 0, 0, 'voltEyes'], [-2.3, 'magnet', 'magnet', 0, 0, 'trackerEyes'], [T, 'breaker', 'swift', 'swiftLegs', 0, 0, 'breakerHead']] }
};
(async () => {
  for (const k of want) await run({ w: SETS[k].w, h: SETS[k].h, dpr: SETS[k].dpr, site: process.argv[4] }, async (p, go, shot) => {
    await p.evaluate(s => {
      const c = document.createElement('style'); c.textContent = '#title,#hud,#dark,#banner,#words,#hint{display:none!important}'; document.head.append(c);
      updateCamera = () => { camera.clearViewOffset(); camera.fov = s.cam[5]; camera.updateProjectionMatrix(); camera.position.set(3 + s.cam[0], s.cam[1], s.cam[2]); camera.lookAt(3 + s.cam[3], s.cam[4], 4.6); };
      for (const r of G.robots) r.root.visible = false; boy.root.visible = false; scarves.forEach(s => s.mesh.visible = false);
      s.kids.forEach(([turn, R, L, legs, ears, eyes, head], i) => { const b = makeBoy(), o = R?.pose || R?.mood ? R : {}; if (typeof R === 'object') R = 0; for (const [n, v] of Object.entries({ R, L, legs, ears, eyes, head })) if (v) b.wear(n, v); b.root.position.set(3 + (i - (s.kids.length - 1) / 2) * s.gap, .1, 4.6); b.root.rotation.y = turn; for (const [j, v] of Object.entries((typeof o.pose === 'string' ? POSE[o.pose] : o.pose) || { armL: [0, 0, .16], armR: [0, 0, -.16] })) if (j !== 'hipY') b.J[j].rotation.set(v[0] || 0, v[1] || 0, v[2] || 0); if (o.mood) b.look?.(o.mood); scene.add(b.root); });
    }, SETS[k]);
    await go(.05); await shot(`boy-${name}-${k}`);
  });
})();
