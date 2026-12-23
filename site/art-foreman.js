// The Foreman: a crane that walks. Its legs, boom, cable and magnet are placed every frame by giant.js.
'use strict';
const CRANE = { yellow: 0xf0ab2c, shade: 0xc9831f, navy: 0x39405a, helmet: 0xffd83f };
function makeForeman() {
  const root = new THREE.Group(), mats = { body: toonMat(), legL: toonMat(), legR: toonMat() }, hips = joint(root, 0, 3.3, 0), J = { hips }, [L1, L2] = [2.4, 2.6];
  // the deck, with the engine behind
  const d = new Builder().rb(2.9, .66, 3.1, .18, CRANE.yellow, 0, 0, 0).rb(3.1, .24, 3.3, .1, COL.dark, 0, -.36, 0).cyl(.95, 1.1, .4, COL.black, 0, .5, -.7)
    .rb(2.2, 1.0, 1.0, .18, CRANE.navy, 0, .75, -1.45).rb(2.3, .22, 1.1, .08, CRANE.yellow, 0, 1.28, -1.45).cyl(.14, .14, 1.1, COL.steel, .75, 1.7, -1.6).cyl(.14, .14, 1.1, COL.steel, -.75, 1.7, -1.6).cyl(.18, .18, .14, COL.black, .75, 2.25, -1.6).cyl(.18, .18, .14, COL.black, -.75, 2.25, -1.6);
  for (let i = -3; i < 4; i++) d.box(.2, .3, .06, COL.black, i * .42, 0, 1.55, 0, 0, .45).box(.2, .3, .06, COL.black, i * .42, 0, -1.55, 0, 0, .45);
  for (const s of [-1, 1]) for (const z of [-1.1, 1.1]) d.cyl(.42, .42, .5, COL.black, s * 1.35, -.2, z, 0, 0, Math.PI / 2);
  hips.add(d.mesh(mats.body)); for (const s of [-1, 1]) { const l = sign('解体', 1.1, .5, null, '#1c1a2b'); l.position.set(s * 1.456, .02, 0); l.rotation.y = s * Math.PI / 2; hips.add(l); }
  // the cab: two lamps for eyes, a grille for a moustache and a site helmet
  J.body = joint(hips, 0, .3, 1.35);
  const c = new Builder().rb(1.8, 1.55, 1.5, .24, CRANE.yellow, 0, .25, .5).rb(1.5, .62, .24, .1, COL.black, 0, .48, 1.2).rb(1.62, .34, .3, .1, COL.dark, 0, -.14, 1.2).rb(.5, .5, .6, .1, COL.dark, 0, 0, -.2).rb(1.2, .16, .2, .05, CRANE.shade, 0, -.44, 1.22);
  for (let i = -3; i < 4; i++) c.rb(.13, .3, .12, .03, COL.steel, i * .21, -.14, 1.36, 0, 0, i * .06);
  for (const s of [-1, 1]) c.cyl(.2, .2, .2, COL.dark, s * .98, .3, .5, 0, 0, Math.PI / 2).cone(.2, .34, COL.steel, s * 1.18, .3, .5, 0, 0, s * Math.PI / 2 + Math.PI);
  J.body.add(c.mesh(mats.body));
  const eye = new THREE.Mesh(new Builder().sph(.2, 0xffffff, .4, .48, 1.3, 0, 0, 0, 1, 1, .5).sph(.2, 0xffffff, -.4, .48, 1.3, 0, 0, 0, 1, 1, .5).geo(), new THREE.MeshBasicMaterial({ color: 0xfff0b0 })); J.body.add(eye);
  J.head = joint(J.body, 0, 1.0, .5);
  const dome = new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  J.head.add(new Builder().add(dome, CRANE.helmet, 0, .06, 0, 0, 0, 0, 1.02, .78, 1.0).cyl(1.1, 1.12, .1, CRANE.helmet, 0, .05, 0).rb(1.3, .1, .6, .05, CRANE.helmet, 0, .03, .95, .12).rb(.18, .16, 1.7, .06, CRANE.helmet, 0, .78, 0).mesh(mats.body));
  const badge = sign('監督', .8, .38, '#fff7e6', '#1d7a4a', { border: true }); badge.position.set(0, .34, .96); badge.rotation.x = -.42; J.head.add(badge);
  J.core = joint(J.body, 0, .2, 1.1);
  // four legs in two bones each; the front pair can be broken
  for (const [n, m] of [['FL', mats.legL], ['FR', mats.legR], ['BL', mats.body], ['BR', mats.body]]) {
    J['up' + n] = joint(root, 0, 3, 0, new Builder().rb(.56, L1 - .3, .6, .12, CRANE.yellow, 0, -L1 / 2, 0).rb(.62, .5, .66, .08, COL.dark, 0, -.35, 0).cyl(.1, .1, L1 - .7, COL.steel, .2, -L1 / 2, -.38).cyl(.36, .36, .7, COL.black, 0, -L1, 0, 0, 0, Math.PI / 2).mesh(m));
    J['lo' + n] = joint(root, 0, 2, 0, new Builder().rb(.4, L2 - .3, .44, .1, COL.dark, 0, -L2 / 2, 0).rb(.52, 1.1, .56, .1, CRANE.yellow, 0, -.85, 0).box(.54, .13, .58, COL.black, 0, -.6, 0).box(.54, .13, .58, COL.black, 0, -.9, 0).box(.54, .13, .58, COL.black, 0, -1.2, 0).sph(.27, COL.steel, 0, -L2, 0).mesh(m));
    J['foot' + n] = joint(root, 0, 0, 0, new Builder().cyl(.42, .66, .3, COL.dark, 0, .15, 0).cyl(.7, .74, .12, CRANE.shade, 0, .06, 0).mesh(m));
  }
  // boom along +z, striped like a real one
  const b = new Builder(); for (let i = 0; i < 6; i++) { const w = .6 - i * .055; b.rb(w, w, 1.06, .06, i % 2 ? COL.cream : COL.red, 0, 0, .5 + i * 1.03); }
  b.cyl(.34, .34, .3, COL.black, 0, 0, 6.2, 0, 0, Math.PI / 2).cyl(.45, .45, .9, COL.dark, 0, 0, 0, 0, 0, Math.PI / 2); J.boom = joint(root, 0, 4, -.7, b.mesh(mats.body));
  const wire = new THREE.CylinderGeometry(.05, .05, 1, 6); wire.translate(0, -.5, 0); J.cable = joint(root, 0, 6, 3, new THREE.Mesh(wire, new THREE.MeshBasicMaterial({ color: INK })));
  J.magnet = joint(root, 0, 3, 4, new Builder().cyl(.92, .98, .34, COL.red, 0, .1, 0).cyl(1.0, 1.0, .12, COL.steel, 0, -.1, 0).tor(.78, .08, COL.copper, 0, .3, 0, Math.PI / 2).cyl(.36, .5, .26, COL.dark, 0, .38, 0).tor(.15, .05, COL.steel, 0, .6, 0).mesh(mats.body));
  const load = new Builder(); car(load, 0, -.7, 0, 0, 0x4f8f8b); const wreck = load.mesh(toonMat()); wreck.visible = false; // what it throws
  return { root, J, mats, eye, wreck };
}
function bake(root) { // freeze a posed model into a single mesh, cheap enough to leave standing in the background
  root.updateMatrixWorld(true); const b = new Builder(), v = new V3(), nm = new THREE.Matrix3();
  root.traverse(o => { const A = o.isMesh && o.visible && !o.material.isShaderMaterial && o.geometry.attributes; if (!A || !A.smoothN) return; nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < A.position.count; i++) { b.p.push(...v.fromBufferAttribute(A.position, i).applyMatrix4(o.matrixWorld)); b.n.push(...v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize()); b.s.push(...v.fromBufferAttribute(A.smoothN, i).applyMatrix3(nm).normalize()); b.c.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); } });
  return b.mesh(toonMat(), inkWorld);
}
