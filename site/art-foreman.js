// The Foreman: a crane that walks. Its legs, boom, cable and magnet are placed every frame by giant.js.
'use strict';
const CRANE = { yellow: 0xf0ab2c, shade: 0xc9831f, navy: 0x39405a, helmet: 0xffd83f };
function makeForeman() {
  const root = new THREE.Group(), mats = { body: toonMat(), legL: toonMat(), legR: toonMat() }, hips = joint(root, 0, 3.3, 0), J = { hips }, [L1, L2] = [2.4, 2.6], PI = Math.PI, Y = CRANE.yellow;
  // the deck, with the engine behind and a railing round it
  const d = new Builder().pl(2.7, .6, 3.0, .16, Y, 0, .02, 0).pl(3.1, .2, 3.3, .08, COL.dark, 0, -.36, 0).pl(1.9, .34, 2.2, .12, COL.black, 0, -.56, 0, { low: [.8, .8] }).cyl(.95, 1.12, .32, COL.black, 0, .46, -.7).add(ringed(1.04, .07, 24), COL.steel, 0, .42, -.7, PI / 2)
    .pl(2.1, .95, .96, .14, CRANE.navy, 0, .76, -1.5).pl(2.25, .16, 1.08, .06, Y, 0, 1.28, -1.5).pl(1.7, .62, .1, .04, COL.black, 0, .74, -1.98).cyl(.3, .3, .06, COL.dark, 0, 1.38, -1.5).add(ringed(.28, .045, 16), COL.steel, 0, 1.4, -1.5, PI / 2);
  for (let i = 0; i < 5; i++) d.pl(1.56, .055, .12, .015, COL.steel, 0, .98 - i * .12, -2.02, { rx: -.5 }); for (let i = 0; i < 4; i++) d.box(.5, .02, .05, COL.steel, 0, 1.42, -1.5, 0, i * PI / 4, 0, 1, 1, 1, false); // engine grille and fan
  for (const f of [0, PI]) { d.pl(2.5, .3, .06, .02, COL.black, 0, .04, f ? -1.5 : 1.5).paint(stripes(2.4, .26, 9), Y, 0, .04, f ? -1.535 : 1.535, f); }
  for (const s of [-1, 1]) {
    for (const z of [-1.1, 1.1]) d.hub(s * 1.35, -.2, z, .42, .46, COL.black, s);
    d.rod([s * .78, 1.3, -1.62], [s * .78, 2.05, -1.62], .11, COL.steel, .11, 10).cyl(.165, .175, .5, COL.dark, s * .78, 1.66, -1.62).add(hose([[s * .78, 2.0, -1.62], [s * .78, 2.18, -1.65], [s * .84, 2.28, -1.85]], .13, 6), COL.black); for (let i = 0; i < 3; i++) d.add(ringed(.165, .02, 12, 4), COL.black, s * .78, 1.5 + i * .15, -1.62, PI / 2);
    d.add(hose([[s * .9, .7, -1.1], [s * 1.3, .86, -.7], [s * 1.36, .7, .1], [s * 1.2, .3, .6]], .07), COL.cable).add(hose([[s * .9, .5, -1.1], [s * 1.2, .62, -.6], [s * 1.24, .5, .0], [s * 1.1, .28, .5]], .05), COL.red);
    d.rod([s * 1.3, .3, 1.3], [s * 1.3, .78, 1.3], .035, COL.red, .035, 6).rod([s * 1.3, .3, .5], [s * 1.3, .78, .5], .035, COL.red, .035, 6).rod([s * 1.3, .78, 1.36], [s * 1.3, .78, .44], .035, COL.red, .035, 6); // railing
    for (const z of [-1.15, -.72, .72, 1.15]) d.bolt(s * 1.37, .2, z, .05, { rx: 0, rz: s * -PI / 2 }); d.paint(chips(2.3, .42, 9, 50 + s, .07), COL.steel, s * 1.354, .02, 0, s * PI / 2);
  }
  hips.add(d.mesh(mats.body)); for (const s of [-1, 1]) decal(hips, '解体', .9, .4, null, '#1c1a2b', {}, s * 1.36, .02, 0, s * PI / 2);
  // the cab: two lamps for eyes, a grille for a moustache and a site helmet
  J.body = joint(hips, 0, .3, 1.35);
  const c = new Builder().pl(1.8, 1.5, 1.44, .22, Y, 0, .25, .46, { low: [.84, .9] }).pl(1.54, .58, .2, .09, COL.black, 0, .5, 1.13).pl(1.66, .13, .5, .05, CRANE.shade, 0, .86, 1.05, { rx: .18 }).pl(1.5, .36, .34, .09, COL.dark, 0, -.1, 1.14, { low: [.8, .8] }).pl(.5, .5, .6, .1, COL.dark, 0, 0, -.2).pl(1.0, .24, .42, .08, CRANE.shade, 0, -.46, 1.02, { low: [.76, .7] });
  for (let i = -3; i < 4; i++) c.pl(.15, .4 - Math.abs(i) * .03, .13, .035, i % 2 ? COL.steel : COL.chrome, i * .205, -.12 - Math.abs(i) * .03, 1.35, { rz: i * .09 }); // moustache
  for (const s of [-1, 1]) c.add(ringed(.23, .05, 18), COL.steel, s * .4, .48, 1.24).cyl(.21, .21, .08, COL.dark, s * .4, .48, 1.21, PI / 2, 0, 0).pl(.5, .1, .16, .035, COL.black, s * .42, .76, 1.28, { rz: s * .2 }) // angry brows
    .pl(.12, .8, .9, .05, CRANE.shade, s * .88, .24, .42).cyl(.17, .2, .16, COL.dark, s * .98, .34, .46, 0, 0, PI / 2).add(new THREE.CylinderGeometry(.3, .1, .4, 14), COL.red, s * 1.22, .34, .46, 0, 0, s * -PI / 2).add(ringed(.3, .03, 16, 4), COL.steel, s * 1.42, .34, .46, 0, PI / 2).cyl(.22, .22, .02, COL.black, s * 1.415, .34, .46, 0, 0, PI / 2) // two loudspeakers
    .bolt(s * .78, -.2, 1.16, .04).pl(.2, .14, .1, .03, COL.amber, s * .72, -.34, 1.12);
  c.paint(chips(1.3, .3, 6, 71, .06), COL.steel, 0, .02, 1.185); J.body.add(c.mesh(mats.body));
  const eye = glowing(J.body, new Builder().add(new THREE.SphereGeometry(.19, 14, 8), 0xffffff, .4, .48, 1.27, 0, 0, 0, 1, 1, .5).add(new THREE.SphereGeometry(.19, 14, 8), 0xffffff, -.4, .48, 1.27, 0, 0, 0, 1, 1, .5).geo(), 0xfff0b0);
  J.head = joint(J.body, 0, 1.0, .5);
  const dome = new Form([[.02, 1.0, .98], [.2, .98, .95], [.42, .86, .83], [.62, .64, .62], [.76, .36, .35], [.81, .08, .08]]), k = new Builder().add(dome.geo(24), CRANE.helmet).add(new Form([[-.02, 1.02, 1.0], [0, 1.14, 1.12], [.06, 1.14, 1.12], [.1, 1.0, .98]], 1).geo(24), CRANE.helmet).pl(1.2, .08, .5, .035, CRANE.helmet, 0, .0, 1.16, { rx: .16, top: [.86, .86] }).add(dome.patch(-PI, PI, .13, .19, .012, { square: true, nu: 24 }), COL.black);
  for (const x of [-.34, 0, .34]) k.add(slab([[.82, .4], [.62, .66], [.3, .84 - Math.abs(x) * .22], [-.3, .84 - Math.abs(x) * .22], [-.62, .66], [-.82, .4], [-.7, .36], [0, .6], [.7, .36]], .11, .02), CRANE.helmet, x, 0, 0); // ridges
  k.cyl(.15, .17, .12, COL.dark, 0, .5, .86, PI / 2 - .5, 0, 0).cyl(.12, .12, .13, COL.amber, 0, .503, .868, PI / 2 - .5, 0, 0).paint(chips(1.5, .1, 6, 90, .06), COL.steel, 0, .035, 1.125); J.head.add(k.mesh(mats.body)); decal(J.head, '監督', .62, .27, '#fff7e6', '#1d7a4a', { border: true }, 0, .285, .985, 0, -.24);
  J.core = joint(J.body, 0, .2, 1.1);
  // four legs in two bones each; the front pair can be broken
  for (const [n, m] of [['FL', mats.legL], ['FR', mats.legR], ['BL', mats.body], ['BR', mats.body]]) {
    const u = new Builder().pl(.4, L1 - .2, .42, .07, COL.dark, 0, -L1 / 2, 0).pl(.6, 1.15, .64, .1, Y, 0, -L1 / 2 - .08, 0, { top: [.88, .88] }).pl(.68, .42, .72, .09, COL.dark, 0, -.36, 0).pl(.34, .74, .1, .04, CRANE.shade, 0, -L1 / 2 - .08, .33).piston([.24, -.3, -.4], [.24, -L1 + .15, -.4], .1).piston([-.24, -.3, -.4], [-.24, -L1 + .15, -.4], .1).hub(.0, -L1, 0, .37, .66, COL.black, 1).hub(.0, -L1, 0, .37, .66, COL.black, -1).paint(chips(.44, .9, 7, 20 + n.charCodeAt(1), .06), COL.steel, 0, -L1 / 2 - .08, -.312, PI);
    J['up' + n] = joint(root, 0, 3, 0, u.mesh(m));
    const l = new Builder().cyl(.17, .2, L2 - .3, COL.dark, 0, -L2 / 2, 0).pl(.52, 1.12, .56, .1, Y, 0, -.86, 0, { low: [.86, .86] }); for (const y of [-.58, -.88, -1.18]) l.pl(.535 - (-y - .5) * .05, .13, .575 - (-y - .5) * .05, .03, COL.black, 0, y, 0);
    l.pl(.36, .3, .1, .04, CRANE.shade, 0, -.36, .27).piston([.0, -.4, -.34], [0, -L2 + .25, -.2], .085).add(ringed(.2, .04, 12), COL.steel, 0, -1.55, 0, PI / 2).add(ringed(.2, .04, 12), COL.black, 0, -L2 + .42, 0, PI / 2).add(new THREE.SphereGeometry(.26, 12, 6), COL.steel, 0, -L2, 0);
    J['lo' + n] = joint(root, 0, 2, 0, l.mesh(m));
    const f = new Builder().add(new Form([[.02, .66, .66], [.06, .7, .7], [.12, .68, .68], [.2, .5, .5], [.3, .4, .4], [.34, .3, .3]], 1).geo(16), COL.dark).add(new Form([[-.0, .7, .7], [.02, .74, .74], [.1, .74, .74], [.12, .7, .7]], 1).geo(16), CRANE.shade); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; f.add(plate(.26, .15, .34, .05, { top: [.8, .8] }), COL.steel, Math.sin(a) * .72, .075, Math.cos(a) * .72, 0, a, 0); } // toes
    J['foot' + n] = joint(root, 0, 0, 0, f.mesh(m));
  }
  // the boom along +z: a real lattice, striped in red and cream
  const b = new Builder(), n = 6, at = (z, x, y) => { const w = .31 - z * .024; return [x * w, y * w, z]; };
  for (let i = 0; i < n; i++) {
    const z0 = i * 1.03 - .03, z1 = z0 + 1.03, col = i % 2 ? COL.cream : COL.red; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.rod(at(z0, x, y), at(z1, x, y), .062, col, .058, 6).rod(at(z0, x, y), at(z1, -y, x), .038, col, .038, 5); const w = .62 - z1 * .048 + .09; b.pl(w, w, .1, .03, COL.dark, 0, 0, z1);
  }
  b.pl(.8, .8, .7, .14, COL.dark, 0, 0, .05).hub(.2, 0, 0, .46, .5, COL.dark, 1).hub(-.2, 0, 0, .46, .5, COL.dark, -1).pl(.42, .5, .5, .08, COL.dark, 0, 0, 6.15).cyl(.36, .36, .14, COL.steel, 0, 0, 6.2, 0, 0, PI / 2).add(ringed(.36, .06, 18), COL.black, 0, 0, 6.2, 0, PI / 2).rod([0, .34, .3], [0, .24, 6.1], .022, COL.black, .022, 5).sph(.09, COL.red, 0, .36, 6.2); J.boom = joint(root, 0, 4, -.7, b.mesh(mats.body));
  const wire = new THREE.CylinderGeometry(.05, .05, 1, 6); wire.translate(0, -.5, 0); J.cable = joint(root, 0, 6, 3, new THREE.Mesh(wire, new THREE.MeshBasicMaterial({ color: INK })));
  const g = new Builder().add(new Form([[-.08, .9, .9], [-.04, .99, .99], [.12, .97, .97], [.24, .88, .88], [.28, .7, .7]], 1).geo(26), COL.red).add(new Form([[-.18, .8, .8], [-.16, 1.0, 1.0], [-.05, 1.0, 1.0], [-.03, .9, .9]], 1).geo(26), COL.chrome).add(ringed(.74, .075, 22), COL.copper, 0, .3, 0, PI / 2).add(ringed(.6, .06, 20), COL.copper, 0, .36, 0, PI / 2).cyl(.34, .48, .26, COL.dark, 0, .4, 0).pl(.2, .16, .2, .04, COL.steel, 0, .56, 0).add(ringed(.15, .05, 12), COL.steel, 0, .68, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; g.bolt(Math.sin(a) * .86, .24, Math.cos(a) * .86, .06, { rx: 0 }); } for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + .5; g.rod([Math.sin(a) * .8, .26, Math.cos(a) * .8], [0, .62, 0], .035, COL.black, .035, 5); } J.magnet = joint(root, 0, 3, 4, g.mesh(mats.body));
  const load = new Builder(); car(load, 0, -.7, 0, 0, 0x4f8f8b); const wreck = load.mesh(toonMat()); wreck.visible = false; // what it throws
  return { root, J, mats, eye, wreck };
}
function bake(root) { // freeze a posed model into a single mesh, cheap enough to leave standing in the background
  root.updateMatrixWorld(true); const b = new Builder(), v = new V3(), nm = new THREE.Matrix3();
  root.traverse(o => { const A = o.isMesh && o.visible && !o.material.isShaderMaterial && o.geometry.attributes; if (!A || !A.smoothN) return; nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < A.position.count; i++) { b.p.push(...v.fromBufferAttribute(A.position, i).applyMatrix4(o.matrixWorld)); b.n.push(...v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize()); b.s.push(...v.fromBufferAttribute(A.smoothN, i).applyMatrix3(nm).normalize()); b.c.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); } });
  return b.mesh(toonMat(), inkWorld);
}
