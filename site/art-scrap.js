// Scrap and vehicles: every loose thing that lies in a heap or stands about in the scenery. art-place.js has the walls and buildings.
'use strict';
// KIT holds a function for every finished model. kit(name) builds it once, and place() copies it into a bigger model as often as you like.
// Grey and white parts take the tint you give. Coloured parts keep their colour. Nothing here uses the game's own random numbers.
const KIT = {}, _kit = {}, kit = name => { if (!KIT[name]) throw new Error('no model called ' + name); return _kit[name] ||= KIT[name](); };
const _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pe = new THREE.Euler(0, 0, 0, 'YXZ'), _pt = new V3(), _ps = new V3(), _pc = new THREE.Color();
function place(b, m, x, y, z, { rx = 0, ry = 0, rz = 0, k = 1, tint } = {}) { // k: its size, a number or [x, y, z]
  if (typeof m === 'string') m = kit(m); const s = Array.isArray(k) ? k : [k, k, k], T = tint === undefined ? null : _pc.set(tint);
  const e = _pm.compose(_pt.set(x, y, z), _pq.setFromEuler(_pe.set(rx, ry, rz)), _ps.set(...s)).elements, turned = (a, i, out, div) => {
    const p = div ? a[i] / s[0] : a[i], q = div ? a[i + 1] / s[1] : a[i + 1], r = div ? a[i + 2] / s[2] : a[i + 2], X = (e[0] * p + e[4] * q + e[8] * r), Y1 = (e[1] * p + e[5] * q + e[9] * r), Z = (e[2] * p + e[6] * q + e[10] * r);
    if (!div) return out.push(X + e[12], Y1 + e[13], Z + e[14]); // a normal: turned, but not made longer
    const l = Math.hypot(X / s[0] || 0, Y1 / s[1] || 0, Z / s[2] || 0), n = Math.hypot(X, Y1, Z); l < 1e-4 ? out.push(0, 0, 0) : out.push(X / n, Y1 / n, Z / n);
  };
  for (let i = 0; i < m.p.length; i += 3) {
    turned(m.p, i, b.p, false); turned(m.n, i, b.n, true); turned(m.s, i, b.s, true); const r = m.c[i], g = m.c[i + 1], l = m.c[i + 2];
    T && Math.abs(r - g) < .004 && Math.abs(g - l) < .004 ? b.c.push(r * T.r, g * T.g, l * T.b) : b.c.push(r, g, l);
  }
  if (m.hp) { b.hp ||= []; b.hs ||= []; for (let i = 0; i < m.hp.length; i += 3) { turned(m.hp, i, b.hp, false); turned(m.hs, i, b.hs, true); } }
  if (m.marks) { const q = b.marks ||= new Stickers(); for (let i = 0; i < m.marks.p.length; i += 3) { turned(m.marks.p, i, q.p, false); turned(m.marks.n, i, q.n, true); } q.u.push(...m.marks.u); } // its decals come along
  return b;
}
const lathe = (pts, seg = 10) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg); // [distance from the middle, height] from the bottom up
const JUNK = [0xb5532f, 0x4f8f8b, 0xd9c79e, 0x8a919b, 0x4a6391, 0xb63d3a, 0xd9a13b, 0x8a5a44], anyOf = a => a[Math.floor(rnd() * a.length)];
Object.assign(COL, { rustDark: 0x7d4128, glass: 0x39405a, concrete: 0xcfc3b8, wood: 0x9a6a3f, woodDark: 0x7a4f34, tarp: 0x3f7fb0 });

// ---------- small scrap. Its middle is at 0, 0, 0 so it can lie any way up ----------
Object.assign(KIT, {
  tyre: () => new Builder().add(lathe([[.25, -.09], [.36, -.14], [.43, -.08], [.43, .08], [.36, .14], [.25, .09], [.25, -.09]]), COL.black),
  wheel: () => place(new Builder(), 'tyre', 0, 0, 0).cyl(.25, .25, .14, 0x9aa3ab).add(new THREE.CylinderGeometry(.09, .11, .22, 6), COL.dark),
  fridge: () => new Builder().pl(.78, 1.6, .7, .06, 0xffffff).box(.8, .03, .04, COL.dark, 0, .3, .35).box(.05, .42, .06, COL.steel, .28, -.02, .38).box(.05, .26, .06, COL.steel, .28, .52, .38).paint(chips(.7, 1.5, 5, 3, .09), COL.rust, 0, 0, .356),
  washer: () => new Builder().pl(.8, .92, .74, .05, 0xffffff).cyl(.27, .27, .06, COL.steel, 0, -.06, .38, Math.PI / 2).cyl(.2, .2, .07, COL.glass, 0, -.06, .39, Math.PI / 2).box(.7, .12, .03, COL.dark, 0, .35, .37).cyl(.05, .05, .06, COL.red, .24, .35, .39, Math.PI / 2),
  telly: () => new Builder().pl(.86, .66, .3, .05, COL.woodDark, 0, 0, .1).pl(.6, .46, .3, .06, COL.dark, 0, 0, -.18, { rx: 0 }).pl(.56, .46, .06, .05, 0x7fb3b0, -.08, 0, .26).box(.09, .09, .05, COL.cream, .33, .14, .27).box(.09, .09, .05, COL.cream, .33, -.02, .27).rod([0, .3, 0], [-.3, .8, 0], .014, COL.steel, .014, 3).rod([0, .3, 0], [.26, .78, 0], .014, COL.steel, .014, 3),
  door: () => new Builder().add(slab([[-.55, -.4], [.5, -.45], [.58, -.05], [.55, .1], [-.55, .1]], .1, .02), 0xffffff).rod([0, .08, -.5], [0, .5, -.32], .03, 0xffffff, .03, 5).rod([0, .5, -.32], [0, .48, .15], .03, 0xffffff, .03, 5).rod([0, .48, .15], [0, .08, .52], .03, 0xffffff, .03, 5).box(.13, .04, .16, COL.steel, 0, -.02, -.36),
  bonnet: () => new Builder().add(plate(1.35, .07, 1.05, .03, { top: [.9, .92] }), 0xffffff).paint(chips(1.1, .8, 6, 5, .08), COL.rust, 0, .037, 0, 0, -Math.PI / 2),
  engine: () => new Builder().pl(.5, .42, .74, .05, 0x6d7480).pl(.34, .2, .7, .04, COL.steel, 0, .28, 0).add(new THREE.CylinderGeometry(.17, .17, .08, 8), COL.black, 0, -.04, .42, Math.PI / 2).add(new THREE.CylinderGeometry(.1, .1, .09, 7), COL.steel, .16, .16, .42, Math.PI / 2).pl(.3, .16, .5, .04, COL.rust, .32, .06, 0).rod([-.28, .1, -.2], [-.36, -.24, -.5], .06, COL.rust, .06, 6),
  gear: () => { const s = new THREE.Shape(), n = 9; for (let i = 0; i < n; i++) for (const [t, r] of [[0, .36], [.22, .48], [.5, .48], [.72, .36]]) { const a = (i + t) / n * Math.PI * 2; s[i || t ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false }); g.translate(0, 0, -.07); return new Builder().add(g, 0xa9a9a9).cyl(.15, .15, .2, COL.dark, 0, 0, 0, Math.PI / 2); },
  girder: () => new Builder().box(.32, .05, 2.8, 0xb0b0b0, 0, .15, 0).box(.32, .05, 2.8, 0xb0b0b0, 0, -.15, 0).box(.05, .28, 2.8, 0x8c8c8c),
  pipe: () => new Builder().add(new THREE.CylinderGeometry(.11, .11, 2.3, 8), 0xb4b4b4).add(new THREE.CylinderGeometry(.18, .18, .1, 8), 0x909090, 0, 1.12, 0).add(new THREE.CylinderGeometry(.18, .18, .1, 8), 0x909090, 0, -.6, 0).add(new THREE.CylinderGeometry(.08, .08, .02, 8), COL.black, 0, 1.175, 0),
  drum: () => new Builder().add(lathe([[.36, -.5], [.36, -.2], [.39, -.17], [.36, -.14], [.36, .14], [.39, .17], [.36, .2], [.36, .5]], 9), 0xffffff).add(new THREE.CylinderGeometry(.33, .33, .97, 9), 0xc4c4c4).box(.12, .05, .12, COL.dark, .16, .49, .08),
  sheetIron: () => new Builder().add(corrugated(1.5, 1.1, 6, .07, 1, .04), 0xffffff, 0, -.55, 0),
  bath: () => new Builder().add(new Form([[-.24, .24, .5, 0, 0, 2.6], [-.1, .34, .66, 0, 0, 2.8], [.2, .38, .72, 0, 0, 3]], 1).geo(12), 0xf4f4f4).add(new Form([[.19, .42, .78, 0, 0, 3], [.25, .42, .78, 0, 0, 3]], 1).geo(12), 0xffffff).cyl(.28, .3, .02, 0x8fa0ab, 0, .252, 0, 0, 0, 0, 1, 1, 2),
  acUnit: () => new Builder().pl(.95, .66, .36, .04, 0xf0ece4).cyl(.26, .26, .03, COL.dark, -.14, 0, .18, Math.PI / 2).add(ringed(.25, .02, 10, 4), COL.steel, -.14, 0, .2).box(.5, .03, .03, COL.steel, -.14, 0, .205).box(.03, .5, .03, COL.steel, -.14, 0, .205).box(.16, .44, .02, 0xc9c3b8, .33, 0, .185),
  loaderHead: () => new Builder().pl(1.0, .6, .8, .1, COL.orange).pl(.86, .28, .1, .04, COL.black, 0, .02, .4).cyl(.16, .16, .1, COL.steel, 0, .02, .44, Math.PI / 2).cyl(.11, .11, .11, 0x5a4b5c, 0, .02, .45, Math.PI / 2).pl(1.04, .14, .3, .04, COL.orangeDark, 0, .28, .34).cyl(.12, .12, 1.12, COL.dark, 0, 0, -.1, 0, 0, Math.PI / 2).rod([.3, .3, -.2], [.34, .7, -.3], .02, COL.steel, .02, 5).paint(chips(.8, .4, 6, 8, .06), COL.steel, 0, .1, -.402, Math.PI),
  loaderFist: () => { const b = new Builder().pl(.7, .4, .62, .07, COL.dark).cyl(.2, .24, .36, COL.black, 0, 0, -.46, Math.PI / 2); for (let i = -1; i < 2; i++) b.pl(.21, .24, .4, .05, COL.steel, i * .23, .05, .42).pl(.2, .3, .2, .05, COL.steel, i * .23, -.12, .58); return b; },
  courierHelmet: () => new Builder().add(new Form([[-.24, .2, .22], [-.1, .28, .31], [.08, .29, .32], [.22, .2, .23], [.29, .06, .07]], 1).geo(12), COL.white).pl(.46, .13, .14, .04, COL.black, 0, .02, .24).cyl(.09, .09, .62, COL.teal, 0, .02, -.02, 0, 0, Math.PI / 2),
  spool: () => { const b = new Builder().add(lathe([[.3, -.38], [.36, -.26], [.31, -.13], [.36, 0], [.31, .13], [.36, .26], [.3, .38]], 9), COL.copper); for (const s of [-1, 1]) b.cyl(.62, .62, .08, COL.wood, 0, s * .42, 0).add(new THREE.CylinderGeometry(.12, .12, .1, 6), COL.dark, 0, s * .425, 0); return b; },
  crushed: () => { const b = new Builder().pl(1.35, .95, 1.35, .1, 0xe2e2e2); for (const [w, h, d, c, x, y, z, a, e] of [[1.2, .5, .1, 0xffffff, .05, .1, .68, .12, .1], [.1, .4, 1.1, 0xbdbdbd, .68, -.1, 0, .1, -.14], [.1, .5, 1.0, 0xffffff, -.69, .1, .1, -.12, .1], [1.1, .3, .1, COL.glass, 0, .24, -.69, .06, .12], [1.0, .1, .9, 0xc9c9c9, .1, .49, 0, .06, .05]]) b.pl(w, h, d, .03, c, x, y, z, { rx: a, rz: e }); return b.box(.5, .1, .1, COL.steel, -.2, -.26, .72, 0, .1, .2).cyl(.22, .22, .1, COL.black, .3, -.2, .7, Math.PI / 2 - .2); },
  crateBox: () => { const b = new Builder().box(.96, .92, .96, 0xb98452); for (const y of [-.46, 0, .46]) b.box(1.06, .13, 1.06, y ? 0x8a5a34 : 0x9a6a3f, 0, y * .93, 0); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(.14, 1.0, .14, 0x8a5a34, x * .47, 0, z * .47); return b; }
});

Object.assign(KIT, { // these stand on the ground
  tyres: () => { const b = new Builder(); for (let i = 0; i < 4; i++) place(b, 'tyre', (i % 2) * .07, .15 + i * .27, (i % 3) * .04, { ry: i }); return place(b, 'wheel', .78, .4, .24, { rz: 1.2, ry: .5 }); },
  barrel: () => place(new Builder(), 'drum', 0, .5, 0)
});

// ---------- vehicles. They stand on the ground and face +z ----------
const arch = (z, r = .42, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [z + Math.cos(a) * r, .3 + Math.sin(a) * r]; }); // the edge of a mudguard, from front to back
const wheels = (b, w, list, r = .34) => { for (const z of list) for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(r, r, .24, 10), COL.black, s * w, r, z, 0, 0, Math.PI / 2).add(new THREE.CylinderGeometry(r * .55, r * .55, .27, 6), 0xb9bfc6, s * w, r, z, 0, 0, Math.PI / 2); return b; };
const lamps = (b, w, y, front, back) => { for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(.12, .12, .06, 8), 0xffeec2, s * w, y, front, Math.PI / 2).box(.24, .12, .05, COL.red, s * w, y, back); return b; };
Object.assign(KIT, {
  sedan: () => { const b = new Builder().add(slab([[-1.72, .32], [-1.8, .62], [-1.72, .88], [-.95, .95], [.8, .93], [1.62, .82], [1.8, .64], [1.76, .32], ...arch(1.12), ...arch(-1.1)], 1.66, .05), 0xffffff).pl(1.42, .52, 1.8, .1, COL.glass, 0, 1.15, -.14, { top: [.84, .7] }).pl(1.24, .08, 1.3, .03, 0xffffff, 0, 1.42, -.14); for (const s of [-1, 1]) for (const [z, t] of [[.72, .5], [-1.0, -.78], [-.12, -.14]]) b.rod([s * .69, .92, z], [s * .59, 1.41, t], .035, 0xffffff, .035, 4); b.box(1.7, .13, .14, COL.steel, 0, .42, 1.78).box(1.7, .13, .14, COL.steel, 0, .42, -1.78).box(.8, .14, .05, COL.black, 0, .64, 1.8).paint(chips(1.3, .9, 6, 21, .1), COL.rust, 0, .915, 1.2, 0, -Math.PI / 2 + .12); return lamps(wheels(b, .76, [1.12, -1.1]), .62, .66, 1.8, -1.82); },
  van: () => { const b = new Builder().add(slab([[-1.62, .32], [-1.66, 1.0], [-1.6, 1.74], [.7, 1.78], [1.2, 1.12], [1.6, 1.0], [1.66, .32], ...arch(1.05), ...arch(-1.0)], 1.56, .05), 0xffffff); for (const s of [-1, 1]) b.add(slab([[-1.4, 1.1], [-1.4, 1.58], [-.3, 1.6], [-.3, 1.1]], .02, 0), COL.glass, s * .8, 0, 0).add(slab([[-.15, 1.1], [-.15, 1.6], [.6, 1.6], [.98, 1.1]], .02, 0), COL.glass, s * .8, 0, 0).box(.03, .7, .03, COL.dark, s * .79, .72, -.22).box(.04, .04, .2, COL.steel, s * .8, .95, -.02); b.add(plate(1.34, .72, .04, .015), COL.glass, 0, 1.45, .98, -.64).add(plate(1.3, .46, .04, .015), COL.glass, 0, 1.4, -1.66).box(1.6, .14, .12, 0x9aa3ab, 0, .42, 1.68).box(1.6, .14, .12, 0x9aa3ab, 0, .42, -1.68).paint(chips(2.4, .6, 7, 31, .1), COL.rust, .812, .7, -.3, Math.PI / 2); return lamps(wheels(b, .72, [1.05, -1.0], .31), .58, .72, 1.68, -1.68); },
  keiTruck: () => { const b = new Builder().add(slab([[.3, .32], [.3, 1.62], [1.05, 1.66], [1.48, 1.02], [1.58, .9], [1.6, .32], ...arch(1.12, .38)], 1.46, .05), 0xffffff).pl(1.5, .1, 1.95, .03, 0xd2d2d2, 0, .66, -.72).box(.8, .2, 3, COL.dark, 0, .42, -.1); for (const s of [-1, 1]) b.box(.05, .34, 1.95, 0xf0f0f0, s * .74, .85, -.72).add(slab([[.45, 1.02], [.45, 1.48], [1.0, 1.5], [1.3, 1.02]], .02, 0), COL.glass, s * .75, 0, 0); b.box(1.5, .34, .05, 0xf0f0f0, 0, .85, -1.68).add(plate(1.24, .66, .04, .015), COL.glass, 0, 1.35, 1.29, -.6).box(1.5, .12, .1, 0x9aa3ab, 0, .42, 1.62); return lamps(wheels(b, .66, [1.12, -.95], .3), .54, .74, 1.62, -1.72); },
  bus: () => { // an old town bus
    const b = new Builder().add(slab([[-3.9, .4], [-3.98, 1.2], [-3.9, 2.62], [-3.7, 2.78], [3.5, 2.8], [3.82, 2.6], [3.98, 1.3], [3.9, .4], ...arch(2.5, .55), ...arch(-2.2, .55)], 2.2, .07), 0xffffff).box(2.27, .3, 7.86, COL.red, 0, 1.1, 0).box(2.29, .07, 7.9, COL.cream, 0, 1.32, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) if (s < 0 || i !== 5) b.pl(.05, .72, 1.02, .02, i === 2 && s > 0 ? 0xffd98a : COL.glass, s * 1.11, 1.92, -3.1 + i * 1.18).box(.06, .05, 1.02, COL.steel, s * 1.12, 1.92, -3.1 + i * 1.18);
    b.pl(.07, 1.95, .95, .02, COL.glass, 1.11, 1.5, 2.95 - .12).box(.09, 1.95, .05, COL.steel, 1.12, 1.5, 2.83).pl(1.9, .95, .05, .02, COL.glass, 0, 1.92, 3.93, { rx: -.1 }).box(1.5, .3, .08, COL.dark, 0, 2.56, 3.86).pl(1.8, .8, .05, .02, COL.glass, 0, 1.95, -3.96).box(2.3, .2, .16, COL.steel, 0, .5, 3.95).box(2.3, .2, .16, COL.steel, 0, .5, -3.95);
    for (const [x, z, c] of [[-.6, -2, .9], [.5, .6, .7]]) b.pl(.9, .24, 1.2, .05, 0xd8d8d8, x, 2.92, z); return lamps(wheels(b, 1.0, [2.5, -2.2], .46), .82, .82, 3.97, -3.98);
  }
});
const CARS = ['sedan', 'van', 'keiTruck', 'sedan'];
function car(b, x, y, z, ry, tint, rz = 0, look) { return place(b, look || anyOf(CARS), x, y, z, { ry, rz, tint }); }

// ---------- heaps ----------
const PILE = [ // what lies in a heap: how often, how big, whether it is tinted, and how flat it lies (0: anyhow)
  ['tyre', 5, 1, 0, 1], ['wheel', 2, 1, 0, 1], ['drum', 5, 1, 1, 0], ['fridge', 4, 1, 1, 0], ['washer', 4, 1, 1, .5], ['telly', 3, 1, 0, .5], ['door', 4, 1.15, 1, .4], ['bonnet', 4, 1.1, 1, 1], ['engine', 3, 1.1, 0, .6], ['gear', 3, 1.2, 1, .5], ['girder', 4, 1, 1, 0],
  ['pipe', 5, 1, 1, 0], ['sheetIron', 5, 1.1, 1, .6], ['bath', 1, 1, 0, .6], ['acUnit', 3, 1, 0, .5], ['loaderHead', 1, 1, 0, .7], ['loaderFist', 1, 1, 0, .4], ['courierHelmet', 1, 1.1, 0, .5], ['spool', 2, .9, 0, .4], ['crateBox', 3, .85, 0, .7], ['crushed', 3, .95, 1, .8]
], PILE_SUM = PILE.reduce((n, p) => n + p[1], 0);
const fromPile = () => { let k = rnd() * PILE_SUM; return PILE.find(p => (k -= p[1]) < 0) || PILE[0]; };
const HEAP_FILL = [0x7d6560, 0x876a5c, 0x766061, 0x8d7160, 0x7b6768];
function mound(b, x, z, r, h, seg = 11, fill = HEAP_FILL) { // the small stuff underneath, as one rough lump. Gives back how high it is at a spot
  const R = [1, .74, .42, 0], H = [0, .46, .84, 1], pts = R.map((q, i) => Array.from({ length: seg }, (_, j) => { const a = (j + i * .5) / seg * 6.2832, k = q * r * (i ? rr(.88, 1.12) : rr(.94, 1.08)); return [x + Math.cos(a) * k, H[i] * h * (i && i < 3 ? rr(.84, 1.14) : 1), z + Math.sin(a) * k]; })), P = [], C = [], c = new THREE.Color();
  const tri = (p, q, s) => { P.push(...p, ...q, ...s); c.set(anyOf(fill)); for (let i = 0; i < 3; i++) C.push(c.r, c.g, c.b); };
  for (let i = 0; i < 3; i++) for (let j = 0; j < seg; j++) { const n = (j + 1) % seg; tri(pts[i][j], pts[i + 1][j], pts[i][n]); if (i < 2) tri(pts[i][n], pts[i + 1][j], pts[i + 1][n]); }
  const g = flatOf(P); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); b.add(g, 0);
  return u => { let i = 0; while (i < 2 && u < R[i + 1]) i++; return h * lerp1(H[i + 1], H[i], clamp01((u - R[i + 1]) / (R[i] - R[i + 1]))); };
}
function heap(b, x, z, r, h, n) { // n: how full it is
  const top = mound(b, x, z, r * .98, h * .7), many = Math.round(n * .72);
  for (let i = 0; i < many; i++) {
    const [name, , k, tinted, flat] = fromPile(), u = Math.sqrt((i + rnd()) / many) * .98, a = i * 2.4 + rr(-.4, .4), q = 1 - flat, long = name === 'girder' || name === 'pipe';
    const lean = u * .5, o = long ? { rx: name === 'pipe' ? rr(.5, 1.4) : rr(-.7, .3), ry: rnd() * 6.28, rz: rr(-.3, .3) } : { rx: rr(-1.6, 1.6) * q + rr(-.25, .25), ry: rnd() * 6.28, rz: rr(-1.3, 1.3) * q + rr(-.25, .25) };
    place(b, name, x + Math.cos(a) * u * r, top(u) + (long ? .3 : .16) + lean * .1, z + Math.sin(a) * u * r, { ...o, k: k * rr(.9, 1.2), tint: tinted ? anyOf(JUNK) : undefined });
  }
}
