// The robotic arms, legs, eyes, ears and heads that the boy wears. All of them stand on one frame, so any mix looks like one body.
// The frame is data: FIT in data/fit.js has the measurements, LIVERY the colours of each kind. frameArm and frameLeg build what every
// arm and leg has in common, and each kind only adds what makes it special, between the joints. The robots' own limbs are in art-parts.js.
// Every arm hangs down from the shoulder. `side` is 1 for left (+x) and -1 for right (-x), so x * side is the outside of it.
'use strict';
COL.redDark = 0xb01f2b;
function loft(rings, cut = .04, o = 1) { // a metal shell: outlines [y, half width, half depth, x, z] with cut corners, stacked along y and joined by flat plates
  const R = [...rings].sort((a, b) => a[0] - b[0]).map(([y, w, d, x = 0, z = 0]) => { const c = Math.min(cut, w * .6, d * .6), at = (px, pz) => [px + x * o, y, pz + z]; return [at(w - c, d), at(w, d - c), at(w, c - d), at(w - c, -d), at(c - w, -d), at(-w, c - d), at(-w, d - c), at(c - w, d)]; }), P = [], n = 8;
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { const a = R[i][j], b = R[i][(j + 1) % n], c = R[i + 1][(j + 1) % n], d = R[i + 1][j]; P.push(...a, ...b, ...c, ...a, ...c, ...d); }
  for (let j = 1; j < n - 1; j++) { const lo = R[0], hi = R[R.length - 1]; P.push(...lo[0], ...lo[j + 1], ...lo[j], ...hi[0], ...hi[j], ...hi[j + 1]); } return flatOf(P);
}
const paintOf = kind => { const p = LIVERY[kind], c = { cut: p.cut }; for (const k of ['main', 'trim', 'lite', 'accent']) c[k] = COL[p[k]]; return c; };
const slice = (rings, y) => { const R = [...rings].sort((a, b) => a[0] - b[0]); let i = 0; while (i < R.length - 2 && R[i + 1][0] < y) i++; const t = clamp01((y - R[i][0]) / (R[i + 1][0] - R[i][0])); return [0, 1, 2, 3, 4].map(k => lerp1(R[i][k] || 0, R[i + 1][k] || 0, t)); }; // the outline of a shell at height y
const band = (rings, y0, y1, out = .005) => [y0, y1].map(y => { const r = slice(rings, y); r[1] += out; r[2] += out; return r; }); // a strip round a shell
const joined = (b, j, c, o) => { b.hub(o * .004, j.y, 0, j.r, j.w, COL.dark, o).cyl(j.r * .8, j.r * .8, j.w + .01, c.accent, o * .004, j.y, 0, 0, 0, Math.PI / 2).hub(o * .006, j.y, 0, j.r * .6, j.w + .012, COL.dark, o); for (const x of [-.27, 0, .27]) b.add(ringed(j.r - .001, .0085, 16, 4), COL.black, o * .004 + x * j.w, j.y, 0, 0, Math.PI / 2); return b; }; // elbows and knees

function frameArm(kind, side, open = false) { // open: leaves out the shell of the forearm, for a kind that puts something else there
  const F = FIT.arm, c = paintOf(kind), o = side, up = new Builder(), lo = new Builder(), k = c.cut;
  up.add(loft(F.sleeve, .05, o), COL.black).add(loft(F.cap, k, o), c.main).add(loft(band(F.cap, -.056, -.034), k, o), c.trim).add(loft(F.capRim, k, o), COL.dark).add(loft(F.capUnder, k, o), c.main).add(ringed(.082, .012, 14, 4), COL.steel, o * .012, -.118, 0, Math.PI / 2).hub(o * .148, .014, 0, .042, .026, COL.dark, o)
    .cyl(.05, .05, .1, COL.black, 0, -.25, 0).add(loft(F.upper, k, o), c.main).add(loft(band(F.upper, -.215, -.2, .004), k, o), c.trim); joined(up, F.elbow, c, o);
  lo.add(loft(F.foreRim, k, o), COL.dark).add(loft(F.wristRim, k, o), COL.dark).cyl(.058, .062, .06, COL.black, 0, -.262, 0).add(ringed(F.wrist.r, .011, 14, 4), COL.steel, 0, F.wrist.y, 0, Math.PI / 2);
  if (!open) lo.add(loft(F.fore, k, o), c.main); return { up, lo, c, o };
}
const armDone = (mat, { up, lo }, tip) => armOn(mat, up, lo, ELBOW, tip, inkThin);
function frameLeg(kind, side) {
  const F = FIT.leg, c = paintOf(kind), o = side, up = stub(new Builder()), lo = new Builder(), k = c.cut;
  up.add(loft(F.hipRim, .04, o), COL.dark).add(loft(F.thigh, k, o), c.main).add(loft(band(F.thigh, -.226, -.21, .004), k, o), c.trim).cyl(.05, .05, .08, COL.black, 0, -.25, 0); joined(up, F.knee, c, o);
  lo.cyl(.05, .05, .06, COL.black, 0, -.03, 0).add(loft(F.shinRim, k, o), COL.dark).add(loft(F.shin, k, o), c.main).add(loft(band(F.shin, -.16, -.146, .004), k, o), c.trim).add(loft(F.ankleRim, k, o), COL.dark)
    .pl(.1, .075, .035, .014, c.lite, 0, -.05, .1, { rx: -.12, top: [.8, 1], low: [.86, 1] }); return { up, lo, c, o }; // a knee pad
}
const legDone = (mat, { up, lo }) => ({ leg: up.mesh(mat, inkThin), shin: lo.mesh(mat, inkThin) });

// ---------- where robotic arms go into his jacket ----------
function shoulderMount(mat, side) { // stays on his torso: the hem of the cut-off sleeve and the metal ring that an arm turns in
  const o = side, b = new Builder(), ring = (r, w, x, col, seg = 16) => b.add(new THREE.CylinderGeometry(r, r, w, seg), col, o * x, .004, 0, 0, 0, o * -Math.PI / 2 + o * .12, 1, 1, 1.06);
  ring(.134, .03, -.056, COL.coatDark); ring(.122, .03, -.036, COL.steel); ring(.108, .04, -.018, COL.black); return b.mesh(mat, inkThin);
}

// ---------- Breaker: construction machinery ----------
function breakerWorn(mat, side) {
  const A = frameArm('breaker', side), { up, lo, c, o } = A, w = slice(FIT.arm.fore, -.13);
  up.pl(.05, .1, .15, .018, c.lite, o * .142, .02, 0, { top: [1, .8], rz: o * .1 }).hub(o * .166, .014, 0, .036, .02, COL.dark, o).paint(chips(.16, .09, 6, 3 + o, .016), COL.steel, o * .02, 0, .1372);
  taped(lo, w[1] * 2 + .006, .056, w[2] * 2 + .006, -.13, 5); lo.piston([o * .124, -.075, 0], [o * .124, -.215, 0], .018).paint(chips(.15, .05, 5, 5, .014), COL.steel, 0, -.185, .1075);
  lo.pl(.2, .1, .15, .026, COL.dark, 0, -.316, -.005); // a steel fist
  for (let i = -1; i < 2; i++) lo.pl(.061, .078, .085, .016, COL.steel, i * .068, -.324, .07).pl(.058, .085, .06, .014, COL.chrome, i * .068, -.382, .074, { rx: .25 }).pl(.056, .045, .075, .012, COL.steel, i * .068, -.402, .02);
  lo.pl(.046, .1, .062, .015, COL.steel, o * -.11, -.318, .03).pl(.046, .062, .052, .012, COL.chrome, o * -.102, -.366, .06, { rx: -.5 }); return armDone(mat, A, [HAND, 0]);
}
const BOOT = [[-.128, -.262], [-.134, -.215], [-.09, -.176], [.075, -.176], [.13, -.2], [.232, -.216], [.25, -.24], [.25, -.262]]; // from the side, as [z, y]
function breakerLeg(mat, side) {
  const A = frameLeg('breaker', side), { up, lo, c, o } = A, w = slice(FIT.leg.shin, -.112);
  up.pl(.02, .06, .11, .008, c.trim, o * .1, -.178, 0).bolt(o * .114, -.178, 0, .018, { rx: 0, rz: o * -Math.PI / 2 }); taped(lo, w[1] * 2 + .005, .036, w[2] * 2 + .005, -.112, 4);
  lo.add(slab(BOOT, .192, .018), c.main).pl(.202, .036, .386, .012, COL.black, 0, -.28, .058).pl(.198, .052, .07, .018, COL.steel, 0, -.238, .222, { top: [.92, .8] }).pl(.12, .05, .03, .01, COL.dark, 0, -.225, -.13); return legDone(mat, A);
}

// ---------- Swift: slim white shells and blades ----------
function swiftWorn(mat, side) {
  const A = frameArm('swift', side), { up, lo, c, o } = A;
  up.add(slab([[-.05, .09], [-.13, .14], [-.23, .165], [-.17, .08], [-.12, .02]], .03, .007), c.main, o * .06, 0, 0, 0, o * .16, 0).add(slab([[-.09, .085], [-.19, .142], [-.14, .072]], .04, .005), c.accent, o * .06, 0, 0, 0, o * .16, 0); // a fin that sweeps back
  lo.pl(.13, .1, .016, .006, c.lite, 0, -.135, .112, { low: [.8, 1] }).pl(.03, .03, .02, .006, c.accent, 0, -.11, .118).pl(.05, .1, .09, .014, COL.dark, o * .118, -.135, .0).bolt(o * .148, -.105, 0, .015, { rx: 0, rz: o * -Math.PI / 2 }).bolt(o * .148, -.165, 0, .015, { rx: 0, rz: o * -Math.PI / 2 });
  lo.pl(.14, .085, .12, .024, COL.dark, 0, -.316, 0).pl(.144, .054, .036, .012, c.main, 0, -.306, .06); // a slim hand
  for (let i = -1; i < 2; i++) lo.pl(.042, .066, .046, .01, c.main, i * .046, -.362, .046).pl(.041, .036, .064, .01, COL.dark, i * .046, -.388, .012); lo.pl(.036, .072, .042, .01, c.main, o * -.08, -.33, .034, { rx: -.3 });
  blade(lo, COL.white, COL.teal, o * .148, -.07, .0, .54); return armDone(mat, A, [-.6, .03]);
}
function swiftLeg(mat, side) {
  const A = frameLeg('swift', side), { up, lo, c, o } = A, spring = [[.015, -.165], [-.055, -.195], [-.088, -.233], [-.04, -.272], [.06, -.284], [.15, -.274]]; // its running blade, as [z, y]
  up.pl(.016, .056, .1, .006, c.lite, o * .1, -.178, 0); lo.pl(.024, .024, .012, .005, c.accent, 0, -.05, .122).add(slab([[-.075, -.05], [-.135, -.03], [-.17, .03], [-.115, .0], [-.07, -.02]], .026, .006), c.main, 0, -.04, 0).add(slab([[-.09, -.08], [-.15, -.075], [-.175, -.03], [-.11, -.05]], .034, .005), c.accent, 0, -.03, 0) // fins on his calf
    .add(strand(spring.map(([z, y]) => [0, y, z]), u => [lerp1(.044, .062, u), .015], () => [0, .8, 1], { n: 14, seg: 8 }), c.accent).pl(.136, .02, .19, .008, COL.black, 0, -.291, .075); return legDone(mat, A);
}

// ---------- Volt: copper coils and cables ----------
function voltWorn(mat, side) {
  const A = frameArm('volt', side, true), { up, lo, c, o } = A, F = FIT.arm;
  insulator(up, o * .03, .1, 0, .8, o * -.2); up.add(hose([[o * .04, -.05, -.12], [o * .06, -.17, -.135], [o * .03, -.28, -.07]], .015, 8), COL.cable).add(hose([[o * .0, -.05, -.12], [o * .0, -.17, -.14], [o * -.02, -.28, -.07]], .011, 8), COL.red);
  lo.add(loft([...band(F.fore, -.112, -.07, 0)], c.cut, o), c.main).add(loft(band(F.fore, -.112, -.1), c.cut, o), c.trim).cyl(.07, .07, .12, COL.black, 0, -.16, 0); coil(lo, 3, .079, .0165, -.132, .03, COL.copper, 14); // coils, as wide as a shell would be
  for (const s of [-1, 1]) lo.pl(.018, .12, .07, .007, COL.dark, s * .1, -.16, 0); lo.add(loft(band(F.fore, -.222, -.2, .004), c.cut, o), c.main);
  lo.pl(.15, .05, .13, .02, COL.dark, 0, -.3, 0); for (const s of [-1, 1]) lo.pl(.036, .105, .06, .012, COL.steel, s * .056, -.352, 0, { rz: s * .32 }).pl(.032, .075, .05, .01, COL.chrome, s * .054, -.415, 0, { rz: s * -.5, low: [.7, .5] }).cyl(.018, .018, .066, COL.copper, s * .072, -.382, 0, Math.PI / 2, 0, 0);
  const R = armDone(mat, A, [-.38, 0]), spark = new THREE.Mesh(new THREE.IcosahedronGeometry(.027, 1), GLOW); spark.position.y = -.38; R.fore.add(spark); return R;
}

// ---------- Magnet: a cable drum and a horseshoe ----------
function magnetWorn(mat, side) {
  const A = frameArm('magnet', side, true), { up, lo, c, o } = A, F = FIT.arm;
  up.pl(.1, .024, .13, .01, COL.chrome, o * .014, .118, 0).paint(stripes(.15, .036, 5), COL.yellow, o * .02, .0, .1372).paint(stripes(.15, .036, 5), COL.yellow, o * .02, .0, -.1372, Math.PI);
  lo.add(loft(band(F.fore, -.098, -.07, 0), c.cut, o), c.main).add(loft(band(F.fore, -.222, -.19, 0), c.cut, o), c.main).cyl(.082, .082, .15, COL.cable, 0, -.144, 0, 0, 0, Math.PI / 2); for (const x of [-.045, -.015, .015, .045]) lo.add(ringed(.083, .0125, 16, 4), COL.steel, x, -.144, 0, 0, Math.PI / 2); // cable wound on its drum
  for (const s of [-1, 1]) lo.cyl(.1, .1, .024, c.main, s * .084, -.144, 0, 0, 0, Math.PI / 2).cyl(.066, .066, .03, c.trim, s * .086, -.144, 0, 0, 0, Math.PI / 2); lo.bolt(o * .106, -.144, 0, .024, { rx: 0, rz: o * -Math.PI / 2 }).pl(.12, .04, .11, .014, COL.dark, 0, -.29, 0);
  horseshoe(lo, -.293); return armDone(mat, A, [-.38, 0]);
}

// ---------- heads, eyes and ears ----------
// Each function returns a group that sits on his neck joint, so (0, .25, 0) is the middle of the head.
// His own eyes are at x .095, y .21, z .245 and his ears at x .265, y .22. Robotic ones go in the same places on every head.
COL.hunter = 0x2f7d58; COL.hunterDark = 0x1d5540;
const glowMat = c => new THREE.MeshBasicMaterial({ color: c });
const bitsOf = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };
const shape = (g, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
const ringOf = (n, wide, r, f) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * wide; f(Math.sin(a) * r, Math.cos(a) * r, a); } }; // pieces side by side round the front of his head
const earMount = b => { const E = FIT.head.ear; for (const s of [-1, 1]) b.cyl(E.r, E.r, .044, COL.dark, s * (E.x - .012), E.y, E.z, 0, 0, Math.PI / 2).add(ringed(E.r - .004, .008, 16, 4), COL.steel, s * (E.x + .008), E.y, E.z, 0, Math.PI / 2); return b; }; // the socket for an ear
const eyeBand = b => { const E = FIT.head.band; ringOf(9, E.wide, E.r, (x, z, a) => b.rb(.1, E.h, .026, .01, COL.dark, x, E.y, z, 0, a, 0)); return b; }; // runs from ear to ear, and carries the eyes

function breakerHead(mat, B) { // the Loader's head, cut down to fit a boy. He keeps his goggles
  const c = paintOf('breaker'), b = new Builder(), E = FIT.head, e = E.ear;
  b.add(loft([[.115, .2, .15, 0, -.075], [.14, .225, .165, 0, -.07], [.32, .228, .168, 0, -.07], [.345, .222, .164, 0, -.07]], .05), c.main) // the back, up to his ears
    .add(loft([[.325, .222, .2, 0, -.03], [.345, .236, .216, 0, -.03], [.42, .222, .2, 0, -.03], [.44, .2, .18, 0, -.03]], .06), c.main) // the crown
    .add(loft([[.11, .2, .2], [.14, .222, .222], [.31, .222, .222], [.34, .2, .2]], .075), COL.black) // a dark face, round enough for any pair of eyes to lie against
    .add(loft([[.012, .13, .13, 0, .01], [.036, .165, .17, 0, .012], [.1, .186, .19, 0, .012], [.122, .176, .18, 0, .01]], .055), COL.dark).add(loft([[.108, .2, .205, 0, .004], [.116, .214, .218, 0, .004], [.136, .216, .22, 0, .004], [.144, .206, .21, 0, .004]], .068), c.main) // jaw and cheeks
    .pl(.5, .1, .2, .03, c.trim, 0, .392, .135, { rx: .1 }).paint(stripes(.44, .07, 6), COL.yellow, 0, .39, .2365, 0, .1).cyl(E.neck - .012, E.neck, .09, COL.black, 0, .0, 0).add(ringed(E.neck, .012, 16, 4), COL.steel, 0, .012, 0, Math.PI / 2);
  for (let i = -2; i < 3; i++) b.pl(.044, .07, .026, .009, COL.steel, i * .056, .07, .2);
  earMount(b); for (const s of [-1, 1]) b.cyl(.064, .07, .03, c.trim, s * (e.x + .016), e.y, e.z, 0, 0, s * -Math.PI / 2).hub(s * (e.x + .024), e.y, e.z, .042, .028, COL.dark, s).cyl(.066, .066, .07, COL.steel, s * .09, .462, .04, 1.1, 0, 0).cyl(.048, .048, .08, COL.lens, s * .09, .465, .045, 1.1, 0, 0).bolt(s * .18, .446, -.12, .018, { rx: 0 });
  b.rod([.15, .42, -.15], [.15, .64, -.17], .012, COL.steel, .009, 6).sph(.034, COL.red, .15, .66, -.17).pl(.28, .15, .04, .016, COL.dark, 0, .235, -.24).paint(chips(.36, .16, 6, 78, .02), COL.steel, 0, .235, -.2395, Math.PI); for (let i = 0; i < 3; i++) b.pl(.22, .016, .026, .005, COL.steel, 0, .28 - i * .046, -.26);
  const eyes = B.lamps = bitsOf(...[-1, 1].map(s => shape(new THREE.CylinderGeometry(.047, .047, .03, 16), glowMat(0xffe08a), s * .095, 0, 0, Math.PI / 2))); eyes.position.set(0, .225, .222);
  for (const s of [-1, 1]) b.add(ringed(.054, .01, 14, 4), COL.steel, s * .095, .225, .226); return bitsOf(b.mesh(mat, inkThin), eyes);
}
function voltEyes(mat) { // one wide visor, like the Welder's mask
  const c = paintOf('volt'), b = eyeBand(new Builder()), lit = []; ringOf(5, 1.5, .268, (x, z, a) => b.rb(.13, .13, .05, .018, COL.dark, x, .215, z, 0, a, 0)); ringOf(5, 1.35, .288, (x, z, a) => lit.push(shape(new THREE.BoxGeometry(.105, .06, .03), glowMat(0xfff38a), x, .215, z, 0, a, 0)));
  for (const s of [-1, 1]) { const x = Math.sin(1.02) * .28, z = Math.cos(1.02) * .28; b.rb(.05, .1, .05, .014, c.main, s * x, .215, z, 0, s * 1.02, 0).add(ringed(.028, .01, 12, 5), c.accent, s * (x + .02), .215, z + .012, 0, s * 1.02, 0); } b.rb(.16, .034, .05, .012, c.main, 0, .288, .262, -.2);
  return bitsOf(b.mesh(mat, inkThin), ...lit);
}
function trackerEyes(mat) { // two dark green lenses. His left one is longer, and turns as it aims
  const b = eyeBand(new Builder()), lit = [];
  for (const [s, l, r] of [[-1, .07, .062], [1, .13, .07]]) { const x = s * .095; b.cyl(r, r * .94, l, COL.hunter, x, .212, .24 + l / 2, Math.PI / 2, 0, 0).cyl(r * 1.14, r * 1.14, .026, COL.hunterDark, x, .212, .24 + l, Math.PI / 2, 0, 0).cyl(r * 1.1, r * 1.1, .04, COL.black, x, .212, .252, Math.PI / 2, 0, 0); lit.push(shape(new THREE.CylinderGeometry(r * .74, r * .74, .012, 16), glowMat(s > 0 ? 0xb6ffca : 0x7ff0a8), x, .212, .255 + l, Math.PI / 2)); if (s > 0) lit.push(shape(new THREE.TorusGeometry(r * .4, .006, 6, 14), glowMat(COL.hunterDark), x, .212, .263 + l), shape(new THREE.CylinderGeometry(.009, .009, .014, 8), glowMat(COL.red), x, .212, .259 + l, Math.PI / 2)); }
  b.box(.012, .012, .1, COL.steel, .165, .262, .305).sph(.016, COL.red, .165, .262, .36);
  return bitsOf(b.mesh(mat, inkThin), ...lit);
}
function swiftEars(mat) { // the fins from the Courier's helmet, folded back along his head
  const c = paintOf('swift'), b = earMount(new Builder()), { x, y, z } = FIT.head.ear, k = .7, cut = pts => pts.map(([u, v]) => [u * k, v * k]);
  for (const s of [-1, 1]) b.cyl(.076, .084, .04, c.main, s * (x + .026), y, z, 0, 0, s * -Math.PI / 2).cyl(.05, .05, .05, c.accent, s * (x + .032), y, z, 0, 0, Math.PI / 2).cyl(.02, .024, .058, COL.dark, s * (x + .034), y, z, 0, 0, s * -Math.PI / 2)
    .add(fin(cut([[.02, .045], [-.09, .2], [-.3, .42], [-.17, .15], [-.08, .0]]), .052), c.main, s * (x + .026), y, z, 0, 0, s * -.24).add(fin(cut([[-.08, .0], [-.17, .115], [-.36, .22], [-.19, .02]]), .044), c.accent, s * (x + .032), y, z, 0, 0, s * -.36);
  return bitsOf(b.mesh(mat, inkThin));
}
