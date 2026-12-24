// Do all the parts he wears join seamlessly? node seams.js
// Below the ankle a foot may have any shape. The first 4 cm of a forearm are inside the elbow.
// Measures every arm and pair of legs in data/arms.js and data/legs.js, also those that are added later, at each joint in data/fit.js: is there
// something at every height, is it as wide as the frame says, and is his left the mirror of his right? Then: do robotic eyes and ears
// touch every robotic head, and does nothing of that head stick out through the eyes?
const run = require('./run.js');
run({ w: 400, h: 300 }, async p => {
  const bad = await p.evaluate(() => {
    const out = [], near = (a, b, by) => Math.abs(a - b) <= by, mat = toonMat();
    const slab = (m, y0, y1, s) => { // how far a mesh reaches to the inside, outside, front and back between two heights. Counts where edges cross, not only corners
      const P = m.geometry.attributes.position.array, r = [9, -9, -9, 9]; const put = (x, z) => { x *= s; r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x); r[2] = Math.max(r[2], z); r[3] = Math.min(r[3], z); };
      for (let t = 0; t < P.length; t += 9) for (let e = 0; e < 3; e++) { const a = t + e * 3, b = t + (e + 1) % 3 * 3, ya = P[a + 1], yb = P[b + 1]; if (ya >= y0 && ya <= y1) put(P[a], P[a + 2]); for (const y of [y0, y1]) if ((ya - y) * (yb - y) < 0) { const k = (y - ya) / (yb - ya); put(lerp1(P[a], P[b], k), lerp1(P[a + 2], P[b + 2], k)); } } return r;
    };
    const check = (name, build, F, upper, lower, rims) => {
      const [L, R] = [1, -1].map(s => { const g = build(mat, s); return g.arm ? [g.arm.children[0], g.fore.children[0]] : [g.leg, g.shin]; });
      for (const [i, y0, y1] of [[0, ...upper], [1, ...lower]]) for (let y = y0; y > y1; y -= .01) { const a = slab(L[i], y - .01, y, 1), b = slab(R[i], y - .01, y, -1); if (a[1] < a[0]) out.push(`${name}: nothing at ${y.toFixed(2)}`); else { if (a.some((v, k) => !near(v, b[k], .012))) out.push(`${name}: left and right differ at ${y.toFixed(2)}: ${a.map(v => v.toFixed(3))} and ${b.map(v => v.toFixed(3))}`); if (a[1] < .045 || a[2] < .045 || a[3] > -.045) out.push(`${name}: too thin at ${y.toFixed(2)}`); } }
      for (const [i, key] of rims) { const ring = F[key], ys = ring.map(r => r[0]), w = slab(L[i], Math.min(...ys), Math.max(...ys), 1), want = Math.max(...ring.map(r => r[2])); if (!near(w[2], want, .04) && w[2] < want) out.push(`${name}: ${key} is ${w[2].toFixed(3)} deep, not ${want}`); if (w[0] > -Math.max(...ring.map(r => r[1] - (r[3] || 0))) + .005) out.push(`${name}: ${key} is too narrow`); }
    };
    let n = 0; const robotic = o => Object.entries(o).filter(([, v]) => !v.starter);
    for (const [k, a] of robotic(ARMS)) { n++; check(k, a.build, FIT.arm, [.09, -.35], [-.04, -.32], [[0, 'capRim'], [0, 'upper'], [1, 'foreRim'], [1, 'wristRim']]); }
    for (const [k, l] of robotic(LEGS)) { n++; check(k, l.build, FIT.leg, [0, -.35], [-.03, -.18], [[0, 'hipRim'], [0, 'thigh'], [1, 'shinRim'], [1, 'ankleRim']]); }
    const E = FIT.head, box = (g, keep) => { const v = []; g.updateMatrixWorld(true); g.traverse(o => { if (o.isMesh && !o.material.uniforms) { const P = o.geometry.attributes.position, q = new V3(); for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (keep(q)) v.push(q.clone()); } } }); return v; };
    for (const [k, h] of robotic(HEADS)) { n++; const g = h.build(mat, {}), face = box(g, q => q.z > .09 && Math.abs(q.y - E.band.y) < .06 && Math.hypot(q.x, q.z) > E.band.r + .02 && Math.abs(q.x) > .16); if (face.length) out.push(`${k}: sticks out through robotic eyes at ${face[0].toArray().map(v => v.toFixed(2))}`); if (!box(g, q => Math.hypot(q.y - E.ear.y, q.z - E.ear.z) < E.ear.r + .01 && q.x > E.ear.x - .02).length) out.push(`${k}: nothing for the ears to sit on`); }
    for (const [k, e] of robotic(EARS)) { n++; const v = box(e.build(mat), q => Math.hypot(q.y - E.ear.y, q.z - E.ear.z) < E.ear.r + .01), x = v.map(q => Math.abs(q.x)); if (!v.length || Math.min(...x) > E.ear.x - .03) out.push(`${k}: does not reach the head`); }
    for (const [k, e] of robotic(EYES)) { n++; const v = box(e.build(mat), q => Math.abs(q.y - E.band.y) < .04 && Math.abs(q.x) > .2); if (!v.length || Math.min(...v.map(q => q.z)) > E.ear.r) out.push(`${k}: does not reach round to the ears`); }
    return [n, out];
  });
  console.log(bad[1].length ? 'FAIL\n' + bad[1].join('\n') : `ok   all ${bad[0]} robotic parts stand on the same frame`); process.exitCode = bad[1].length ? 1 : 0;
});
