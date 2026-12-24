// The Loader, the Courier and the Welder. The Foreman is in art-foreman.js, and their arms and legs in art-parts.js.
// Each returns { root, J, mats, eye }. J: the joints named in data/robots.js, mats: one material for each part that can flash when it is hit.
// Joints must stay where they are: aiming, tearing and every pose depend on them.
'use strict';
const bodyOf = (y, ...names) => { const root = new THREE.Group(), mats = {}; for (const n of ['body', 'head', 'armL', 'armR', ...names]) mats[n] = toonMat(); const hips = joint(root, 0, y, 0); return { root, mats, hips, J: { hips } }; };
const decal = (to, text, w, h, bg, fg, o, x, y, z, ry = 0, rx = 0) => { const m = sign(text, w, h, bg, fg, o); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); to.add(m); return m; };
const glowing = (to, geo, color) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color })); to.add(m); return m; };
const armsOn = (m, make, x, y, k) => { for (const [n, s] of [['L', 1], ['R', -1]]) { const a = make(m.mats['arm' + n], s); a.arm.position.set(s * x, y, 0); a.arm.scale.setScalar(k); m.J.body.add(a.arm); m.J['arm' + n] = a.arm; m.J['fore' + n] = a.fore; m.J['tip' + n] = a.tip; } };

// ---------- the Loader ----------
function loaderHead(b) { // orange, like the arms and legs, because this is the part he can wear
  b.pl(.86, .4, .68, .09, COL.orange, 0, .21, -.02, { top: [.92, .9] }).pl(.98, .15, .34, .05, COL.orangeDark, 0, .4, .2, { rx: .1 }).pl(.74, .23, .12, .05, COL.black, 0, .2, .32).pl(.62, .17, .5, .05, COL.dark, 0, -.03, .06, { low: [.84, .9] })
    .paint(stripes(.86, .1, 6), COL.yellow, 0, .395, .378, 0, .1).add(ringed(.15, .03, 16), COL.steel, 0, .2, .385).cyl(.13, .13, .05, COL.dark, 0, .2, .37, Math.PI / 2, 0, 0);
  for (let i = -2; i < 3; i++) b.pl(.075, .12, .05, .015, COL.steel, i * .11, -.03, .31);
  for (const s of [-1, 1]) b.hub(s * .44, .19, -.04, .13, .1, COL.dark, s).pl(.1, .1, .08, .02, COL.amber, s * .33, .4, .36, { rx: .1 }).bolt(s * .4, .5, -.1, .03, { rx: 0 });
  return b.rod([.34, .38, -.2], [.34, .8, -.24], .022, COL.steel, .016, 6).add(ringed(.03, .012, 8, 4), COL.steel, .34, .56, -.22, Math.PI / 2).sph(.062, COL.red, .34, .83, -.24).paint(chips(.7, .3, 7, 77, .05), COL.steel, 0, .21, -.352, Math.PI);
}
function makeLoader(num) {
  const m = bodyOf(1.12, 'leg'), { hips, mats, J } = m, h = new Builder(), b = new Builder();
  hips.add(h.pl(1.06, .34, .82, .1, COL.dark, 0, 0, 0).cyl(.3, .36, .3, COL.black, 0, .24, 0).add(ringed(.34, .04, 16), COL.steel, 0, .2, 0, Math.PI / 2).pl(.4, .36, .2, .06, COL.loaderDark, 0, -.06, .4, { low: [.7, .8] }).hub(.55, -.05, 0, .2, .14, COL.black, 1).hub(-.55, -.05, 0, .2, .14, COL.black, -1).mesh(mats.body));
  J.body = joint(hips, 0, .3, 0);
  // the hull: wide at the shoulders and narrow at the waist, with a chest plate, a grille and warning tape
  b.pl(1.9, 1.3, 1.3, .18, COL.loader, 0, .82, -.02, { low: [.8, .82] }).pl(1.56, .24, 1.2, .06, COL.black, 0, .12, 0); for (const f of [0, Math.PI]) b.paint(stripes(1.4, .15, 8), COL.yellow, 0, .12, f ? -.604 : .604, f);
  b.pl(1.66, .66, .34, .1, COL.loaderLite, 0, 1.12, .6, { low: [.9, 1] }).pl(1.5, .1, .4, .04, COL.loaderDark, 0, .76, .58).pl(1.12, .46, .24, .07, COL.dark, 0, .47, .54, { low: [.9, .9] });
  for (let i = 0; i < 4; i++) b.pl(.96 - i * .02, .045, .1, .015, COL.steel, 0, .62 - i * .1, .66, { rx: .5 });
  for (const s of [-1, 1]) b.cyl(.13, .15, .12, COL.dark, s * .7, .46, .56, Math.PI / 2, 0, 0).cyl(.095, .095, .13, COL.amber, s * .7, .46, .575, Math.PI / 2, 0, 0).add(ringed(.11, .02, 14, 4), COL.steel, s * .7, .46, .625) // lamps
    .bolt(s * .72, 1.34, .77, .045).bolt(s * .68, .9, .77, .045).pl(.3, .82, .94, .1, COL.loaderDark, s * .93, 1.12, -.02, { top: [1, .86] }).cyl(.31, .31, .4, COL.black, s * 1.12, 1.12, 0, 0, 0, Math.PI / 2).add(ringed(.3, .035, 16), COL.steel, s * 1.1, 1.12, 0, 0, Math.PI / 2)
    .add(ringed(.085, .025, 10), COL.steel, s * .62, 1.72, -.34, 0, .5).add(hose([[s * .5, 1.28, -.8], [s * .72, 1.62, -.78], [s * 1.0, 1.58, -.42], [s * 1.02, 1.36, -.2]], .05), COL.cable).add(hose([[s * .5, 1.12, -.86], [s * .86, 1.42, -.84], [s * 1.08, 1.36, -.44], [s * 1.04, 1.2, -.24]], .038), COL.red)
    .rod([s * .42, 1.2, -.92], [s * .42, 1.98, -.92], .085, COL.steel, .085, 10).cyl(.13, .14, .42, COL.dark, s * .42, 1.62, -.92); // exhausts, with heat shields and bent tips
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.add(ringed(.134, .014, 12, 4), COL.black, s * .42, 1.5 + i * .12, -.92, Math.PI / 2); b.add(hose([[s * .42, 1.94, -.92], [s * .42, 2.08, -.94], [s * .46, 2.16, -1.08]], .1, 6), COL.black).pl(.2, .02, .16, .005, COL.steel, s * .465, 2.24, -1.12, { rx: -.7 }); }
  b.pl(1.5, .24, 1.06, .09, COL.loaderDark, 0, 1.55, -.04, { top: [.84, .84] }).cyl(.36, .42, .12, COL.black, 0, 1.69, .2) // the deck his head turns on
    .pl(1.24, .96, .5, .1, COL.dark, 0, .86, -.82).pl(1.02, .42, .08, .03, COL.black, 0, .6, -1.06).pl(1.3, .1, .54, .04, COL.loaderDark, 0, 1.33, -.82); for (let i = 0; i < 4; i++) b.pl(.94, .05, .1, .015, COL.steel, 0, .74 - i * .1, -1.09, { rx: -.5 }); // engine
  b.cyl(.15, .15, 1.16, COL.red, 0, .24, -.84, 0, 0, Math.PI / 2).pl(.07, .33, .33, .05, COL.dark, .34, .24, -.84).pl(.07, .33, .33, .05, COL.dark, -.34, .24, -.84).cyl(.05, .05, .06, COL.steel, .1, .41, -.84); // fuel tank
  b.paint(chips(1.5, .56, 12, 4, .042), COL.steel, 0, 1.12, .7745).paint(chips(1.1, .5, 6, 9, .05), COL.steel, 0, .96, -1.074, Math.PI); J.body.add(b.mesh(mats.body));
  decal(J.body, '安全第一', 1.15, .3, '#f2e3c2', '#1d7a4a', { border: true }, 0, 1.12, .782); decal(J.body, num, .5, .36, null, '#fff7e6', {}, 0, 1.07, -1.08, Math.PI);
  J.head = joint(J.body, 0, 1.72, .22); J.head.add(loaderHead(new Builder()).mesh(mats.head)); const lens = new THREE.SphereGeometry(.115, 14, 10); lens.scale(1, 1, .5); lens.translate(0, .2, .39); const eye = glowing(J.head, lens, 0xffe08a);
  for (const [n, s] of [['L', 1], ['R', -1]]) { const l = loaderLeg(mats.leg, s); J['leg' + n] = joint(hips, s * .48, -.05, 0, l.leg); J['shin' + n] = joint(J['leg' + n], 0, -.55, 0, l.shin); }
  armsOn(m, breakerArm, 1.5, 1.14, 1); J.core = joint(J.body, 0, .7, .4); return { root: m.root, J, mats, eye };
}

// ---------- the Courier ----------
const HELM = new Form([[-.06, .09, .09], [0, .13, .16, 0, .03], [.08, .2, .25, 0, .02], [.18, .228, .285], [.28, .215, .27, 0, -.015], [.37, .15, .2, 0, -.04], [.42, .05, .08, 0, -.05]]);
const BUST = new Form([[.1, .13, .1], [.18, .17, .13, 0, 0, 2.4], [.32, .27, .19, 0, .01, 2.6], [.46, .34, .205, 0, .01, 2.6], [.56, .33, .18, 0, 0, 2.5], [.63, .2, .13], [.66, .12, .1]]);
function makeCourier(num) { // a slim delivery robot on running blades, with a parcel box on its back
  const m = bodyOf(1.0, 'leg'), { hips, mats, J } = m, h = new Builder(), b = new Builder(), x = new Builder(), c = new Builder(), f = BUST;
  h.pl(.3, .17, .25, .05, COL.dark).cyl(.095, .11, .26, COL.black, 0, .17, 0).cyl(.07, .07, .38, COL.black, 0, -.05, 0, 0, 0, Math.PI / 2).add(slab([[.15, .1], [.18, .02], [.12, -.17], [.07, -.15], [.09, .06]], .16, .015), COL.white).add(slab([[-.15, .1], [-.18, .02], [-.12, -.15], [-.07, -.13], [-.09, .06]], .16, .015), COL.white).pl(.07, .06, .03, .01, COL.teal, 0, .03, .175);
  for (const s of [-1, 1]) h.add(slab([[.1, .09], [.12, .0], [.02, -.13], [-.08, -.02], [-.09, .08]], .035, .008), COL.shell, s * .2, .02, 0, 0, 0, s * .28); for (let i = 0; i < 3; i++) h.add(ringed(.108, .018, 14, 4), COL.dark, 0, .15 + i * .05, 0, Math.PI / 2);
  hips.add(h.mesh(mats.body, inkThin)); J.body = joint(hips, 0, .22, 0);
  b.add(f.geo(18), COL.white).add(f.patch(-.17, .17, .13, .57, .008, { square: true }), COL.black).cyl(.105, .13, .1, COL.black, 0, .66, 0).add(ringed(.125, .022, 14), COL.teal, 0, .645, 0, Math.PI / 2);
  for (const s of [-1, 1]) b.add(f.patch(s * .62 - .36, s * .62 + .36, .39, .545, .016), COL.shell).add(f.patch(s * .55 - .24, s * .55 + .24, .2, .355, .012), COL.tealDark).sph(.1, COL.black, s * .38, .5, 0).cyl(.05, .05, .1, COL.dark, s * .4, .5, 0, 0, 0, Math.PI / 2)
    .add(strand([[s * .2, .64, -.21], [s * .215, .69, -.05], [s * .215, .62, .14], [s * .19, .44, .235], [s * .15, .28, .22], [s * .12, .2, .1]], () => [.034, .012], (px, py, pz) => [0, py - .4, pz], { n: 12, seg: 4 }), COL.dark).pl(.06, .045, .03, .01, COL.steel, s * .197, .47, .238, { rx: -.15 }); // straps of its box
  b.add(new THREE.CylinderGeometry(.085, .095, .05, 6), COL.dark, 0, .42, .21, Math.PI / 2).add(new THREE.CylinderGeometry(.06, .06, .06, 6), 0x7ff5e6, 0, .42, .212, Math.PI / 2).pl(.3, .36, .16, .04, COL.dark, 0, .38, -.2); J.body.add(b.mesh(mats.body, inkThin));
  J.box = joint(J.body, 0, .36, -.44); // the parcel box
  x.pl(.7, .6, .44, .05, COL.teal, 0, -.02, 0).pl(.75, .13, .49, .035, COL.tealDark, 0, .31, 0).pl(.708, .06, .448, .008, COL.white, 0, -.2, 0).add(hose([[-.12, .37, 0], [-.1, .44, 0], [.1, .44, 0], [.12, .37, 0]], .02, 8), COL.dark).pl(.1, .1, .05, .014, COL.steel, 0, .25, -.235).pl(.05, .04, .06, .01, COL.dark, 0, .235, -.24);
  for (const s of [-1, 1]) { for (const z of [-1, 1]) for (const y of [-.29, .23]) x.pl(.11, .1, .11, .03, COL.dark, s * .31, y, z * .18); x.pl(.03, .4, .06, .01, COL.tealDark, s * .352, .0, -.14).pl(.03, .4, .06, .01, COL.tealDark, s * .352, .0, .14); }
  x.paint(chips(.6, .5, 8, 12, .035), COL.shell, 0, -.02, -.2235, Math.PI).rod([-.28, .36, .12], [-.28, .72, .1], .012, COL.steel, .008, 6).sph(.026, COL.red, -.28, .73, .1); J.box.add(x.mesh(mats.body, inkThin));
  decal(J.box, '速達', .42, .22, '#e5323b', '#fff7e6', { border: true }, 0, .02, -.229, Math.PI); for (const s of [-1, 1]) decal(J.box, num, .26, .2, null, '#fff7e6', {}, s * .356, .06, 0, s * Math.PI / 2);
  J.head = joint(J.body, 0, .7, .02); // a racing helmet with fins. The fins are the ears he can wear
  c.add(HELM.geo(20), COL.white).add(HELM.patch(-1.2, 1.2, .1, .235, .01, { bow: .035 }), COL.black).add(HELM.patch(-.62, .62, -.02, .055, .016), COL.tealDark).add(HELM.patch(-.2, .2, .0, .035, .024), COL.dark).add(slab([[.27, .25], [.235, .345], [.1, .45], [-.12, .5], [-.27, .44], [-.12, .4], [.12, .345]], .05, .01), COL.teal);
  for (const s of [-1, 1]) swiftFin(c, s, .235, .165, -.02).add(HELM.patch(s * 1.95 - .3, s * 1.95 + .3, .25, .32, .008), COL.shell);
  J.head.add(c.mesh(mats.head, inkThin)); const eye = glowing(J.head, HELM.patch(-.74, .74, .152, .19, .018, { square: true, nu: 8, bow: .022 }), 0x8ffff0);
  for (const [n, s] of [['L', 1], ['R', -1]]) { const l = courierLeg(mats.leg, s); J['leg' + n] = joint(hips, s * .16, -.05, 0, l.leg); J['shin' + n] = joint(J['leg' + n], 0, -.42, 0, l.shin); }
  armsOn(m, (mat, s) => swiftArm(mat, s, .9), .43, .5, 1.3); J.core = joint(J.body, 0, .35, .1); return { root: m.root, J, mats, eye };
}

// ---------- the Welder ----------
const MASK = new Form([[-.13, .1, .08, 0, .17, 2.4], [-.06, .17, .13, 0, .12, 2.6], [.08, .255, .19, 0, .06, 3], [.24, .285, .215, 0, .03, 3.2], [.38, .265, .2, 0, .01, 3], [.47, .19, .15, 0, -.02, 2.6], [.5, .1, .09, 0, -.03]]);
function makeWelder(num) { // a power transformer on rubber tracks, with a welding mask for a face
  const m = bodyOf(.66), { root, hips, mats, J } = m, b = new Builder(), g = new Builder(), h = new Builder(), PI = Math.PI;
  hips.add(new Builder().pl(.86, .24, .98, .07, COL.dark, 0, -.12, 0).cyl(.34, .4, .2, COL.black, 0, .06, 0).add(ringed(.4, .035, 18), COL.steel, 0, .02, 0, PI / 2).pl(.5, .16, .12, .03, COL.volt, 0, -.1, .5).paint(stripes(.44, .1, 5), COL.black, 0, -.1, .5645).pl(.5, .16, .12, .03, COL.dark, 0, -.1, -.5).mesh(mats.body));
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const t = new Builder(), R = .245, half = .43, y0 = .27, len = 4 * half + 2 * PI * R, links = 22, oval = k => Array.from({ length: 20 }, (_, i) => { const a = -PI / 2 + (i % 10) / 9 * PI, q = i < 10 ? 1 : -1; return [q * (half + Math.cos(a) * R * k), y0 + q * Math.sin(a) * R * k]; });
    t.add(slab(oval(.93), .2, .01), COL.black, s * -.04); // what the belt runs round
    for (let i = 0; i < links; i++) { let d = i / links * len, z, y, a; if (d < 2 * half) { z = half - d; y = y0 - R; a = 0; } else if ((d -= 2 * half) < PI * R) { a = d / R; z = -half - Math.sin(a) * R; y = y0 - Math.cos(a) * R; } else if ((d -= PI * R) < 2 * half) { z = -half + d; y = y0 + R; a = PI; } else { a = PI + (d - 2 * half) / R; z = half - Math.sin(a) * R; y = y0 - Math.cos(a) * R; } t.box(.36, .055, .118, COL.dark, 0, y, z, a).box(.3, .035, .045, COL.black, 0, y - Math.cos(a) * .038, z - Math.sin(a) * .038, a); }
    for (const [z, y, r] of [[0, .145, .1], [0, .4, .055]]) t.hub(s * .14, y, z, r, .09, COL.steel, s); // small wheels between the big ones
    t.pl(.4, .075, .98, .025, COL.volt, 0, .575, 0).pl(.4, .06, .3, .02, COL.volt, 0, .495, .6, { rx: .62 }).pl(.4, .06, .3, .02, COL.volt, 0, .495, -.6, { rx: -.62 }).pl(.1, .1, .1, .03, COL.dark, s * .06, .63, .4).pl(.3, .03, .5, .01, COL.dark, 0, .615, -.1).cyl(.06, .06, .05, COL.amber, s * .06, .63, .46, PI / 2, 0, 0).pl(.02, .14, .7, .005, COL.voltDark, s * .195, .5, 0).paint(chips(.7, .12, 6, 14 + s, .03), COL.dark, s * .2065, .5, 0, s * PI / 2);
    J['track' + n] = joint(root, s * .58, 0, 0, t.mesh(mats.body));
    for (const [e, z] of [['F', .39], ['B', -.39]]) { const w = new Builder().cyl(.185, .185, .07, COL.steel, 0, 0, 0, 0, 0, PI / 2).cyl(.06, .07, .12, COL.voltDark, s * .01, 0, 0, 0, 0, PI / 2); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; w.cyl(.034, .034, .078, COL.black, 0, Math.sin(a) * .118, Math.cos(a) * .118, 0, 0, PI / 2); } J['wheel' + n + e] = joint(J['track' + n], s * .13, .27, z, w.mesh(mats.body, inkThin)); }
  }
  J.body = joint(hips, 0, .16, 0);
  b.add(new Form([[.02, .5, .5], [.06, .535, .535], [.3, .52, .52], [.6, .49, .49], [.82, .47, .47], [.86, .44, .44]], 1).geo(24), COL.volt).add(new Form([[-.02, .54, .54], [0, .585, .585], [.09, .585, .585], [.11, .54, .54]], 1).geo(24), COL.black).add(new Form([[.82, .47, .47], [.835, .52, .52], [.89, .52, .52], [.905, .46, .46], [.96, .34, .34], [1.02, .3, .3]], 1).geo(24), COL.dark);
  coil(b, 3, .56, .04, .37, .09, COL.copper, 22); for (let i = 0; i < 8; i++) b.bolt(Math.sin(i / 8 * PI * 2) * .485, .905, Math.cos(i / 8 * PI * 2) * .485, .03, { rx: 0 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = s * (.95 + (i > 1 ? 1.05 : 0) + (i % 2) * .16); b.add(plate(.04, .38, .13, .012), COL.voltDark, Math.sin(a) * .53, .62, Math.cos(a) * .53, 0, a, 0); } // cooling fins
  b.pl(.62, .44, .16, .05, COL.dark, 0, .64, .46).pl(.54, .15, .03, .01, COL.black, 0, .525, .545).cyl(.062, .062, .04, COL.cream, .16, .525, .555, PI / 2, 0, 0).add(ringed(.062, .012, 14, 4), COL.steel, .16, .525, .577).add(new THREE.BoxGeometry(.012, .055, .01), COL.red, .17, .54, .58, 0, 0, -.6, 1, 1, 1, false).cyl(.036, .04, .06, COL.red, -.18, .525, .565, PI / 2, 0, 0).cyl(.022, .022, .05, COL.amber, -.07, .545, .555, PI / 2, 0, 0).cyl(.022, .022, .05, 0x6fe08a, .01, .545, .555, PI / 2, 0, 0).pl(.02, .05, .03, .006, COL.steel, -.03, .495, .56);
  for (const s of [-1, 1]) { b.cyl(.18, .18, .34, COL.black, s * .57, .74, 0, 0, 0, PI / 2).add(ringed(.18, .03, 14), COL.steel, s * .66, .74, 0, 0, PI / 2).add(hose([[s * .26, .5, .52], [s * .44, .3, .62], [s * .56, .1, .5], [s * .46, -.02, .3]], .026), COL.cable); insulator(b, s * .33, .93, -.18, 2.2, s * -.12); insulator(b, s * .2, .95, -.34, 1.6, s * -.08); }
  J.body.add(b.mesh(mats.body)); decal(J.body, '高電圧', .46, .16, '#ffdf3d', '#1c1a2b', { border: true }, 0, .74, .5445);
  J.tank = joint(J.body, 0, .5, -.6); // two gas bottles on a rack
  g.pl(.62, .84, .08, .03, COL.dark, 0, -.04, .12).pl(.72, .07, .4, .02, COL.black, 0, -.43, -.01); for (const y of [.12, -.2]) g.pl(.74, .055, .345, .02, COL.steel, 0, y, 0);
  for (const [s, k] of [[-1, COL.red], [1, 0x6f9c8c]]) g.add(new Form([[-.41, .13, .13], [-.39, .155, .155], [.2, .155, .155], [.3, .12, .12], [.36, .055, .055], [.4, .05, .05]], 2).geo(14), k, s * .175, 0, 0).cyl(.042, .042, .1, COL.steel, s * .175, .43, 0).add(ringed(.05, .014, 10, 4), k === COL.red ? COL.yellow : COL.red, s * .175, .49, 0, PI / 2).cyl(.036, .036, .03, COL.cream, s * .175 + s * .07, .43, -.03, PI / 2, 0, 0).add(hose([[s * .175, .45, .02], [s * .3, .56, .1], [s * .42, .52, .3], [s * .4, .4, .44]], .026), s > 0 ? COL.cable : COL.red).paint(chips(.16, .5, 5, 40 + s, .025), COL.steel, s * .175, -.06, -.1575, PI);
  J.tank.add(g.mesh(mats.body)); decal(J.tank, num, .24, .18, null, '#fff7e6', {}, -.175, -.03, -.176, PI);
  J.head = joint(J.body, 0, 1.02, .05);
  h.sph(.235, COL.black, 0, .2, -.07).cyl(.15, .18, .12, COL.dark, 0, -.03, -.04).add(MASK.geo(18), COL.dark).pl(.45, .21, .07, .03, COL.black, 0, .265, .245, { rx: -.07 }).add(MASK.patch(-.62, .62, .375, .42, .012), COL.volt).pl(.1, .05, .34, .015, COL.volt, 0, .5, .02, { rx: -.12 });
  for (let i = -1; i < 2; i++) h.pl(.034, .13, .03, .008, COL.steel, i * .075, .03, .268 - Math.abs(i) * .008, { rx: -.3 });
  for (const s of [-1, 1]) h.hub(s * .285, .24, -.01, .085, .07, COL.volt, s).add(ringed(.05, .014, 12, 4), COL.copper, s * .3, .36, -.03, 0, PI / 2).bolt(s * .2, .15, .245, .018).add(hose([[s * .16, .08, -.18], [s * .2, -.04, -.27], [s * .16, -.12, -.2]], .024, 6), COL.red); h.paint(chips(.3, .1, 5, 60, .02), COL.steel, 0, .13, .2665, 0, -.12);
  J.head.add(h.mesh(mats.head, inkThin)); const pane = new THREE.BoxGeometry(.35, .115, .04); pane.rotateX(-.07); pane.translate(0, .265, .272); const eye = glowing(J.head, pane, 0xfff38a);
  armsOn(m, voltArm, .82, .74, 1.8); J.core = joint(J.body, 0, .5, .35); return { root, J, mats, eye };
}
