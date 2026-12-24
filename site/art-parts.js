// Robotic arms and legs. The big ones are on the robots, and the same designs at human size are what the boy wears.
// Every arm hangs down from the shoulder. `side` is 1 for left (+x) and -1 for right (-x), so x * side is the outside of it.
// Returns { arm, fore, tip }: his elbow is at ELBOW, and his hand near HAND below that.
'use strict';
const ELBOW = -.29, HAND = -.34;
const armOn = (mat, up, lo, elbow, tip, line = ink) => { const arm = joint(null, 0, 0, 0, up.mesh(mat, line)), fore = joint(arm, 0, elbow, 0, lo.mesh(mat, line)); return { arm, fore, tip: joint(fore, 0, ...tip) }; };
const taped = (b, w, h, d, y, n, z = 0) => { b.pl(w, h, d, .02 * w, COL.black, 0, y, z); for (const [r, x, k, l] of [[0, 0, d / 2, w], [Math.PI, 0, -d / 2, w], [Math.PI / 2, w / 2, 0, d], [-Math.PI / 2, -w / 2, 0, d]]) b.paint(stripes(l * .92, h * .72, n), COL.yellow, x + Math.sign(x) * .004, y, z + k + Math.sign(k) * .004, r); return b; }; // warning tape all the way round

// ---------- Breaker: construction machinery ----------
function breakerArm(mat, side) { // the Loader's own
  const o = side, up = new Builder(), lo = new Builder();
  up.pl(.78, .66, .84, .13, COL.orange, o * .05, .04, 0, { top: [.8, .84] }).pl(.86, .17, .92, .05, COL.orangeDark, o * .06, -.24, 0).pl(.2, .44, .6, .07, COL.orangeLite, o * .42, .04, 0, { top: [1, .82], rz: o * .12 })
    .hub(o * .5, .0, 0, .15, .14, COL.dark, o).cyl(.17, .19, .66, COL.dark, 0, -.52, 0).add(ringed(.19, .035), COL.black, 0, -.4, 0, Math.PI / 2).add(ringed(.19, .035), COL.black, 0, -.5, 0, Math.PI / 2)
    .piston([o * .24, -.2, .16], [o * .24, -.84, .1], .075).piston([o * .24, -.2, -.16], [o * .24, -.84, -.1], .075).add(hose([[o * -.1, -.2, -.3], [o * -.12, -.52, -.42], [o * -.05, -.9, -.24]], .045), COL.cable)
    .hub(o * .06, -.84, 0, .27, .64, COL.black, o).cyl(.16, .16, .7, COL.steel, 0, -.84, 0, 0, 0, Math.PI / 2)
    .paint(chips(.62, .4, 7, 3 + o, .06), COL.steel, o * .05, .02, .424 * .93).paint(chips(.5, .4, 5, 8, .06), COL.steel, o * .05, .02, -.424 * .93, Math.PI);
  for (const z of [-.3, .3]) up.bolt(o * .52, .14, z, .045, { rx: 0, rz: o * -1.45 });
  lo.pl(.76, .82, .78, .12, COL.orange, 0, -.52, 0, { top: [.8, .84] }); taped(lo, .77, .22, .79, -.44, 5);
  lo.pl(.14, .56, .5, .05, COL.orangeDark, o * .4, -.52, 0).piston([o * .5, -.24, 0], [o * .5, -.86, 0], .07).pl(.16, .1, .24, .03, COL.dark, o * .46, -.24, 0).pl(.16, .1, .24, .03, COL.dark, o * .46, -.84, 0)
    .pl(.46, .4, .1, .04, COL.orangeLite, 0, -.72, -.4).paint(chips(.6, .26, 6, 21 + o, .06), COL.steel, 0, -.77, .396)
    .cyl(.28, .31, .2, COL.black, 0, -1.0, 0).add(ringed(.3, .04), COL.steel, 0, -.97, 0, Math.PI / 2);
  // a steel fist: palm, three thick fingers and a thumb
  lo.pl(.86, .36, .62, .09, COL.dark, 0, -1.24, -.02).pl(.6, .22, .1, .04, COL.steel, 0, -1.22, -.34);
  for (let i = -1; i < 2; i++) lo.pl(.26, .3, .34, .06, COL.steel, i * .295, -1.26, .32).pl(.25, .34, .24, .055, COL.chrome, i * .295, -1.5, .34, { rx: .25 }).pl(.24, .18, .3, .05, COL.steel, i * .295, -1.58, .12).cyl(.055, .055, .27, COL.dark, i * .295, -1.38, .42, 0, 0, Math.PI / 2);
  lo.pl(.2, .4, .26, .06, COL.steel, o * -.47, -1.24, .14).pl(.2, .26, .22, .05, COL.chrome, o * -.43, -1.44, .26, { rx: -.5 });
  return armOn(mat, up, lo, -.84, [-1.4, 0]);
}
function breakerWorn(mat, side) { // the same arm, rebuilt to fit a boy
  const o = side, up = new Builder(), lo = new Builder();
  up.pl(.24, .2, .25, .045, COL.orange, o * .022, .022, 0, { top: [.78, .82] }).pl(.262, .05, .272, .016, COL.orangeDark, o * .025, -.066, 0).pl(.06, .125, .17, .022, COL.orangeLite, o * .13, .02, 0, { top: [1, .8], rz: o * .14 })
    .hub(o * .15, .005, 0, .04, .045, COL.dark, o).cyl(.055, .06, .2, COL.dark, 0, -.16, 0).add(ringed(.06, .012, 12, 4), COL.black, 0, -.13, 0, Math.PI / 2).piston([o * .07, -.07, .04], [o * .07, -.28, .03], .024).piston([o * .07, -.07, -.045], [o * .07, -.28, -.03], .024)
    .hub(o * .012, ELBOW, 0, .078, .185, COL.black, o);
  lo.pl(.212, .23, .22, .036, COL.orange, 0, -.13, 0, { top: [.82, .84] }); taped(lo, .213, .062, .221, -.108, 4);
  lo.pl(.04, .15, .14, .014, COL.orangeDark, o * .112, -.135, 0).piston([o * .138, -.065, 0], [o * .138, -.215, 0], .022).cyl(.072, .08, .045, COL.black, 0, -.255, 0).pl(.2, .1, .15, .026, COL.dark, 0, -.31, -.005);
  for (let i = -1; i < 2; i++) lo.pl(.061, .078, .085, .016, COL.steel, i * .068, -.318, .07).pl(.058, .085, .06, .014, COL.chrome, i * .068, -.376, .074, { rx: .25 }).pl(.056, .045, .075, .012, COL.steel, i * .068, -.396, .02);
  lo.pl(.046, .1, .062, .015, COL.steel, o * -.11, -.312, .03).pl(.046, .062, .052, .012, COL.chrome, o * -.102, -.36, .06, { rx: -.5 }).paint(chips(.17, .08, 5, 5, .017), COL.steel, 0, -.19, .1105);
  return armOn(mat, up, lo, ELBOW, [HAND, 0], inkThin);
}
const FOOT = [[-.44, -.53], [-.46, -.4], [-.34, -.24], [-.14, -.18], [.16, -.18], [.36, -.3], [.58, -.36], [.62, -.44], [.62, -.53]]; // the Loader's boot from the side
function loaderLeg(mat, side) { // { leg, shin }: hip at 0, knee at -.55 and the ground at -1.08
  const o = side, up = new Builder(), lo = new Builder();
  up.cyl(.17, .19, .5, COL.dark, 0, -.22, 0).add(ringed(.19, .035), COL.black, 0, -.12, 0, Math.PI / 2).pl(.5, .44, .56, .1, COL.orange, 0, -.4, 0, { low: [.86, .86] }).pl(.12, .3, .36, .04, COL.orangeDark, o * .27, -.38, 0).bolt(o * .33, -.38, 0, .06, { rx: 0, rz: o * -Math.PI / 2 })
    .piston([0, -.05, -.26], [0, -.62, -.3], .065).hub(o * .02, -.57, 0, .19, .5, COL.black, o).paint(chips(.36, .28, 6, 31 + o, .05), COL.steel, 0, -.36, .276);
  lo.cyl(.16, .19, .3, COL.dark, 0, -.14, 0).add(ringed(.19, .035), COL.black, 0, -.13, 0, Math.PI / 2).pl(.4, .3, .14, .05, COL.orangeDark, 0, -.13, .2, { rx: -.22, top: [.8, 1] }).add(slab(FOOT, .6, .05), COL.orange).pl(.66, .09, 1.14, .03, COL.black, 0, -.5, .08)
    .pl(.62, .19, .24, .06, COL.steel, 0, -.42, .56, { top: [.9, .8] }).paint(stripes(.5, .1, 5), COL.black, o * .303, -.36, .02, o * Math.PI / 2).pl(.4, .14, .12, .04, COL.dark, 0, -.36, -.44);
  return { leg: up.mesh(mat), shin: lo.mesh(mat) };
}
function breakerLeg(mat, side) { // the Loader's leg, rebuilt to fit a boy
  const o = side, up = stub(new Builder()), lo = new Builder(), k = .54;
  up.cyl(.07, .07, .1, COL.dark, 0, -.14, 0).pl(.18, .13, .195, .032, COL.orange, 0, -.185, 0, { low: [.86, .86] }).pl(.04, .09, .13, .014, COL.orangeDark, o * .096, -.18, 0).bolt(o * .117, -.18, 0, .02, { rx: 0, rz: o * -Math.PI / 2 }).hub(o * .01, -.285, 0, .066, .185, COL.black, o);
  lo.cyl(.06, .072, .12, COL.dark, 0, -.07, 0).pl(.17, .15, .16, .03, COL.orange, 0, -.1, -.005, { top: [.82, .84] }); taped(lo, .172, .04, .162, -.098, 4, -.005);
  lo.pl(.15, .1, .05, .018, COL.orangeLite, 0, -.055, .082, { rx: -.2, top: [.8, 1] }).add(slab(FOOT.map(([z, y]) => [z * k * 1.02 - .01, y * k - .008]), .205, .02), COL.orange).pl(.225, .034, .37, .012, COL.black, 0, -.284, .036).pl(.21, .066, .085, .022, COL.steel, 0, -.24, .188, { top: [.9, .8] }).piston([o * .096, -.05, -.06], [o * .1, -.2, -.07], .02);
  return { leg: up.mesh(mat, inkThin), shin: lo.mesh(mat, inkThin) };
}

// ---------- Swift: slim white shells and blades ----------
function blade(b, from, to, x, y, z, len) { // a curved sword: white blade with a teal edge
  const cut = (pts, d, color) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); s.quadraticCurveTo(...pts[1]); s.quadraticCurveTo(...pts[2]); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -d / 2); g.rotateY(-Math.PI / 2); g.rotateX(Math.PI); b.add(g, color, x, y, z, 0, 0, 0, 1, len, len); };
  cut([[-.09, 0], [-.2, .62, .16, 1.12], [.02, .55, .07, 0]], .028, from); cut([[.07, .05], [.02, .55, .16, 1.1], [.07, .55, .11, .05]], .04, to); cut([[-.04, .1], [-.1, .5, .02, .82], [-.02, .5, -.01, .1]], .034, COL.steel);
}
function swiftArm(mat, side, len = .56) { // the same arm on the Courier and on him. len: blade length
  const o = side, up = new Builder(), lo = new Builder(), cap = new Form([[.128, .03, .035, o * .01], [.112, .085, .095, o * .01], [.05, .13, .14, o * .008], [-.03, .132, .142], [-.075, .118, .128]]), arm = new Form([[-.03, .06, .066], [-.055, .088, .094], [-.13, .087, .093], [-.21, .07, .075], [-.24, .058, .062]]);
  up.add(cap.geo(16), COL.white).add(cap.patch(-Math.PI, Math.PI, -.062, -.03, .008, { square: true, nu: 16 }), COL.teal).add(cap.patch(o * 1.57 - .5, o * 1.57 + .5, .0, .075, .01), COL.shell)
    .add(slab([[-.03, .1], [-.13, .17], [-.25, .2], [-.17, .1], [-.11, .03]], .035, .008), COL.white, o * .05, 0, 0, 0, o * .2, 0).add(slab([[-.08, .1], [-.21, .175], [-.14, .09]], .045, .006), COL.teal, o * .05, 0, 0, 0, o * .2, 0)
    .cyl(.046, .05, .22, COL.dark, 0, -.16, 0).pl(.1, .1, .105, .022, COL.shell, 0, -.17, 0, { low: [.8, .84] }).hub(o * .004, ELBOW, 0, .064, .15, COL.teal, o);
  lo.add(arm.geo(14), COL.white).add(arm.patch(-.55, .55, -.2, -.07, .008), COL.shell).add(arm.patch(o * 1.57 - .42, o * 1.57 + .42, -.19, -.055, .016), COL.tealDark).pl(.045, .1, .09, .014, COL.dark, o * .098, -.115, .01).bolt(o * .124, -.085, .01, .015, { rx: 0, rz: o * -Math.PI / 2 }).bolt(o * .124, -.145, .01, .015, { rx: 0, rz: o * -Math.PI / 2 })
    .cyl(.044, .044, .06, COL.dark, 0, -.255, 0).add(ringed(.05, .01, 12, 4), COL.teal, 0, -.25, 0, Math.PI / 2).pl(.098, .08, .1, .02, COL.dark, 0, -.305, 0).pl(.104, .05, .03, .01, COL.white, 0, -.295, .055);
  for (let i = -1; i < 2; i++) lo.pl(.031, .062, .038, .008, COL.white, i * .034, -.348, .042).pl(.03, .03, .056, .008, COL.dark, i * .034, -.372, .012); lo.pl(.028, .06, .034, .008, COL.white, o * -.058, -.32, .034, { rx: -.3 });
  blade(lo, COL.white, COL.teal, o * .124, -.05, .02, len); return armOn(mat, up, lo, ELBOW, [-.6, .03], inkThin);
}
const SPRING = [[0, 0], [-.05, -.12], [-.13, -.26], [-.1, -.42], [.05, -.505], [.2, -.5]]; // its running blade, as [z, y]
const runner = (b, k) => b.add(strand(SPRING.map(([z, y]) => [0, y * k, z * k]), u => [lerp1(.05, .066, u) * k, .021 * k], () => [0, .8, 1], { n: 12, seg: 8 }), COL.tealDark).add(strand(SPRING.map(([z, y]) => [0, y * k, (z + .012) * k]), u => [.022 * k, .021 * k], () => [0, .8, 1], { n: 12, seg: 4 }), COL.teal).pl(.15 * k, .035 * k, .19 * k, .01 * k, COL.black, 0, -.535 * k, .13 * k).pl(.13 * k, .06 * k, .1 * k, .015 * k, COL.dark, 0, -.02 * k, -.01 * k); // a springy running blade
function courierLeg(mat, side) { // hip at 0, knee at -.42
  const o = side, up = new Builder(), f = new Form([[.0, .06, .07], [-.05, .094, .112, 0, .005], [-.16, .098, .118, 0, .008], [-.3, .075, .088, 0, .004], [-.34, .058, .066]]);
  up.cyl(.05, .05, .42, COL.dark, 0, -.2, 0).add(f.geo(14), COL.white).add(f.patch(o * 1.5 - .5, o * 1.5 + .5, -.27, -.07, .01), COL.tealDark).add(f.patch(-.5, .5, -.29, -.08, .008), COL.shell).hub(0, -.42, 0, .068, .16, COL.teal, o);
  return { leg: up.mesh(mat, inkThin), shin: runner(new Builder().add(slab([[.075, .1], [.1, .02], [.07, -.18], [.02, -.21], [-.05, -.14], [-.05, -.04], [.03, .03]], .13, .02), COL.white).add(slab([[.085, .085], [.108, .02], [.085, -.09], [.075, .02]], .06, .006), COL.teal), 1).mesh(mat, inkThin) };
}
function swiftLeg(mat, side) { // the Courier's leg, cut down to fit a boy
  const o = side, f = new Form([[-.1, .055, .062], [-.125, .07, .08], [-.18, .068, .078], [-.245, .052, .06]]), up = stub(new Builder()).cyl(.042, .042, .2, COL.dark, 0, -.17, 0).add(f.geo(14), COL.white).add(f.patch(o * 1.5 - .5, o * 1.5 + .5, -.225, -.13, .008), COL.tealDark).hub(0, -.285, 0, .053, .13, COL.teal, o);
  return { leg: up.mesh(mat, inkThin), shin: runner(new Builder().add(slab([[.05, .06], [.068, .01], [.048, -.11], [.01, -.125], [-.035, -.08], [-.035, -.02], [.02, .02]], .1, .014), COL.white).add(slab([[.058, .05], [.074, .01], [.058, -.05], [.05, .01]], .045, .004), COL.teal), .555).mesh(mat, inkThin) };
}

// ---------- Volt: copper coils and cables ----------
const GLOW = new THREE.MeshBasicMaterial({ color: 0xfffbd0 });
const coil = (b, n, r, w, y, step, col = COL.copper, seg = 14) => { for (let i = 0; i < n; i++) b.add(ringed(r, w, seg), col, 0, y - i * step, 0, Math.PI / 2); return b; };
const insulator = (b, x, y, z, k = 1, rz = 0) => { const s = Math.sin(rz), c = Math.cos(rz), at = h => [x - s * h * k, y + c * h * k, z]; for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry((.028 - i * .004) * k, (.046 - i * .006) * k, .026 * k, 12), COL.white, ...at(.018 + i * .03), 0, 0, rz); return b.add(new THREE.SphereGeometry(.024 * k, 8, 6), COL.steel, ...at(.112)); }; // a stack of china discs, as on a power pole
function voltArm(mat, side) { // the same arm on the Welder and on him, with a two-pronged spark gap for a hand
  const o = side, cap = new Form([[.118, .03, .03], [.1, .09, .09], [.04, .124, .124], [-.04, .122, .122], [-.07, .108, .108]]), up = new Builder().add(cap.geo(16), COL.volt).add(cap.patch(-Math.PI, Math.PI, -.058, -.028, .008, { square: true, nu: 16 }), COL.black);
  insulator(up, o * .035, .095, 0, 1.05, o * -.2); up.bolt(o * .118, .03, 0, .026, { rx: 0, rz: o * -Math.PI / 2 })
    .cyl(.042, .042, .24, COL.black, 0, -.15, 0); coil(up, 4, .057, .017, -.1, .037, COL.copper, 12); up.hub(o * .006, ELBOW, 0, .068, .175, COL.dark, o).cyl(.05, .05, .19, COL.volt, 0, ELBOW, 0, 0, 0, Math.PI / 2)
    .add(hose([[o * .05, .02, -.09], [o * .085, -.12, -.15], [o * .035, -.27, -.075]], .017, 8), COL.cable).add(hose([[o * .02, .02, -.1], [o * .03, -.12, -.17], [o * .0, -.27, -.08]], .012, 8), COL.red);
  const lo = new Builder().pl(.168, .075, .168, .03, COL.volt, 0, -.068, 0, { low: [.92, .92] }).cyl(.042, .042, .2, COL.black, 0, -.17, 0); coil(lo, 3, .064, .02, -.128, .042, COL.copper, 12);
  for (const s of [-1, 1]) lo.pl(.024, .15, .06, .008, COL.dark, s * .083, -.17, 0); lo.pl(.142, .052, .142, .02, COL.volt, 0, -.252, 0, { low: [.86, .86] }).pl(.112, .045, .092, .014, COL.dark, 0, -.292, 0)
    .add(hose([[o * -.055, -.05, -.06], [o * -.105, -.16, -.085], [o * -.045, -.27, -.045]], .014, 8), COL.red);
  for (const s of [-1, 1]) lo.pl(.03, .105, .05, .01, COL.steel, s * .048, -.345, 0, { rz: s * .32 }).pl(.027, .075, .042, .009, COL.chrome, s * .046, -.408, 0, { rz: s * -.5, low: [.7, .5] }).cyl(.016, .016, .056, COL.copper, s * .062, -.375, 0, Math.PI / 2, 0, 0);
  const A = armOn(mat, up, lo, ELBOW, [-.38, 0], inkThin), spark = new THREE.Mesh(new THREE.IcosahedronGeometry(.027, 1), GLOW); spark.position.y = -.375; A.fore.add(spark); return A;
}

// ---------- Magnet: a cable drum and a horseshoe ----------
const U = (r, q, leg) => { const s = new THREE.Shape(); s.moveTo(-r, -leg); s.lineTo(-r, 0); s.absarc(0, 0, r, Math.PI, 0, true); s.lineTo(r, -leg); s.lineTo(q, -leg); s.lineTo(q, 0); s.absarc(0, 0, q, 0, Math.PI, false); s.lineTo(-q, -leg); return s; };
function horseshoe(b, y, k = 1) { // red, with bare steel ends
  const cut = (s, d, col, dy) => { const g = new THREE.ExtrudeGeometry(s, { depth: d - .012 * k, bevelEnabled: true, bevelSize: .006 * k, bevelThickness: .006 * k, bevelOffset: -.006 * k, bevelSegments: 1, curveSegments: 8 }); g.translate(0, 0, -(d - .012 * k) / 2); b.add(g, col, 0, dy, 0); };
  cut(U(.098 * k, .042 * k, .07 * k), .096 * k, COL.red, y - .055 * k); for (const s of [-1, 1]) b.pl(.06 * k, .055 * k, .1 * k, .01 * k, COL.chrome, s * .07 * k, y - .148 * k, 0).pl(.062 * k, .014 * k, .102 * k, .004 * k, COL.black, s * .07 * k, y - .118 * k, 0); return b;
}
function magnetArm(mat, side) { // the Foreman's magnet, rebuilt to fit a boy
  const o = side, up = new Builder(), lo = new Builder();
  up.pl(.225, .185, .235, .05, COL.red, o * .015, .025, 0, { top: [.76, .8] }).pl(.244, .04, .252, .014, COL.dark, o * .015, -.062, 0).pl(.12, .03, .17, .012, COL.chrome, o * .06, .12, 0, { rz: o * -.32 }).hub(o * .128, .012, 0, .045, .035, COL.steel, o)
    .cyl(.05, .055, .22, COL.dark, 0, -.16, 0).piston([o * .07, -.07, .035], [o * .07, -.28, .025], .022).piston([o * -.07, -.07, .035], [o * -.07, -.28, .025], .022).hub(o * .006, ELBOW, 0, .072, .175, COL.black, o).paint(stripes(.13, .035, 4), COL.yellow, o * .015, .02, .1125);
  lo.cyl(.088, .088, .1, COL.cable, 0, -.105, -.01, 0, 0, Math.PI / 2); for (const x of [-.03, 0, .03]) lo.add(ringed(.09, .013, 16, 4), COL.steel, x, -.105, -.01, 0, Math.PI / 2); // cable wound on its drum
  for (const s of [-1, 1]) lo.cyl(.108, .108, .02, COL.red, s * .062, -.105, -.01, 0, 0, Math.PI / 2).cyl(.05, .05, .026, COL.dark, s * .064, -.105, -.01, 0, 0, Math.PI / 2); lo.bolt(o * .08, -.105, -.01, .022, { rx: 0, rz: o * -Math.PI / 2 })
    .pl(.13, .08, .125, .022, COL.red, 0, -.215, 0, { low: [.8, .8] }).cyl(.045, .05, .04, COL.chrome, 0, -.265, 0).pl(.07, .03, .07, .01, COL.dark, 0, -.285, 0);
  horseshoe(lo, -.285); return armOn(mat, up, lo, ELBOW, [-.38, 0], inkThin);
}
const fin = (pts, wide) => { const g = slab(pts, wide, wide * .2), P = g.attributes.position, top = Math.max(...pts.map(q => q[1])); for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) * lerp1(1.25, .12, clamp01(P.getY(i) / top))); g.computeVertexNormals(); return g; }; // thins out towards its tip
const swiftFin = (b, s, x, y, z, { out = .1, k = 1 } = {}) => { // the fin on the side of the Courier's helmet, which makes his Swift ears. s: 1 for left, -1 for right. out: how far it leans away from the head, k: its length
  const cut = pts => pts.map(([u, v]) => [u * k, v * k]), tilt = s * -out;
  return b.cyl(.088, .078, .055, COL.white, s * x, y, z, 0, 0, s * -Math.PI / 2).cyl(.056, .056, .065, COL.teal, s * (x + .01), y, z, 0, 0, Math.PI / 2)
    .add(fin(cut([[0, .035], [-.08, .195], [-.28, .495], [-.15, .155], [-.08, .005]]), .05), COL.white, s * (x + .02), y, z, 0, 0, tilt).add(fin(cut([[-.08, .005], [-.15, .135], [-.34, .285], [-.18, .045]]), .042), COL.teal, s * (x + .03), y, z, 0, 0, tilt * 1.5);
};
