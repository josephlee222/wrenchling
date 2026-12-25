// The people and things that only the story has, built from the same shapes as the boy and the robots (site/art-*.js).
// node godot/tools/export.js cast   opens the browser game, runs this file in it, and writes models/suzu.glb, nine.glb and story.glb.
// Suzu has the same joints as the boy, so every pose in data/story.json fits both of them.
'use strict';
self.castModels = (() => {
Object.assign(COL, { denim: 0x33509c, denimDark: 0x22356f, shirt: 0xfff0d8, shirtDark: 0xe9cfa8, wood: 0x8a5a38, woodDark: 0x5f3b26, woodLite: 0xb98452, paperLamp: 0xffe9b8, concrete: 0xb9b3ad, concreteDark: 0x948d8c, tram: 0xf3e6cd, tramRed: 0xc9352f, pane: 0xffd98a });

// ---------- Suzu ----------
const SUZU_FACES = { calm: { brow: [0, .02], eye: 1, mouth: 'smile' }, shut: { brow: [0, .02], eye: 0, mouth: 'smile' }, glad: { brow: [-.012, -.08], eye: 1, mouth: 'grin' }, shout: { brow: [.02, .26], eye: 1.05, mouth: 'shout' }, worry: { brow: [-.01, -.3], eye: 1, mouth: 'small' } };
function suzuFace(f) { // the same way of drawing as faceTex in art-boy.js, with longer lashes and without his plaster and grease
  const S = 2560; return canvasTex(FACE.x * 2 * S, (FACE.y1 - FACE.y0) * S, (c, W, H) => {
    c.translate(W / 2, FACE.y1 * S); c.scale(S, -S); c.lineCap = c.lineJoin = 'round'; const dark = '#2a1830', ink = '#7a2c2a';
    const line = (w, col, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); c.stroke(); };
    const fill = (col, draw) => { c.fillStyle = col; c.beginPath(); draw(); c.fill(); }, oval = (col, x, y, rx, ry, r = 0) => fill(col, () => c.ellipse(x, y, rx, ry, r, 0, 7));
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * .092, .2); c.scale(s, 1); // from here on +x points to the outside of her face
      const h = .06 * Math.max(.1, f.eye), by = .1 - f.brow[0], t = f.brow[1];
      line(.0085, dark, -.044, by - t * .05, .004, by + .016, .05, by + t * .05 - .006); // slim brows
      if (!f.eye) { line(.0105, dark, -.042, -.006, .002, -.034, .05, -.002); line(.006, dark, .044, -.006, .056, -.004, .064, .004); }
      else {
        const white = () => { c.moveTo(-.041, -.004); c.bezierCurveTo(-.038, h * 1.12, .032, h * 1.22, .05, h * .34); c.bezierCurveTo(.05, -h * .6, .03, -.06, .002, -.06); c.bezierCurveTo(-.024, -.06, -.04, -.042, -.041, -.004); };
        fill('#fffdf8', white); c.save(); c.beginPath(); white(); c.clip();
        const g = c.createLinearGradient(0, .055, 0, -.062); g.addColorStop(0, '#3a1a10'); g.addColorStop(.45, '#a24a14'); g.addColorStop(.8, '#f08a24'); g.addColorStop(1, '#ffcb62'); // the family's amber eyes
        oval('#2a130f', 0, -.003, .035, .055); oval(g, 0, -.004, .0305, .05); oval('#1d0f18', 0, .003, .0128, .021); oval('rgba(255,236,160,.75)', 0, -.039, .017, .0085);
        const sh = c.createLinearGradient(0, h, 0, h - .034); sh.addColorStop(0, 'rgba(52,34,86,.6)'); sh.addColorStop(1, 'rgba(52,34,86,0)'); c.fillStyle = sh; c.fillRect(-.06, h - .05, .12, .07);
        oval('#fff', -s * .013, .021, .012, .0155, s * .3); oval('#fff', s * .014, -.026, .0058, .0072); c.restore();
        fill(dark, () => { c.moveTo(-.047, -.008); c.bezierCurveTo(-.042, h * 1.22, .032, h * 1.4, .054, h * .42); c.lineTo(.072, h * .5); c.quadraticCurveTo(.062, h * .16, .05, -.004); c.bezierCurveTo(.046, h * .9, -.028, h * .98, -.047, -.008); }); // lashes, with a wing at the outside
        line(.0055, dark, .048, h * .62, .06, h * .78, .069, h * .98); line(.0036, 'rgba(120,62,40,.6)', -.024, h * 1.26, .01, h * 1.48, .042, h * 1.08); line(.0036, 'rgba(60,34,50,.75)', .014, -.0625, .03, -.058, .039, -.043);
      }
      c.restore(); oval('rgba(255,104,92,.34)', s * .135, .128, .027, .013);
    }
    const y = .09, m = f.mouth;
    if (m === 'smile') line(.0058, ink, -.026, y + .005, .0, y - .014, .026, y + .005);
    else if (m === 'small') line(.006, ink, -.017, y - .006, 0, y + .007, .017, y - .006);
    else { const wide = m === 'shout' ? .031 : .036, deep = m === 'shout' ? .05 : .032, open = () => { c.moveTo(-wide, y + .011); c.quadraticCurveTo(0, y + (m === 'shout' ? .02 : .003), wide, y + .011); c.bezierCurveTo(wide * .92, y - deep, -wide * .92, y - deep, -wide, y + .011); }; fill('#9d2b2d', open); c.save(); c.beginPath(); open(); c.clip(); oval('#ff8d7a', 0, y - deep * .75, .021, .013); c.fillStyle = '#fffdf8'; c.fillRect(-.05, y + .001, .1, .02); c.restore(); c.strokeStyle = ink; c.lineWidth = .0055; c.beginPath(); open(); c.stroke(); }
  });
}
// [direction, height of its root, how far it falls, how far its tip stands out, half width, sideways bend]
const SUZU_LOCKS = [
  [1.32, .72, 1.36, .03, .058, -.12], [-1.32, .72, 1.36, .03, .058, .12], [1.62, .74, 1.12, .03, .066, -.06], [-1.62, .74, 1.12, .03, .066, .06], // beside her cheeks
  [.98, .98, .86, .045, .08, .22], [.62, 1.04, .8, .05, .084, .3], [.22, 1.06, .7, .055, .08, .34], [-.12, 1.06, .62, .052, .07, -.24], [-.48, 1.04, .78, .05, .084, -.3], [-.92, .98, .84, .045, .08, -.24], // fringe
  [2.05, .7, .72, .012, .09, .5], [-2.05, .7, .72, .012, .09, -.5], [2.55, .5, .52, .012, .09, .3], [-2.55, .5, .52, .012, .09, -.3], [3.1, .35, .42, .012, .09, 0] // swept back
];
function suzuHair(b) {
  b.add(shell(.02, 0, Math.PI * 2, HAIRLINE, 1.55, 24, 6), COL.hair);
  const lock = w => u => { const k = u < .3 ? lerp1(.74, 1, smooth1(u / .3)) : (1 - (u - .3) / .7) ** .85; return [w * k, w * .42 * k]; }, o = { from: COL.hair, to: COL.hairTip, n: 7 };
  for (const [az, el, fall, lift, w, bend] of SUZU_LOCKS) b.add(strand([0, .25, .5, .75, 1].map(u => around(az + bend * u * u, el - fall * u, .012 + w * .3 * Math.sin(Math.min(1, u * 1.3) * Math.PI) + lift * u ** 1.35)), lock(w), fromHead, o));
  for (const [x, dz, w, l] of [[0, 0, .105, 1], [.075, .02, .075, .86], [-.075, .02, .075, .9], [.03, -.05, .07, .74], [-.04, -.05, .07, .8]]) // her ponytail
    b.add(strand([[x * .3, .5, -.2], [x * .8, .56, -.34], [x * 1.3, .4, -.45 + dz], [x * 1.5, .4 - .32 * l, -.4 + dz], [x * 1.2, .4 - .62 * l, -.3 + dz]], u => { const k = u < .25 ? lerp1(.5, 1, smooth1(u / .25)) : (1 - (u - .25) / .75) ** .7; return [w * k, w * .62 * k]; }, () => [0, .3, -1], { from: COL.hair, to: COL.hairTip, n: 10, seg: 8 }));
  // a red kerchief, like his scarf, knotted on top. The bell on it is her name: suzu is a small bell
  b.add(strand(Array.from({ length: 16 }, (_, i) => { const az = i / 16 * Math.PI * 2, f = (Math.cos(az) + 1) / 2; return around(az, lerp1(.12, 1.02, f), lerp1(.03, .068, smooth1(f * 1.6))); }), u => { const f = (Math.cos(u * Math.PI * 2) + 1) / 2; return [lerp1(.045, .072, f), .016]; }, fromHead, { loop: true, n: 26, seg: 6 }), COL.red);
  const p = around(0, 1.05, .085); b.add(new THREE.SphereGeometry(.042, 10, 8), COL.red, ...p); for (const s of [-1, 1]) b.add(strand([p, [p[0] + s * .07, p[1] + .075, p[2] - .005], [p[0] + s * .15, p[1] + .085, p[2] - .03]], u => [.012 + .034 * Math.sin(Math.min(1, u * 1.15 + .12) * Math.PI), .011], () => [0, .4, 1], { n: 6, seg: 6 }), COL.red);
  const q = [-.2, .5, -.23]; b.sph(.05, COL.yellow, ...q).add(ringed(.05, .008, 14, 4), COL.copper, ...q, Math.PI / 2).box(.05, .012, .012, COL.black, q[0] - .012, q[1] - .026, q[2] + .044).cyl(.012, .012, .04, COL.red, q[0] + .01, q[1] + .06, q[2]);
  b.add(ringed(.056, .02, 12, 6), COL.red, 0, .52, -.235, .5);
}
function suzuHead(mat) {
  const b = new Builder().add(new Form([[-.12, .062, .06], [.02, .062, .06], [.1, .084, .076]], 1).geo(14), COL.skin).add(shell(0, 0, Math.PI * 2, SKULL[2], SKULL[3], SKULL[0], SKULL[1], { calm: .96 }), COL.skin);
  for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(.05, 10, 8), COL.skin, s * .26, .213, -.008, 0, s * .35, s * -.12, .5, 1.12, .82); suzuHair(b);
  const art = Object.fromEntries(Object.entries(SUZU_FACES).map(([k, f]) => [k, suzuFace(f)])), face = new THREE.Mesh(shell(.0016, GRID[0] * -6, GRID[0] * 6, SKULL[2] + GRID[1] * 3, SKULL[2] + GRID[1] * 13, 12, 10, { calm: .96, uv: ([x, y]) => [clamp01(x / FACE.x / 2 + .5), clamp01((y - FACE.y0) / (FACE.y1 - FACE.y0))] }), new THREE.MeshToonMaterial({ map: art.calm, transparent: true, gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: -1 }));
  const g = new THREE.Group(), m = b.mesh(mat, inkThin); m.receiveShadow = false; g.add(m, face); g.scale.setScalar(.96); return { g, face, art };
}
function suzuArm(mat, side) { // a rolled-up shirt sleeve, a bare forearm and a work glove
  const o = side, up = new Builder().add(new Form([[.085, .02, .022, -o * .01], [.072, .054, .06, -o * .01], [.03, .084, .09], [-.05, .084, .09], [-.15, .08, .085], [-.19, .078, .082]]).geo(16), COL.shirt).add(new Form([[-.165, .082, .086], [-.175, .092, .096], [-.225, .09, .094], [-.235, .076, .08]], 1).geo(16), COL.shirtDark).add(new Form([[-.2, .052, .055], [-.27, .05, .052], [-.32, .052, .054], [-.35, .044, .046]]).geo(12), COL.skin);
  const lo = new Builder().add(new Form([[.03, .044, .046], [-.02, .052, .054], [-.09, .056, .058], [-.18, .046, .048], [-.24, .042, .044]]).geo(12), COL.skin); gloveOn(lo, side);
  const arm = joint(null, 0, 0, 0, up.mesh(mat, inkThin)), fore = joint(arm, 0, -.31, 0, lo.mesh(mat, inkThin)); return { arm, fore, tip: joint(fore, 0, HAND, 0) };
}
function suzuLeg(mat, side) { // long dungarees over work boots: hip 0, knee -.38 and the ground .41 below that
  const b = new Builder().add(new Form([[.05, .07, .09, 0, 0, 2.3], [0, .096, .115, 0, 0, 2.3], [-.1, .1, .112, 0, 0, 2.2], [-.24, .086, .094], [-.38, .078, .084], [-.41, .066, .07]]).geo(16), COL.denim), lo = new Builder();
  if (side > 0) b.add(new Form([[-.24, .086, .094], [-.38, .078, .084]], 2).patch(-.6, .6, -.36, -.26, .008), COL.red).add(new Form([[-.24, .086, .094], [-.38, .078, .084]], 2).patch(-.38, .38, -.335, -.285, .013), COL.cream); // a patch on her knee
  lo.add(new Form([[.04, .06, .064], [0, .078, .084], [-.1, .08, .086], [-.2, .084, .092], [-.215, .09, .098], [-.25, .09, .098], [-.258, .076, .084]]).geo(16), COL.denim).add(new Form([[-.206, .087, .095], [-.212, .096, .104], [-.252, .096, .104], [-.26, .084, .092]], 1).geo(16), COL.denimDark);
  const boot = new Form([[-.24, .066, .074, 0, -.004], [-.29, .07, .09, 0, .012], [-.32, .08, .124, 0, .036, 2.2], [-.36, .088, .146, 0, .048, 2.4], [-.38, .088, .148, 0, .049, 2.4]]); lo.add(boot.geo(16), COL.leatherDark).add(boot.patch(-.6, .6, -.37, -.325, .007), COL.leather).add(new Form([[-.37, .09, .148, 0, .049, 2.4], [-.376, .098, .158, 0, .049, 2.4], [-.4, .098, .158, 0, .049, 2.4], [-.41, .09, .15, 0, .049, 2.4]], 1).geo(16), COL.sole);
  return { leg: b.mesh(mat, inkThin), shin: lo.mesh(mat, inkThin) };
}
function makeSuzu() {
  const mat = toonMat(null, true), root = new THREE.Group(), hips = joint(root, 0, .84, 0), J = { hips }, seat = new Builder(), b = new Builder(), PI = Math.PI;
  const S = new Form([[-.13, .11, .1, 0, 0, 2.4], [-.1, .165, .13, 0, -.004, 2.4], [-.03, .178, .14, 0, -.006, 2.4], [.05, .156, .124, 0, 0, 2.3], [.09, .14, .112]]); seat.add(S.geo(20), COL.denim).add(S.patch(-PI, PI, -.03, .012, .012, { square: true, nu: 20 }), COL.leatherDark).rb(.06, .05, .02, .01, COL.steel, ...S.at(0, -.01, .018));
  const bag = (a, w, h, d) => { const p = new V3(...S.at(a, -.05, d / 2 + .008)), n = new V3(Math.sin(a), 0, Math.cos(a)); seat.add(faced(rbox(w, h, d, .02), p, n), COL.leather).add(faced(rbox(w + .012, h * .42, d + .012, .016), p.clone().setY(p.y + h * .32), n), COL.leatherDark); }; bag(1.75, .12, .13, .06); bag(-1.9, .1, .1, .055); hips.add(seat.mesh(mat, inkThin));
  J.torso = joint(hips, 0, .06, 0); const T = new Form([[-.04, .145, .115, 0, 0, 2.3], [.04, .138, .11, 0, 0, 2.3], [.12, .146, .116, 0, .002, 2.3], [.22, .172, .138, 0, .008, 2.4], [.3, .19, .14, 0, .006, 2.5], [.38, .18, .122, 0, 0, 2.4], [.43, .12, .096], [.465, .062, .062]]);
  b.add(T.geo(22), COL.shirt).add(T.patch(-.72, .72, -.03, .25, .012), COL.denim).add(T.patch(PI - .8, PI + .8, -.03, .19, .012), COL.denim).add(T.patch(-.36, .36, .12, .21, .022), COL.denimDark); // the bib of her dungarees, and a pocket on it
  for (const s of [-1, 1]) b.add(strand([T.at(s * .56, .235, .016), T.at(s * .62, .32, .014), T.at(s * .95, .405, .014), T.at(s * 1.9, .41, .012), T.at(PI - s * -.55, .33, .014), T.at(PI - s * -.3, .19, .016)].map(p => p), () => [.024, .009], (x, y, z) => [x, y - .3, z], { n: 12, seg: 4 }), COL.denim).cyl(.016, .016, .012, COL.yellow, ...T.at(s * .56, .235, .026), PI / 2, 0, 0);
  const p = T.at(.12, .21, .03); b.cyl(.009, .009, .11, COL.steel, p[0], p[1] + .01, p[2], 0, 0, -.1).cyl(.014, .014, .05, COL.red, p[0] + .006, p[1] + .06, p[2], 0, 0, -.1); // a screwdriver
  J.torso.add(b.mesh(mat, inkThin)); J.head = joint(J.torso, 0, .5, 0); const h = suzuHead(mat); J.head.add(h.g);
  for (const [n, s] of [['L', 1], ['R', -1]]) { const l = suzuLeg(mat, s), a = suzuArm(mat, s); J['leg' + n] = joint(hips, s * .092, -.05, 0, l.leg); J['shin' + n] = joint(J['leg' + n], 0, -.38, 0, l.shin); a.arm.position.set(s * .215, .35, 0); J.torso.add(a.arm); J['arm' + n] = a.arm; J['fore' + n] = a.fore; J['tip' + n] = a.tip; }
  return { root, J, face: h.face, art: h.art };
}

// ---------- Nine: the Courier he fought, without its ears ----------
function makeNine() { // built by makeCourier itself. Where the fins were, there are only torn plugs
  const m = makeCourier(9), old = m.J.head.children[0], c = new Builder(), stump = new Builder(); m.J.head.remove(old);
  c.add(HELM.geo(20), COL.white).add(HELM.patch(-1.2, 1.2, .1, .235, .01, { bow: .035 }), COL.black).add(HELM.patch(-.62, .62, -.02, .055, .016), COL.tealDark).add(HELM.patch(-.2, .2, .0, .035, .024), COL.dark).add(slab([[.27, .25], [.235, .345], [.1, .45], [-.12, .5], [-.27, .44], [-.12, .4], [.12, .345]], .05, .01), COL.teal);
  for (const s of [-1, 1]) { c.cyl(.088, .078, .04, COL.dark, s * .228, .165, -.02, 0, 0, s * -Math.PI / 2).cyl(.05, .05, .05, COL.black, s * .236, .165, -.02, 0, 0, Math.PI / 2); for (const [y, z, k] of [[.03, .02, COL.red], [-.02, -.03, COL.yellow], [.0, .035, COL.steel]]) c.add(hose([[s * .25, .165 + y, -.02 + z], [s * .3, .16 + y, -.03 + z * 1.6], [s * .325, .11 + y, -.04 + z * 2.4]], .009, 5), k); }
  c.rb(.13, .045, .012, .005, 0xfff6e6, .11, .37, .2, -.7, .35, .35).rb(.045, .046, .014, .005, 0xeac7a4, .11, .3705, .2015, -.7, .35, .35).paint(chips(.3, .2, 7, 41, .03), COL.dark, 0, .06, .285); // a plaster, like the boy's
  m.J.head.add(c.mesh(m.mats.head, inkThin)); m.J.armR.visible = false; m.J.armR.parent.remove(m.J.armR); delete m.J.armR; delete m.J.foreR; delete m.J.tipR; // the arm that he wears now
  stump.cyl(.07, .08, .05, COL.dark, -.415, .5, 0, 0, 0, Math.PI / 2).add(hose([[-.43, .52, .02], [-.5, .5, .04], [-.52, .43, .05]], .012, 5), COL.red).add(hose([[-.43, .48, -.02], [-.49, .45, -.04], [-.5, .38, -.03]], .012, 5), COL.yellow); m.J.body.add(stump.mesh(m.mats.body, inkThin));
  decal(m.J.body, '9', .15, .15, '#fff7e6', '#e5323b', { border: true }, .17, .5, .222, .35, -.05); return m;
}

// ---------- things ----------
const storyMat = toonMat(), solid = (name, b, line = inkThin) => { const g = new THREE.Group(); g.name = name; g.add(b.mesh(storyMat, line)); return g; };
function furniture() { // Grandmother's things, stored in the dark depot
  const out = [];
  { const b = new Builder(); b.pl(1.5, 1.25, .62, .03, COL.wood, 0, .68, 0).pl(1.58, .08, .68, .02, COL.woodDark, 0, 1.34, 0).pl(1.54, .1, .64, .02, COL.woodDark, 0, .05, 0); for (const [y, n] of [[1.12, 3], [.78, 2], [.36, 1]]) for (let i = 0; i < n; i++) { const w = 1.36 / n, x = -.68 + w * (i + .5), h = y < .5 ? .4 : .26; b.pl(w - .05, h, .04, .012, COL.woodLite, x, y, .315).pl(.14, .05, .04, .012, COL.dark, x, y, .345); for (const s of [-1, 1]) b.pl(.05, h * .8, .015, .004, COL.dark, x + s * (w / 2 - .06), y, .34); } out.push(solid('chest', b)); } // a chest with iron corners
  { const b = new Builder(); b.cyl(.62, .6, .07, COL.wood, 0, .36, 0).cyl(.52, .5, .04, COL.woodDark, 0, .31, 0); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .78; b.rod([Math.sin(a) * .44, .3, Math.cos(a) * .44], [Math.sin(a) * .5, 0, Math.cos(a) * .5], .035, COL.woodDark); } b.add(new Form([[.4, .08, .08], [.44, .14, .14], [.53, .15, .15], [.58, .07, .07], [.6, .03, .03]]).geo(12), COL.tealDark, .1, 0, 0).rod([.24, .47, 0], [.34, .55, 0], .022, COL.tealDark).add(ringed(.1, .012, 14, 4), COL.dark, .1, .6, 0); for (const [x, z] of [[-.26, .1], [-.12, -.28]]) b.cyl(.06, .045, .09, COL.cream, x, .44, z).cyl(.045, .045, .01, 0x8fae5a, x, .48, z); out.push(solid('teatable', b)); }
  { const b = new Builder(); b.pl(.42, .06, .42, .015, COL.woodDark, 0, .03, 0).pl(.36, .82, .36, .02, COL.paperLamp, 0, .5, 0).pl(.44, .06, .44, .015, COL.woodDark, 0, .94, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) b.pl(.04, .92, .04, .008, COL.woodDark, x * .19, .48, z * .19); for (const y of [.32, .62]) for (const s of [-1, 1]) b.pl(.38, .02, .02, .004, COL.woodDark, 0, y, s * .185).pl(.02, .02, .38, .004, COL.woodDark, s * .185, y, 0); out.push(solid('lamp', b)); }
  { const b = new Builder(); b.pl(1.1, .16, 1.1, .03, COL.woodDark, 0, .08, 0).pl(.92, .14, .92, .03, COL.wood, 0, .23, 0).paint(sheet([[[-.3, -.2], [.3, -.2], [.3, .2], [-.3, .2]]]), COL.cream, 0, .3015, .02, 0, -Math.PI / 2); for (const s of [-1, 1]) b.paint(sheet([Array.from({ length: 12 }, (_, i) => [Math.cos(i / 6 * Math.PI) * .09, Math.sin(i / 6 * Math.PI) * .15])]), COL.wood, s * .15, .303, .02, 0, -Math.PI / 2); // two small footprints in the dust
    b.pl(.4, .1, .03, .01, COL.yellow, 0, .09, .56).rod([-.42, .3, -.42], [-.42, 1.0, -.42], .03, COL.red).rod([.42, .3, -.42], [.42, 1.0, -.42], .03, COL.red).rod([-.46, 1.0, -.42], [.46, 1.0, -.42], .035, COL.red); out.push(solid('stand', b)); }
  return out;
}
function speaker() { // the Foreman's loudspeaker, on the ground after the fight
  const b = new Builder(), horn = new Form([[0, .13, .13], [.2, .16, .16], [.42, .3, .3], [.55, .5, .5]]); b.add(horn.geo(18), COL.loaderDark, 0, .42, .05, Math.PI / 2 - .25).add(ringed(.5, .045, 22), COL.yellow, 0, .555, .583, -.25).cyl(.16, .2, .3, COL.dark, 0, .39, -.12, Math.PI / 2 - .25, 0, 0).cyl(.17, .13, .12, COL.red, 0, .5, .32, Math.PI / 2 - .25, 0, 0).pl(.7, .14, .5, .03, COL.dark, .05, .07, -.1).add(hose([[0, .4, -.28], [.2, .3, -.5], [.5, .06, -.46], [.8, .04, -.7]], .035), COL.cable).add(hose([[.05, .36, -.28], [-.2, .2, -.55], [-.5, .04, -.4]], .025), COL.red); return solid('speaker', b, ink);
}
const TRACK = { x: -46.5, from: 38, to: -170, h: 2.1, middle: 19, turn: -.12 }; // where the railway runs: north, out over the sea. It is built straight and then turned a little about the middle of the platform, past the crane on its island
function railway() { // the last station, and the line that leaves from it
  const g = new THREE.Group(), line = new THREE.Group(), T = TRACK, b = new Builder(), foot = new Builder(), far = new Builder(), mid_ = (T.from + T.to) / 2, long = T.from - T.to, deck = T.h - .35, pivot = new V3(T.x, 0, T.middle); g.name = 'railway'; line.name = 'line'; line.rotation.y = T.turn; line.position.copy(pivot).sub(pivot.clone().applyAxisAngle(new V3(0, 1, 0), T.turn)); g.add(line);
  far.box(3.2, .5, long, COL.concrete, T.x, deck, mid_).box(3.5, .16, long, COL.concreteDark, T.x, deck + .3, mid_); for (const s of [-1, 1]) far.box(.09, .1, long, COL.dark, T.x + s * .62, T.h + .08, mid_); for (let z = T.from - 3; z > T.to; z -= 9) far.pl(1.5, deck + 1.6, 1.1, .12, COL.concrete, T.x, (deck - 1.6) / 2, z, { top: [1.35, 1] });
  for (let z = T.from - 1; z > -40; z -= 1.3) b.box(2.1, .08, .42, COL.woodDark, T.x, T.h + .01, z);
  b.pl(2.2, .9, .5, .06, COL.red, T.x, T.h + .55, T.from - .6).paint(stripes(2, .3, 6), COL.cream, T.x, T.h + .6, T.from - .86, Math.PI); // where the line ends
  b.pl(4, .5, 28, .08, COL.concrete, T.x + 4, T.h + .35, 19).pl(.3, .04, 27.6, .01, COL.yellow, T.x + 2.5, T.h + .62, 19); for (let z = 7; z < 33; z += 6) b.pl(1, T.h + .3, 1, .08, COL.concreteDark, T.x + 4.4, (T.h + .1) / 2, z); // the platform
  for (const z of [11, 18, 25]) b.rod([T.x + 4.8, T.h + .5, z], [T.x + 4.8, T.h + 3.4, z], .09, COL.tealDark).rod([T.x + 4.8, T.h + 2.7, z], [T.x + 3.4, T.h + 3.3, z], .05, COL.tealDark); b.pl(3.6, .16, 17, .05, COL.red, T.x + 4.1, T.h + 3.5, 18, { rx: 0 }).pl(3.8, .08, 17.3, .02, COL.concreteDark, T.x + 4.1, T.h + 3.62, 18); for (const z of [14, 22]) b.pl(.5, .07, 2, .02, COL.woodLite, T.x + 5.2, T.h + 1.05, z).pl(.07, .5, 2, .02, COL.woodLite, T.x + 5.5, T.h + 1.3, z).pl(.4, .4, .1, .02, COL.dark, T.x + 5.2, T.h + .8, z - .7).pl(.4, .4, .1, .02, COL.dark, T.x + 5.2, T.h + .8, z + .7);
  const from = new V3(-27.5, 2.4, 16.1), to = new V3(T.x + 5.8, 2.6, 24.6).sub(pivot).applyAxisAngle(new V3(0, 1, 0), T.turn).add(pivot), way = to.clone().sub(from), l = way.length(), turn = Math.atan2(way.x, way.z); // the footbridge from the yard goes on to the platform
  for (const [w, h, x, y, k] of [[2.2, .2, 0, 0, 0x8d97a3], [.08, .08, 1.05, 1, COL.yellow], [.08, .08, -1.05, 1, COL.yellow]]) foot.box(w, h, l, k, from.x + way.x / 2 + Math.cos(turn) * x, from.y + way.y / 2 + y, from.z + way.z / 2 - Math.sin(turn) * x, 0, turn, 0); for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) { const p = from.clone().addScaledVector(way, i / 6); foot.box(.07, 1, .07, COL.yellow, p.x + Math.cos(turn) * s * 1.05, p.y + .5, p.z - Math.sin(turn) * s * 1.05, 0, turn, 0); if (i % 2) foot.box(.3, p.y, .3, COL.concreteDark, p.x + Math.cos(turn) * s * .8, p.y / 2, p.z - Math.sin(turn) * s * .8); }
  g.add(foot.mesh(storyMat, ink)); line.add(b.mesh(storyMat, ink), far.mesh(storyMat, ink)); for (const ry of [Math.PI / 2, -Math.PI / 2]) decal(line, '駅', 1.1, 1.1, '#1d7a4a', '#fff7e6', { border: true }, T.x + 5.95 + Math.sign(ry) * .06, T.h + 2.6, 28, ry); line.add(solid('post', new Builder().rod([T.x + 5.95, T.h + .5, 28], [T.x + 5.95, T.h + 3.2, 28], .07, COL.dark))); return g;
}
function train() { // three carriages with lit windows. It stands on the rails at y 0 and goes towards -z
  const g = new THREE.Group(); g.name = 'train';
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Group(), b = new Builder(), glass = new Builder(), L = 11, front = !i, w = 2.7; c.name = 'car' + i; c.position.z = i * (L + .5);
    b.pl(w, 1.05, L, .1, COL.tramRed, 0, 1.0, 0).pl(w + .04, .12, L + .02, .03, COL.cream, 0, 1.56, 0).pl(w - .1, .3, L - .1, .08, COL.tram, 0, 2.72, 0).pl(w - .5, .22, L - .5, .08, COL.concreteDark, 0, 2.95, 0).pl(w - .4, .4, L - 1, .05, COL.dark, 0, .36, 0);
    const posts = [-5.35, -3.4, -1.7, 0, 1.7, 3.4, 5.35]; for (const s of [-1, 1]) for (const z of posts) b.pl(.14, 1.1, z === 0 || Math.abs(z) > 5 ? .3 : .2, .02, COL.tram, s * (w / 2 - .08), 2.1, z); for (const z of [-L / 2 + .08, L / 2 - .08]) for (const x of [-1.2, -.42, .42, 1.2]) b.pl(.16, 1.1, .14, .02, COL.tram, x, 2.1, z);
    for (const z of [-3.6, 3.6]) for (const s of [-1, 1]) for (const d of [-.7, .7]) b.cyl(.34, .34, .14, COL.steel, s * .62, .34, z + d, 0, 0, Math.PI / 2); for (const z of [-2, 2]) b.pl(1.1, .26, .9, .05, COL.dark, 0, 3.12, z); if (i) b.pl(.9, 1.6, .7, .04, COL.black, 0, 1.5, -L / 2 - .2);
    for (const z of [-3.6, 3.6]) b.pl(.6, .1, 2.6, .03, COL.tealDark, -.85, 1.62, z).pl(.1, .5, 2.6, .03, COL.tealDark, -1.12, 1.85, z);
    if (front) { for (const s of [-1, 1]) b.cyl(.17, .17, .1, COL.steel, s * .85, 1.05, -L / 2 - .02, Math.PI / 2, 0, 0); b.pl(1.3, .34, .08, .02, COL.black, 0, 2.72, -L / 2 + .02); const lamps = new Builder(); for (const s of [-1, 1]) lamps.cyl(.13, .13, .06, 0xfff3c4, s * .85, 1.05, -L / 2 - .08, Math.PI / 2, 0, 0); c.add(new THREE.Mesh(lamps.geo(), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }))); }
    glass.box(.03, 1.05, L - .3, COL.pane, -.1, 2.1, 0); c.add(b.mesh(storyMat, ink)); c.add(new THREE.Mesh(glass.geo(), new THREE.MeshBasicMaterial({ color: COL.pane }))); g.add(c); // light behind the windows. It is in the middle, so somebody can stand in front of it on either side
  }
  return g;
}

function castModels() { // returns the same kind of trees as models() in export.js
  const { tree, textures, texture } = EXPORT, id = { t: [0, 0, 0], r: [0, 0, 0, 1], s: [1, 1, 1] }, out = {};
  { const s = makeSuzu(), names = new Map([[s.root, 'suzu'], [s.face, 'face'], ...Object.entries(s.J).map(([k, o]) => [o, k])]); for (const k in s.art) texture(s.art[k], 'suzu_' + k); out.suzu = tree(s.root, names, undefined, 'suzu'); }
  { const m = makeNine(), names = new Map([[m.root, 'nine'], ...Object.entries(m.J).map(([k, o]) => [o, k]), [m.eye, 'eye']]); out.nine = tree(m.root, names, undefined, 'nine'); }
  const wrench = new THREE.Group(); wrench.add(wrenchMesh(storyMat)); wrench.name = 'wrench'; const list = [...furniture(), speaker(), railway(), train(), wrench];
  out.story = { name: 'story', ...id, kids: list.map(o => { const names = new Map(); o.traverse(k => { if (k.name) names.set(k, k.name); }); return tree(o, names, undefined, o.name); }) };
  const mine = {}, rename = o => { if (o.mesh) o.mesh.look = o.mesh.look.replace(/map=(?!suzu_)(\S+)/, (all, n) => 'map=story_' + n); o.kids.forEach(rename); }; Object.values(out).forEach(rename); // so that no painted picture of the game gets lost under one of these
  for (const k in textures) mine[k.startsWith('suzu_') ? k : 'story_' + k] = textures[k];
  return { out, textures: mine };
}
return castModels;
})();
