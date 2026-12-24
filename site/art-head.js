// Robotic heads, eyes and ears for the boy. Each function returns a group that sits on his neck joint, so (0, .25, 0) is the middle of the head.
// Everything is human-sized. His own eyes are at x .095, y .21, z .245 and his ears at x .265, y .22.
'use strict';
COL.hunter = 0x2f7d58; COL.hunterDark = 0x1d5540;
const glowMat = c => new THREE.MeshBasicMaterial({ color: c });
const bitsOf = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };
const shape = (g, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };

function breakerHead(mat, B) { // the Loader's head, cut down to fit a boy. He keeps his goggles
  const b = new Builder().pl(.47, .33, .42, .06, COL.orange, 0, .27, -.015, { top: [.94, .92], low: [.92, .94] }).pl(.41, .15, .06, .025, COL.black, 0, .25, .2).pl(.35, .13, .31, .035, COL.dark, 0, .075, .055, { low: [.84, .9] }).pl(.56, .12, .27, .03, COL.orangeDark, 0, .405, .13, { rx: .1 }).paint(stripes(.5, .08, 6), COL.yellow, 0, .402, .2715, 0, .1).cyl(.075, .085, .08, COL.black, 0, .0, 0);
  for (let i = -2; i < 3; i++) b.pl(.044, .075, .03, .009, COL.steel, i * .062, .078, .215);
  for (const s of [-1, 1]) b.hub(s * .25, .25, -.02, .078, .065, COL.dark, s).cyl(.066, .066, .07, COL.steel, s * .09, .47, .06, 1.1, 0, 0).cyl(.048, .048, .08, COL.lens, s * .09, .473, .065, 1.1, 0, 0).bolt(s * .2, .443, -.1, .018, { rx: 0 }).pl(.04, .13, .1, .012, COL.orangeLite, s * .225, .33, -.13);
  b.rod([.19, .42, -.13], [.19, .66, -.15], .012, COL.steel, .009, 6).sph(.034, COL.red, .19, .68, -.15).pl(.3, .2, .05, .02, COL.dark, 0, .24, -.225).paint(chips(.4, .22, 6, 78, .022), COL.steel, 0, .3, -.2165, Math.PI); for (let i = 0; i < 3; i++) b.pl(.24, .018, .03, .005, COL.steel, 0, .3 - i * .055, -.25);
  const eyes = B.lamps = bitsOf(...[-1, 1].map(s => shape(new THREE.CylinderGeometry(.047, .047, .03, 16), glowMat(0xffe08a), s * .095, 0, 0, Math.PI / 2))); eyes.position.set(0, .255, .23);
  for (const s of [-1, 1]) b.add(ringed(.054, .01, 14, 4), COL.steel, s * .095, .255, .234); return bitsOf(b.mesh(mat, inkThin), eyes);
}

const ringOf = (n, wide, r, f) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * wide; f(Math.sin(a) * r, Math.cos(a) * r, a); } }; // pieces side by side round the front of his head
function voltEyes(mat) { // one wide visor, like the Welder's mask
  const b = new Builder(), lit = []; ringOf(7, 2.5, .262, (x, z, a) => b.rb(.13, .15, .05, .018, COL.dark, x, .215, z, 0, a, 0)); ringOf(5, 1.35, .283, (x, z, a) => lit.push(shape(new THREE.BoxGeometry(.105, .062, .03), glowMat(0xfff38a), x, .215, z, 0, a, 0)));
  for (const s of [-1, 1]) b.cyl(.052, .052, .06, COL.volt, s * .255, .225, .07, 0, 0, Math.PI / 2).tor(.03, .011, COL.copper, s * .262, .29, .06, 0, Math.PI / 2, 0); b.rb(.17, .04, .06, .014, COL.volt, 0, .3, .255, -.2);
  return bitsOf(b.mesh(mat, inkThin), ...lit);
}
function trackerEyes(mat) { // two dark green lenses. His left one is longer, and turns as it aims
  const b = new Builder().rb(.13, .035, .05, .012, COL.black, 0, .222, .255), lit = [];
  for (const [s, l, r] of [[-1, .07, .062], [1, .13, .07]]) { const x = s * .095; b.cyl(r, r * .94, l, COL.hunter, x, .212, .235 + l / 2, Math.PI / 2, 0, 0).cyl(r * 1.14, r * 1.14, .026, COL.hunterDark, x, .212, .235 + l, Math.PI / 2, 0, 0).cyl(r * 1.1, r * 1.1, .03, COL.black, x, .212, .245, Math.PI / 2, 0, 0); lit.push(shape(new THREE.CylinderGeometry(r * .74, r * .74, .012, 16), glowMat(s > 0 ? 0xb6ffca : 0x7ff0a8), x, .212, .25 + l, Math.PI / 2)); if (s > 0) lit.push(shape(new THREE.TorusGeometry(r * .4, .006, 6, 14), glowMat(COL.hunterDark), x, .212, .258 + l), shape(new THREE.CylinderGeometry(.009, .009, .014, 8), glowMat(COL.red), x, .212, .254 + l, Math.PI / 2)); }
  b.box(.012, .012, .1, COL.steel, .165, .262, .3).sph(.016, COL.red, .165, .262, .355);
  return bitsOf(b.mesh(mat, inkThin), ...lit);
}
function swiftEars(mat) { // the fins from the Courier's helmet
  const b = new Builder(); for (const s of [-1, 1]) swiftFin(b, s, .282, .225, 0, { out: .42, k: .84 }); return bitsOf(b.mesh(mat, inkThin));
}
