// Heads, eyes and ears for the boy. Each function returns a group that sits on his neck joint, so (0, .25, 0) is the middle of the head.
// Everything is human-sized. His own eyes are at x .095, y .21, z .245 and his ears at x .265, y .22.
'use strict';
COL.hunter = 0x2f7d58; COL.hunterDark = 0x1d5540;
const glowMat = c => new THREE.MeshBasicMaterial({ color: c });
const bitsOf = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };
const shape = (g, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };

function humanHead(mat, B) { // hair, headband, goggles and face. B gets the face, so that he can blink
  const h = new Builder().sph(.27, COL.skin, 0, .25, 0, 0, 0, 0, 1, .95, .96).sph(.05, COL.skin, .265, .22, 0).sph(.05, COL.skin, -.265, .22, 0)
    .sph(.285, COL.hair, 0, .3, -.045, 0, 0, 0, 1.02, .96, .98);
  // spiky hair: [x, y, z, tilt x, tilt z, size]
  for (const [x, y, z, rx, rz, s] of [[0, .56, .06, .5, 0, 1], [.13, .54, .04, .3, -.6, 1], [-.13, .54, .04, .3, .6, 1], [.23, .42, -.05, -.3, -1.2, .95], [-.23, .42, -.05, -.3, 1.2, .95],
    [0, .5, -.2, -1.0, 0, 1.15], [.15, .36, -.24, -1.5, -.5, 1], [-.15, .36, -.24, -1.5, .5, 1], [0, .2, -.26, -2.0, 0, .9], [.09, .5, .2, 1.9, -.3, .62], [-.03, .51, .22, 2.1, .2, .7], [-.15, .47, .2, 2.0, .5, .6], [.19, .42, .17, 2.3, -.4, .55]])
    h.cone(.115 * s, .32 * s, COL.hair, x, y, z, rx, 0, rz);
  h.tor(.278, .022, COL.boot, 0, .39, -.02, Math.PI / 2 - .28, 0, 0);
  for (const s of [-1, 1]) h.cyl(.075, .075, .07, COL.steel, s * .09, .455, .2, 1.2, 0, 0).cyl(.055, .055, .08, COL.teal, s * .09, .458, .205, 1.2, 0, 0);
  B.open = faceTex(false); B.shut = faceTex(true);
  const face = B.face = new THREE.Mesh(new THREE.SphereGeometry(.2735, 20, 14, Math.PI * .22, Math.PI * .56, Math.PI * .34, Math.PI * .42),
    new THREE.MeshToonMaterial({ map: B.open, transparent: true, gradientMap: ramp }));
  face.position.y = .25; face.scale.set(1, .95, .96);
  return bitsOf(h.mesh(mat), face);
}
function breakerHead(mat, B) { // the Loader's cab, cut down to fit a boy. He keeps his goggles
  const b = new Builder().rb(.48, .38, .42, .085, COL.orange, 0, .27, -.01).rb(.4, .17, .06, .03, COL.black, 0, .25, .195).rb(.34, .13, .3, .045, COL.dark, 0, .075, .055).rb(.56, .15, .5, .045, COL.orangeDark, 0, .42, .015);
  for (let i = -2; i < 3; i++) b.box(.052, .1, .02, i % 2 ? COL.black : COL.yellow, i * .095, .42, .263, 0, 0, -.35);
  for (let i = -1; i < 2; i++) b.box(.05, .07, .02, COL.steel, i * .085, .075, .21);
  for (const s of [-1, 1]) b.cyl(.085, .085, .06, COL.dark, s * .255, .25, -.01, 0, 0, Math.PI / 2).cyl(.05, .05, .08, COL.steel, s * .262, .25, -.01, 0, 0, Math.PI / 2).cyl(.07, .07, .07, COL.steel, s * .09, .515, .13, 1.1, 0, 0).cyl(.05, .05, .08, COL.teal, s * .09, .518, .135, 1.1, 0, 0);
  b.cyl(.014, .014, .2, COL.steel, .19, .57, -.12).sph(.036, COL.red, .19, .68, -.12);
  const eyes = B.lamps = bitsOf(...[-1, 1].map(s => shape(new THREE.CylinderGeometry(.047, .047, .03, 16), glowMat(0xffe08a), s * .095, 0, 0, Math.PI / 2))); eyes.position.set(0, .255, .225);
  return bitsOf(b.mesh(mat, inkThin), eyes);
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
  const b = new Builder(); for (const s of [-1, 1]) b.cyl(.086, .076, .06, COL.white, s * .282, .225, 0, 0, 0, s * -Math.PI / 2).cyl(.056, .056, .07, COL.teal, s * .287, .225, 0, 0, 0, Math.PI / 2).cone(.045, .42, COL.white, s * .37, .4, -.07, -.42, 0, s * -.46).cone(.03, .27, COL.teal, s * .375, .3, -.12, -.95, 0, s * -.5);
  return bitsOf(b.mesh(mat, inkThin));
}
