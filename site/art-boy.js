// The boy himself: his head, hair, face, clothes, arms, legs and wrench. His robotic parts are in art.js and art-head.js.
// Joints never move, so every part and pose keeps fitting: hip 0, knee -.29 and ground -.59 down the leg, elbow -.29 and grip -.63 down
// the arm. On the neck joint (0, .25, 0) is the middle of the head, his eyes are at x .095, y .21, z .245 and his ears at x .265, y .22.
'use strict';
Object.assign(COL, { hairTip: 0x4a4280, skinDark: 0xe59b6f, coat: 0x2f4a9c, coatDark: 0x1f2f6b, leather: 0x8a5230, leatherDark: 0x5e3521, sock: 0xfff3dc, lens: 0x19c3b2, lensDark: 0x0b8079, shortsDark: 0xa9905f });

// ---------- soft shapes ----------
const PLAIN = [0, 0, 0, 0, 0, 0, 1, 1, 1, false]; // drawn without an ink line of its own: for stripes, laces and shine
const sgnPow = (v, p) => Math.sign(v) * Math.abs(v) ** p;
function indexed(P, ix, C) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// A rounded shape made of outlines stacked along y, with smooth curves between them.
// Each outline is [y, half width, half depth, x, z, corner]. corner: 2 is an oval, 4 is nearly a box.
class Form {
  constructor(rings, sub = 2) {
    const R = rings.map(r => [r[0], r[1], r[2], r[3] || 0, r[4] || 0, r[5] || 2]); if (R[0][0] > R[R.length - 1][0]) R.reverse();
    const slope = (i, k) => { if (!i || i === R.length - 1) return 0; const a = R[i][k] - R[i - 1][k], b = R[i + 1][k] - R[i][k]; return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
    this.rows = []; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < sub; j++) { const t = j / sub, t2 = t * t, t3 = t2 * t; this.rows.push(R[i].map((v, k) => v * (2 * t3 - 3 * t2 + 1) + slope(i, k) * (t3 - 2 * t2 + t) + R[i + 1][k] * (3 * t2 - 2 * t3) + slope(i + 1, k) * (t3 - t2))); }
    this.rows.push(R[R.length - 1]);
  }
  on(r, a, out) { // the point on outline r in direction a. 0 is the front, and a grows towards his left
    const s = Math.sin(a), c = Math.cos(a), p = r[5], d = (Math.abs(s / r[1]) ** p + Math.abs(c / r[2]) ** p) ** (-1 / p), x = s * d, z = c * d;
    if (!out) return [x + r[3], r[0], z + r[4]]; const nx = sgnPow(x / r[1], p - 1) / r[1], nz = sgnPow(z / r[2], p - 1) / r[2], l = Math.hypot(nx, nz) || 1; return [x + r[3] + nx / l * out, r[0], z + r[4] + nz / l * out];
  }
  at(a, y, out = 0) { const R = this.rows; let i = 0; while (i < R.length - 2 && R[i + 1][0] < y) i++; const t = clamp01((y - R[i][0]) / (R[i + 1][0] - R[i][0] || 1)); const r = R[i].map((v, k) => lerp1(v, R[i + 1][k], t)); r[0] = y; return this.on(r, a, out); }
  geo(seg = 20) {
    const P = [], ix = [], R = this.rows, n = R.length; for (const r of R) for (let j = 0; j < seg; j++) P.push(...this.on(r, j / seg * Math.PI * 2, 0));
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; ix.push(a, b, a + seg, b, b + seg, a + seg); }
    for (const [i, up] of [[0, 0], [n - 1, 1]]) { const o = P.length / 3; P.push(R[i][3], R[i][0], R[i][4]); for (let j = 0; j < seg; j++) P.push(...P.slice((i * seg + j) * 3, (i * seg + j) * 3 + 3)); for (let j = 0; j < seg; j++) { const a = o + 1 + j, b = o + 1 + (j + 1) % seg; up ? ix.push(o, a, b) : ix.push(o, b, a); } }
    return indexed(P, ix);
  }
  patch(a0, a1, y0, y1, out = .012, o = {}) { // something sewn onto the shape, such as a pocket. bow: how far its lower edge hangs down in the middle
    const nu = o.nu || Math.max(2, Math.ceil(Math.abs(a1 - a0) / .22)), tall = Math.max(1, Math.ceil((y1 - y0) / .05)), rows = Array.from({ length: tall + 1 }, (_, i) => o.square ? i / tall : lerp1(.13, .87, i / tall)), P = [], ix = [], w = nu + 1, k = o.square ? 0 : Math.min(1, .35 / Math.abs(a1 - a0)) * .14;
    if (!o.square) rows.unshift(0), rows.push(1);
    const put = lift => rows.forEach((v, i) => { for (let j = 0; j < w; j++) { let u = j / nu; if (!i || i === rows.length - 1) u = lerp1(k, 1 - k, u); P.push(...this.at(lerp1(a0, a1, u), lerp1(y0, y1, v) - (o.bow || 0) * Math.sin(u * Math.PI) * (1 - v), lift)); } });
    put(out); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < nu; j++) { const a = i * w + j; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    const edge = []; for (let j = 0; j < nu; j++) edge.push([0, j]); for (let i = 0; i < rows.length - 1; i++) edge.push([i, nu]); for (let j = nu; j > 0; j--) edge.push([rows.length - 1, j]); for (let i = rows.length - 1; i > 0; i--) edge.push([i, 0]);
    const top = P.slice(); put(-.006); const low = P.splice(top.length), o1 = P.length / 3; for (const [i, j] of edge) { const q = (i * w + j) * 3; P.push(top[q], top[q + 1], top[q + 2], low[q], low[q + 1], low[q + 2]); } edge.forEach((_, i) => { const a = o1 + i * 2, b = o1 + (i + 1) % edge.length * 2; ix.push(a, a + 1, b, b, a + 1, b + 1); });
    return indexed(P, ix);
  }
}
const clamp01 = v => Math.max(0, Math.min(1, v)), lerp1 = (a, b, t) => a + (b - a) * t, smooth1 = t => (t = clamp01(t)) * t * (3 - 2 * t);
// A band or lock that follows a curve. size(u) gives [half width, half thickness], out(point) says which way its flat side faces.
function strand(pts, size, out, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), !!o.loop), n = o.n || 6, seg = o.seg || 6, P = [], C = o.from ? [] : null, ix = [], c0 = o.from && new THREE.Color(o.from), c1 = o.to && new THREE.Color(o.to), T = new V3(), S = new V3(), O = new V3(), rows = o.loop ? n : n + 1;
  for (let i = 0; i < rows; i++) {
    const u = i / n, p = c.getPoint(u), [w, t] = size(u); c.getTangent(u, T); O.set(...out(p.x, p.y, p.z)); S.crossVectors(T, O).normalize(); O.crossVectors(S, T).normalize(); const col = C && c0.clone().lerp(c1, smooth1((u - .45) / .5));
    for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2, x = Math.cos(a) * w, y = Math.sin(a) * t; P.push(p.x + S.x * x + O.x * y, p.y + S.y * x + O.y * y, p.z + S.z * x + O.z * y); if (C) C.push(col.r, col.g, col.b); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, k = (i + 1) % rows * seg - i * seg; ix.push(a, a + k, b, b, a + k, b + k); }
  return indexed(P, ix, C);
}
const _z = new V3(0, 0, 1), faced = (g, p, d, spin = 0) => { if (spin) g.rotateZ(spin); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_z, d.clone().normalize())); g.translate(p.x, p.y, p.z); return g; }; // turns something that faces +z to face d

// ---------- head and hair ----------
function skull(x, y, z, grow = 0) { // the point on his head in direction (x, y, z)
  const low = clamp01(-y), front = clamp01(z), r = .268 + grow, g = (cx, cy, s) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / s) * front;
  return [x * r * (1 - .44 * low ** 1.7), y * r * .97 + .25, z * r * .97 * (1 - .16 * low) + .03 * low ** 1.5 - .012 * front ** 6 + g(0, -.33, .012) * .02 + (g(.5, -.42, .05) + g(-.5, -.42, .05)) * .008];
}
const around = (az, el, grow = 0) => { const c = Math.cos(el); return skull(Math.sin(az) * c, Math.sin(el), Math.cos(az) * c, grow); }; // az: 0 is the front, el: height, both as angles
const SKULL = [30, 16, -1.56, 1.2], GRID = [Math.PI * 2 / SKULL[0], (SKULL[3] - SKULL[2]) / SKULL[1]]; // columns, rows, lowest and highest. The face uses the same grid, so that it lies flat on his skin
function shell(grow, az0, az1, el0, el1, na, ne, o = {}) { // a piece of his head. el0 may depend on az
  const P = [], N = [], U = [], ix = [], a = new V3(), b = new V3(), c = new V3(), e = .004, full = az1 - az0 > 6.28;
  for (let i = 0; i <= ne; i++) for (let j = 0; j <= na; j++) {
    const az = lerp1(az0, az1, j / na), lo = typeof el0 === 'function' ? el0(az) : el0, el = lerp1(lo, el1, i / ne), p = around(az, el, grow); P.push(...p);
    const el2 = clamp01((el + 1.5) / 3) * 3 - 1.5; a.set(...around(az + e, el2, grow)).sub(b.set(...around(az - e, el2, grow))); c.set(...around(az, el2 + e, grow)).sub(b.set(...around(az, el2 - e, grow))); a.cross(c).normalize();
    if (o.calm) { const f = smooth1((Math.cos(az) - .1) / .6) * o.calm; a.lerp(b.set(a.x * .25, .2, 1).normalize(), f).normalize(); } N.push(a.x, a.y, a.z); if (o.uv) U.push(...o.uv(p)); // calm: the face takes the light all at once, as in a cartoon
  }
  for (let i = 0; i < ne; i++) for (let j = 0; j < na; j++) { const q = i * (na + 1) + j; ix.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (o.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); return g;
}
const HAIRLINE = az => lerp1(-.8, .62, smooth1((Math.cos(az) + 1) / 2)); // where his hair starts, all the way round
// Every lock of hair: [direction, height of its root, how far it falls, how far its tip stands out, half width, sideways bend, how much its tip flicks up]
const LOCKS = [
  [3.05, -.05, .8, .035, .08, .1, 0], [2.52, -.02, .78, .05, .076, .22, 0], [-2.55, -.02, .78, .045, .076, -.2, 0], [2.02, .05, .6, .04, .06, .3, 0], [-2.02, .05, .6, .04, .06, -.3, 0], // nape
  [2.95, .5, .78, .16, .1, -.2, .06], [2.45, .42, .7, .18, .094, .1, .08], [-2.6, .46, .74, .17, .098, -.1, .06], [2.0, .5, .74, .15, .088, .34, .08], [-2.08, .5, .74, .17, .09, -.36, .08], // back
  [3.12, 1.0, .74, .25, .11, .12, .1], [2.42, 1.02, .66, .25, .1, .1, .1], [-2.5, 1.02, .7, .26, .104, -.06, .1], [1.75, .95, .56, .2, .084, .3, .1], [-1.75, .95, .56, .21, .084, -.3, .1], // crown
  [1.3, .66, .92, .014, .05, -.08, 0], [-1.3, .66, .92, .014, .05, .08, 0], // in front of his ears
  [.98, 1.0, .84, .04, .074, .16, 0], [-1.02, 1.0, .84, .04, .074, -.16, 0], [.6, 1.08, .8, .04, .078, .26, 0], [-.55, 1.08, .86, .044, .082, -.2, 0], [.08, 1.1, .74, .05, .078, .3, 0], [-.2, 1.08, .6, .04, .05, -.1, 0] // fringe
];
// Spikes that stand up on top: [root direction, root height, tip x, y, z, half width]
const SPIKES = [[.5, 1.12, .15, .655, .19, .075], [-.5, 1.15, -.1, .69, .16, .08], [1.35, 1.0, .29, .63, .02, .092], [-1.35, 1.0, -.31, .6, .03, .092], [2.2, 1.1, .24, .7, -.2, .1], [-2.2, 1.1, -.2, .73, -.16, .1], [3.14, 1.15, .03, .69, -.33, .105], [0, 1.5, .04, .77, -.05, .1]];
const fromHead = (x, y, z) => [x, y - .25, z];
function hairOn(b) {
  b.add(shell(.014, 0, Math.PI * 2, HAIRLINE, 1.55, 24, 6), COL.hair);
  const lock = w => u => { const k = u < .3 ? lerp1(.74, 1, smooth1(u / .3)) : (1 - (u - .3) / .7) ** .92; return [w * k, w * .46 * k]; }, o = { from: COL.hair, to: COL.hairTip, n: 7 };
  for (const [az, el, fall, lift, w, bend, flick] of LOCKS) b.add(strand([0, .25, .5, .75, 1].map(u => around(az + bend * u * u, el - fall * u + flick * u ** 3, .008 + w * .3 * Math.sin(Math.min(1, u * 1.3) * Math.PI) + lift * u ** 1.35)), lock(w), fromHead, o));
  for (const [az, el, x, y, z, w] of SPIKES) { const r = around(az, el, -.04), q = around(az, el, .05), t = [x, y, z]; b.add(strand([r, r.map((v, i) => lerp1(v, t[i], .5) * .55 + q[i] * .45), t], lock(w), fromHead, o)); }
}
function gogglesOn(b) { // pushed up on his forehead
  b.add(strand(Array.from({ length: 14 }, (_, i) => { const az = i / 14 * Math.PI * 2; const f = (Math.cos(az) + 1) / 2; return around(az, lerp1(.3, .86, f), lerp1(-.012, .046, smooth1(f * 1.6))); }), () => [.028, .011], fromHead, { loop: true, n: 20, seg: 4 }), COL.leather);
  for (const s of [-1, 1]) {
    const p = new V3(...around(s * .36, .9, .05)), d = new V3(s * .16, .62, 1), cup = (r0, r1, h, z, col, seg = 16) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.rotateX(Math.PI / 2); g.translate(0, 0, z); b.add(faced(g, p, d), col); };
    cup(.088, .082, .05, .01, COL.black); cup(.082, .078, .035, .045, COL.steel); cup(.062, .062, .012, .06, COL.lens);
    b.add(faced(new THREE.TorusGeometry(.069, .012, 5, 16).translate(0, 0, .06), p, d), COL.white, ...PLAIN); b.add(faced(new THREE.BoxGeometry(.016, .062, .006).translate(-.014, .004, .067), p, d, -.6), 0xc9fff6, ...PLAIN); b.add(faced(new THREE.BoxGeometry(.008, .045, .006).translate(.008, .004, .067), p, d, -.6), 0xc9fff6, ...PLAIN);
  }
  const m = around(0, .93, .062); b.rb(.05, .026, .03, .01, COL.steel, ...m);
}
// ---------- face ----------
// What his face can show. brow: [height, tilt], eye: how open, mouth: see below. updateFace in boy.js picks one.
const FACES = {
  calm: { brow: [0, .1], eye: 1, mouth: 'smirk' }, shut: { brow: [0, .06], eye: 0, mouth: 'smirk' }, grit: { brow: [.028, .34], eye: .82, mouth: 'teeth' },
  hurt: { brow: [.02, .3], eye: -1, mouth: 'ouch' }, glad: { brow: [-.014, -.06], eye: 1, mouth: 'grin' }
};
const FACE = { x: .2, y0: .02, y1: .40 }; // the part of his head that the face covers, seen from the front
function faceTex(f) {
  const S = 2560; return canvasTex(FACE.x * 2 * S, (FACE.y1 - FACE.y0) * S, (c, W, H) => {
    c.translate(W / 2, FACE.y1 * S); c.scale(S, -S); c.lineCap = c.lineJoin = 'round'; const dark = '#241a36', line = (w, col, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); c.stroke(); };
    const fill = (col, f) => { c.fillStyle = col; c.beginPath(); f(); c.fill(); }, oval = (col, x, y, rx, ry, r = 0) => fill(col, () => c.ellipse(x, y, rx, ry, r, 0, 7));
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * .094, .205); c.scale(s, 1); // from here on +x points to the outside of his face
      const h = .062 * Math.max(.1, f.eye), by = .098 - f.brow[0], t = f.brow[1]; // brow: thick near the nose, thin outside
      fill(dark, () => { c.moveTo(-.05, by - t * .05 - .009); c.quadraticCurveTo(-.004, by + .012, .054, by + t * .05 - .012); c.quadraticCurveTo(0, by + .03, -.048, by - t * .05 + .012); c.closePath(); });
      if (f.eye < 0) { line(.0105, dark, -.034, .03, -.004, .012, .036, 0, 0, -.008, -.034, -.024); }
      else if (!f.eye) { line(.0105, dark, -.044, -.008, 0, -.036, .05, -.004); line(.006, dark, .044, -.01, .052, -.012, .06, -.016); }
      else {
        const white = () => { c.moveTo(-.043, -.004); c.bezierCurveTo(-.04, h * 1.12, .034, h * 1.2, .05, h * .3); c.bezierCurveTo(.05, -h * .6, .03, -.064, .002, -.064); c.bezierCurveTo(-.026, -.064, -.042, -.044, -.043, -.004); };
        fill('#fffdf8', white); c.save(); c.beginPath(); white(); c.clip();
        const g = c.createLinearGradient(0, .055, 0, -.062); g.addColorStop(0, '#3a1a10'); g.addColorStop(.45, '#a24a14'); g.addColorStop(.8, '#f08a24'); g.addColorStop(1, '#ffcb62');
        oval('#2a130f', -.002, -.004, .0365, .0575); oval(g, -.002, -.005, .032, .052); oval('#1d0f18', -.002, .002, .0135, .022); oval('rgba(255,236,160,.75)', -.002, -.041, .018, .009);
        const sh = c.createLinearGradient(0, h, 0, h - .034); sh.addColorStop(0, 'rgba(52,34,86,.62)'); sh.addColorStop(1, 'rgba(52,34,86,0)'); c.fillStyle = sh; c.fillRect(-.06, h - .05, .12, .07);
        oval('#fff', -.002 - s * .013, .021, .0125, .0165, s * .3); oval('#fff', -.002 + s * .014, -.028, .006, .0075); c.restore();
        fill(dark, () => { c.moveTo(-.05, -.008); c.bezierCurveTo(-.044, h * 1.2, .034, h * 1.36, .053, h * .36); c.lineTo(.0585, h * .3); c.quadraticCurveTo(.056, h * .05, .05, -.006); c.bezierCurveTo(.046, h * .9, -.03, h * .98, -.05, -.008); });
        line(.0036, 'rgba(120,62,40,.6)', -.026, h * 1.24, .01, h * 1.46, .044, h * 1.04); line(.004, 'rgba(60,34,50,.8)', .014, -.0655, .03, -.062, .039, -.047);
      }
      c.restore();
      oval('rgba(255,96,74,.3)', s * .137, .137, .026, .013); for (let i = -1; i < 2; i++) line(.003, 'rgba(214,72,52,.55)', s * .137 + i * .011 - .003, .131, s * .137 + i * .011, .137, s * .137 + i * .011 + .003, .144);
    }
    c.fillStyle = 'rgba(70,60,90,.4)'; c.beginPath(); c.ellipse(-.128, .112, .024, .0075, .5, 0, 7); c.fill(); c.beginPath(); c.ellipse(-.112, .1, .014, .005, .5, 0, 7); c.fill(); // a smudge of grease
    c.save(); c.translate(.002, .176); c.rotate(.14); fill('#fff6e6', () => c.roundRect(-.033, -.0105, .066, .021, .008)); fill('#eac7a4', () => c.rect(-.011, -.0105, .022, .021)); c.strokeStyle = '#c98f66'; c.lineWidth = .0024; c.beginPath(); c.roundRect(-.033, -.0105, .066, .021, .008); c.stroke(); c.restore();
    const ink = '#6d2a20', m = f.mouth, y = .092;
    if (m === 'smirk') { line(.0062, ink, -.026, y + .002, .004, y - .013, .034, y + .01); line(.005, ink, .031, y + .013, .036, y + .011, .038, y + .006); }
    else if (m === 'teeth') { fill('#fffdf8', () => c.roundRect(-.03, y - .012, .062, .023, .009)); c.strokeStyle = ink; c.lineWidth = .0055; c.beginPath(); c.roundRect(-.03, y - .012, .062, .023, .009); c.stroke(); line(.003, ink, -.028, y, 0, y - .001, .03, y); }
    else if (m === 'ouch') { fill('#8d2a2a', () => c.ellipse(0, y - .003, .021, .017, 0, 0, 7)); c.strokeStyle = ink; c.lineWidth = .0055; c.beginPath(); c.ellipse(0, y - .003, .021, .017, 0, 0, 7); c.stroke(); }
    else { const f2 = () => { c.moveTo(-.037, y + .012); c.quadraticCurveTo(0, y + .002, .039, y + .013); c.bezierCurveTo(.034, y - .032, -.03, y - .034, -.037, y + .012); }; fill('#a5322e', f2); c.save(); c.beginPath(); f2(); c.clip(); oval('#ff8d7a', .002, y - .027, .022, .014); c.fillStyle = '#fffdf8'; c.fillRect(-.04, y - .001, .08, .016); c.restore(); c.strokeStyle = ink; c.lineWidth = .0055; c.beginPath(); f2(); c.stroke(); }
  });
}
const faceArt = {}; // drawn once for all
function humanHead(mat, B) { // B gets the face, so that his look can change
  const b = new Builder().add(new Form([[-.1, .085, .08], [.02, .078, .075], [.1, .09, .08]], 1).geo(14), COL.skin).add(shell(0, 0, Math.PI * 2, SKULL[2], SKULL[3], SKULL[0], SKULL[1], { calm: .96 }), COL.skin);
  for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(.054, 10, 8), COL.skin, s * .262, .213, -.008, 0, s * .35, s * -.12, .5, 1.12, .82).add(new THREE.SphereGeometry(.034, 8, 6), COL.skinDark, s * .281, .216, .002, 0, s * .35, s * -.12, .4, 1.1, .75);
  hairOn(b); gogglesOn(b);
  for (const k in FACES) faceArt[k] ||= faceTex(FACES[k]);
  const face = B.face = new THREE.Mesh(shell(.0016, GRID[0] * -6, GRID[0] * 6, SKULL[2] + GRID[1] * 3, SKULL[2] + GRID[1] * 13, 12, 10, { calm: .96, uv: ([x, y]) => [clamp01(x / FACE.x / 2 + .5), clamp01((y - FACE.y0) / (FACE.y1 - FACE.y0))] }), new THREE.MeshToonMaterial({ map: faceArt.calm, transparent: true, gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: -1 }));
  B.look = k => { if (B.mood !== k) { B.mood = k; face.material.map = faceArt[k]; } };
  const m = b.mesh(mat, inkThin); m.receiveShadow = false; return bitsOf(m, face); // no shadows on it: hair would throw ragged ones across his face
}

// ---------- arms and hands ----------
function gloveOn(b, side) { // a loose fist in a work glove, with room for the wrench to pass through from front to back. His fingertips are bare
  const o = side; b.add(new Form([[-.2, .062, .062], [-.235, .06, .064], [-.265, .068, .074], [-.32, .062, .08, o * .018, 0, 2.6], [-.35, .04, .076, o * .045, 0, 2.6]], 2).geo(14), COL.leather);
  b.add(new Form([[-.208, .076, .078], [-.222, .08, .082], [-.24, .074, .076]], 1).geo(16), COL.leatherDark);
  for (let i = 0; i < 4; i++) { const z = .056 - i * .037, r = .0215 - Math.abs(i - 1.2) * .0012, y = -.318 - (i === 3 ? 0 : .008), fold = [[o * .056, y, z], [o * .066, y - .036, z], [o * .036, y - .074, z], [o * -.012, y - .07, z]]; b.add(strand(fold, () => [r, r], () => [0, 0, 1], { n: 5, seg: 6 }), COL.leather).add(strand([[o * -.004, y - .071, z], [o * -.034, y - .056, z], [o * -.038, y - .03, z]], u => [r * .93 * Math.sqrt(1 - u ** 4 * .98), r * .93 * Math.sqrt(1 - u ** 4 * .98)], () => [0, 0, 1], { n: 4, seg: 6 }), COL.skin); }
  b.add(strand([[o * -.014, -.262, .045], [o * -.046, -.292, .07], [o * -.052, -.33, .066], [o * -.044, -.356, .046]], u => [lerp1(.027, .021, u) * Math.sqrt(1 - u ** 5 * .97), lerp1(.027, .021, u) * Math.sqrt(1 - u ** 5 * .97)], () => [0, 0, 1], { n: 6, seg: 7 }), COL.skin);
}
function humanArm(mat, side) { // a rolled work jacket sleeve and a glove
  const o = side * .012, top = new Form([[.092, .02, .022, -o], [.082, .062, .07, -o], [.04, .102, .11, 0], [-.03, .106, .112, o * .5], [-.12, .092, .097, o * .5], [-.22, .092, .096], [-.3, .08, .084]]), low = new Form([[.045, .05, .05], [.02, .083, .086], [-.05, .092, .095], [-.12, .101, .103], [-.165, .096, .097], [-.178, .082, .083]]);
  const up = new Builder().add(top.geo(18), COL.coat).add(top.patch(-Math.PI, Math.PI, -.165, -.125, .005, { square: true, nu: 18 }), COL.cream, ...PLAIN), lo = new Builder().add(low.geo(18), COL.coat).add(new Form([[-.158, .092, .094], [-.166, .102, .104], [-.2, .101, .103], [-.208, .088, .09]], 1).geo(18), COL.coatDark);
  if (side > 0) up.add(top.patch(.95, 2.2, -.075, .035, .008), COL.yellow).add(top.patch(1.2, 1.95, -.05, .01, .013), COL.coatDark); // a badge on his left shoulder
  else lo.add(low.patch(-2.6, -1.6, -.125, -.04, .008), COL.coatDark); // a mended elbow
  gloveOn(lo, side); const arm = joint(null, 0, 0, 0, up.mesh(mat)), fore = joint(arm, 0, ELBOW, 0, lo.mesh(mat, inkThin));
  return { arm, fore, tip: joint(fore, 0, HAND, 0) };
}

// ---------- legs ----------
const TROUSER = [[.05, .07, .09, 0, 0, 2.3], [.005, .096, .118, 0, 0, 2.3], [-.05, .112, .127, 0, 0, 2.3], [-.09, .112, .127, 0, .002, 2.3], [-.165, .12, .132, 0, .004, 2.2]];
const stub = b => b.add(new Form([...TROUSER.slice(0, 3), [-.085, .108, .124, 0, 0, 2.3], [-.112, .1, .115]]).geo(16), COL.shorts).add(new Form([[-.088, .108, .124], [-.094, .114, .13], [-.12, .113, .129], [-.126, .1, .116]], 1).geo(16), COL.shortsDark); // what is left of his shorts above robotic legs
function humanLeg(mat, side) {
  const f = new Form(TROUSER), b = new Builder().add(f.geo(18), COL.shorts).add(new Form([[-.142, .116, .128, 0, .004], [-.148, .127, .139, 0, .004], [-.196, .126, .138, 0, .004], [-.202, .112, .124, 0, .004]], 1).geo(18), COL.shortsDark);
  const a = side * Math.PI / 2; b.add(f.patch(a - .5, a + .5, -.125, -.03, .016), COL.shorts).add(f.patch(a - .56, a + .56, -.055, -.018, .024), COL.shortsDark); // cargo pocket
  const knee = new Form([[-.15, .068, .07], [-.24, .062, .066], [-.29, .064, .07, 0, .004], [-.34, .058, .062]]); b.add(knee.geo(14), COL.skin);
  if (side > 0) b.add(knee.patch(-.5, .55, -.292, -.25, .006), 0xfff6e6).add(knee.patch(-.16, .2, -.29, -.252, .009), 0xeac7a4, ...PLAIN); // a plaster on his left knee
  else b.add(knee.patch(-.95, .95, -.325, -.235, .014), COL.leatherDark).add(knee.patch(-.55, .55, -.31, -.25, .026), COL.leather); // and a pad on his right
  const calf = new Form([[.04, .05, .055], [0, .063, .068], [-.05, .062, .067, 0, -.004], [-.1, .056, .062, 0, -.004]]), boot = new Form([[-.085, .07, .076, 0, -.004], [-.13, .073, .082, 0, 0], [-.165, .078, .098, 0, .014], [-.2, .088, .134, 0, .04, 2.2], [-.24, .097, .156, 0, .052, 2.4], [-.268, .097, .158, 0, .053, 2.4]]);
  const sock = new Form([[-.045, .066, .072, 0, -.004], [-.052, .08, .086, 0, -.004], [-.09, .083, .089, 0, -.004], [-.1, .074, .08, 0, -.004]], 1), lo = new Builder().add(calf.geo(14), COL.skin).add(sock.geo(16), COL.sock).add(sock.patch(-Math.PI, Math.PI, -.078, -.063, .003, { square: true, nu: 16 }), COL.red, ...PLAIN)
    .add(boot.geo(18), COL.boot).add(boot.patch(-Math.PI, Math.PI, -.112, -.088, .007, { square: true, nu: 18 }), COL.leatherDark).add(boot.patch(-.62, .62, -.262, -.212, .008), COL.leatherDark)
    .add(new Form([[-.258, .098, .158, 0, .053, 2.4], [-.264, .108, .17, 0, .053, 2.4], [-.288, .108, .17, 0, .053, 2.4], [-.3, .1, .162, 0, .053, 2.4]], 1).geo(18), COL.sole);
  for (let i = 0; i < 3; i++) { const y = -.128 - i * .028, p = boot.at(0, y, .004); lo.rb(.066 - i * .004, .011, .014, .005, COL.sock, p[0], p[1], p[2], -.5 - i * .25); } // laces
  lo.add(boot.patch(side * 1.2, side * 1.95, -.25, -.232, .006, { square: true }), COL.sock);
  return { leg: b.mesh(mat), shin: lo.mesh(mat, inkThin) };
}

// ---------- wrench ----------
function wrenchMesh(mat) { // grip at the origin, head along +z
  const cut = (s, d, z, col, b) => { const g = new THREE.ExtrudeGeometry(s, { depth: d - .02, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 1, curveSegments: 9 }); g.translate(0, 0, -(d - .02) / 2); g.rotateY(-Math.PI / 2); b.add(g, col, 0, 0, z); }; // drawn as x along the wrench, y up
  const b = new Builder(), head = new THREE.Shape(); head.moveTo(-.2, .04); head.bezierCurveTo(-.12, .045, -.1, .13, -.02, .158); head.bezierCurveTo(.05, .185, .14, .16, .2, .118); head.lineTo(.188, .066); head.lineTo(.03, .072); head.lineTo(-.03, 0); head.lineTo(.03, -.072); head.lineTo(.188, -.066); head.lineTo(.2, -.118); head.bezierCurveTo(.14, -.16, .05, -.185, -.02, -.158); head.bezierCurveTo(-.1, -.13, -.12, -.045, -.2, -.04);
  const turned = new THREE.Shape(head.getPoints(6).map(p => new THREE.Vector2(p.x * Math.cos(.26) - p.y * Math.sin(.26), p.x * Math.sin(.26) + p.y * Math.cos(.26)))); cut(turned, .088, .87, COL.steel, b); // the jaw is set at an angle, like a real one
  const bar = new THREE.Shape(); bar.moveTo(-.2, .024); bar.lineTo(.72, .042); bar.lineTo(.72, -.042); bar.lineTo(-.2, -.024); cut(bar, .056, 0, COL.steel, b);
  const ring = new THREE.Shape(); ring.absarc(0, 0, .098, 0, 7, false); const hole = new THREE.Path(); for (let i = 0; i <= 6; i++) hole[i ? 'lineTo' : 'moveTo'](Math.cos(i / 6 * 6.2832) * .056, Math.sin(i / 6 * 6.2832) * .056); ring.holes.push(hole); cut(ring, .078, -.24, COL.steel, b);
  for (const s of [-1, 1]) b.box(.006, .03, .36, COL.dark, s * .029, 0, .46);
  const grip = (z0, z1, h, w, col) => b.add(new Form([[z0, h - .008, w - .008, 0, 0, 2.8], [z0 + .008, h, w, 0, 0, 2.8], [z1 - .008, h, w, 0, 0, 2.8], [z1, h - .008, w - .008, 0, 0, 2.8]], 1).geo(12), col, 0, 0, 0, Math.PI / 2, 0, 0);
  grip(-.14, .19, .041, .053, COL.red); for (const z of [-.13, .17]) grip(z, z + .028, .047, .059, COL.dark); for (const z of [.215, .25]) grip(z, z + .018, .036, .052, COL.yellow);
  return b.mesh(mat, inkThin);
}

// ---------- clothes ----------
const COAT = new Form([[-.062, .19, .15, 0, 0, 2.5], [-.05, .218, .172, 0, 0, 2.5], [.02, .226, .18, 0, 0, 2.5], [.1, .222, .176, 0, 0, 2.5], [.2, .232, .182, 0, 0, 2.5], [.3, .24, .178, 0, -.002, 2.6], [.37, .215, .155, 0, -.004, 2.5], [.42, .15, .125, 0, -.004, 2.2], [.45, .09, .09]]);
const RED2 = 0xc9252f;
function torsoOn(b) {
  const f = COAT, half = Math.PI / 2; b.add(f.geo(22), COL.coat).add(new Form([[-.078, .2, .158, 0, 0, 2.5], [-.07, .226, .182, 0, 0, 2.5], [-.03, .236, .19, 0, 0, 2.5], [.006, .23, .184, 0, 0, 2.5], [.014, .21, .168, 0, 0, 2.5]], 1).geo(22), COL.coatDark);
  b.add(f.patch(-Math.PI, Math.PI, .252, .29, .005, { square: true, nu: 22 }), COL.cream, ...PLAIN); // the light band of a work jacket
  b.add(f.patch(-.11, .11, .01, .4, .01, { square: true }), COL.coatDark).add(f.patch(-.028, .028, .016, .4, .016, { square: true }), COL.cream).rb(.018, .034, .014, .005, COL.steel, ...f.at(0, .322, .022)); // zip
  for (const s of [-1, 1]) b.add(f.patch(s * .62 - .3, s * .62 + .3, .075, .2, .014), COL.coat).add(f.patch(s * .62 - .33, s * .62 + .33, .165, .213, .022, { bow: .012 }), COL.coatDark).add(new THREE.SphereGeometry(.012, 7, 5), COL.yellow, ...f.at(s * .62, .175, .026)); // pockets
  b.add(f.patch(-.82, -.42, .305, .345, .012), COL.yellow); // name tag
  const p = f.at(.75, .235, .012); b.cyl(.01, .01, .1, COL.red, p[0], p[1], p[2], .12, 0, -.1).cyl(.011, .011, .03, COL.steel, p[0] + .005, p[1] + .05, p[2] + .006, .12, 0, -.1); // a pencil in his pocket
  for (const s of [-1, 1]) b.add(f.patch(s * 2.42 - .025, s * 2.42 + .025, .01, .25, .003, { square: true }), COL.coatDark, ...PLAIN); // seams on his back
  // the scarf: two turns and a knot at the back
  const loop = (y, dip, rx, rz, wave) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2, k = 1 + Math.sin(a * 3 + wave) * .03; return [Math.sin(a) * rx * k, y - dip * Math.cos(a) + Math.sin(a * 2 + wave) * .008, Math.cos(a) * rz * k]; }), flat = (x, y, z) => [x, .05, z];
  b.add(strand(loop(.405, .022, .18, .168, 1), u => [.056 + Math.sin(u * 25) * .005, .05], flat, { loop: true, n: 20, seg: 8 }), RED2).add(strand(loop(.462, .012, .142, .138, 4), u => [.052 + Math.sin(u * 19) * .005, .05], flat, { loop: true, n: 18, seg: 8 }), COL.red);
  b.rb(.12, .1, .075, .034, COL.red, .02, .435, -.2, .15, 0, .25);
}
function seatOn(b) {
  const f = new Form([[-.13, .13, .11, 0, 0, 2.5], [-.1, .19, .138, 0, 0, 2.5], [-.03, .2, .15, 0, 0, 2.5], [.05, .19, .145, 0, 0, 2.5]]); b.add(f.geo(22), COL.shorts).add(f.patch(-Math.PI, Math.PI, -.052, -.008, .012, { square: true, nu: 22 }), COL.leatherDark);
  b.rb(.07, .058, .022, .01, COL.steel, ...f.at(0, -.03, .018)).rb(.036, .026, .026, .006, COL.leatherDark, ...f.at(0, -.03, .02)); // buckle
  const bag = (a, w, h, d) => { const p = new V3(...f.at(a, -.075, d / 2 + .008)), n = new V3(Math.sin(a), 0, Math.cos(a)); b.add(faced(rbox(w, h, d, .02), p, n), COL.leather).add(faced(rbox(w + .012, h * .42, d + .012, .016), p.clone().setY(p.y + h * .32), n), COL.leatherDark).add(faced(rbox(.022, .022, .02, .006), p.clone().setY(p.y + h * .1).addScaledVector(n, d / 2 + .008), n), COL.yellow); };
  bag(2.2, .12, .115, .06); bag(-2.45, .095, .1, .055); // tool bags on his belt
}
function makeBoy() {
  const mat = toonMat(null, true), root = new THREE.Group(), hips = joint(root, 0, .64, 0), J = { hips }, seat = new Builder(), coat = new Builder();
  seatOn(seat); hips.add(seat.mesh(mat, inkThin)); J.torso = joint(hips, 0, .06, 0); torsoOn(coat); J.torso.add(coat.mesh(mat, inkThin));
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(.2, .2), new THREE.MeshToonMaterial({ gradientMap: ramp, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTex(256, 256, (c, W) => { // a cog with the sign for craft
    c.translate(W / 2, W / 2); c.fillStyle = '#ffeccb'; c.beginPath(); for (let i = 0; i < 40; i++) { const a = (i + .5) / 40 * Math.PI * 2, r = i % 5 < 2 ? 120 : 98; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.fillStyle = '#1f2f6b'; c.beginPath(); c.arc(0, 0, 78, 0, 7); c.fill(); c.fillStyle = '#ffeccb'; c.font = '92px ' + JP; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('工', 0, 6); }) }));
  badge.position.set(0, .135, -.193); badge.rotation.y = Math.PI; J.torso.add(badge);
  J.head = joint(J.torso, 0, .47, 0);
  const B = { root, J, mat, spinner: hips, worn: {} }, bits = {}; // heads, eyes and ears: every one in data/heads.js, all on the neck
  for (const s in SLOTS) if (SLOTS[s].from) { const g = bits[s] = joint(J.head, 0, 0, 0); g.list = {}; for (const k in SLOTS[s].list) { const f = SLOTS[s].list[k].build; if (f) g.add(g.list[k] = f(mat, B)); } }
  const legs = {}; // every pair in data/legs.js, only one of them showing
  for (const k in LEGS) legs[k] = [];
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    J['leg' + n] = joint(hips, s * .1, -.05, 0); J['shin' + n] = joint(J['leg' + n], 0, -.29, 0);
    for (const k in LEGS) { const l = LEGS[k].build(mat, s); J['leg' + n].add(l.leg); J['shin' + n].add(l.shin); legs[k].push(l.leg, l.shin); }
  }
  const parts = {};
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const socket = joint(J.torso, s * .27, .34, 0);
    parts[n] = { socket };
    for (const k in ARMS) { parts[n][k] = ARMS[k].build(mat, s); socket.add(parts[n][k].arm); } // every arm in data/arms.js
  }
  const inHand = wrenchMesh(mat); inHand.position.set(0, -.012, .03); inHand.rotation.x = .5; parts.R.human.tip.add(inHand);
  const onBack = wrenchMesh(mat); onBack.position.set(-.2, .0, -.29); onBack.quaternion.setFromUnitVectors(new V3(0, 0, 1), new V3(.62, .78, 0).normalize()); J.torso.add(onBack);
  Object.assign(B, { parts, bits,
    wear(side, kind) {
      B.worn[side] = kind;
      if (bits[side]) { const shut = HEADS[B.worn.head]?.closes || []; for (const s in bits) { bits[s].visible = !shut.includes(s); for (const k in bits[s].list) bits[s].list[k].visible = k === B.worn[s]; } return; }
      if (side === 'legs') { for (const k in legs) legs[k].forEach(m => m.visible = k === kind); return; }
      for (const k in ARMS) parts[side][k].arm.visible = k === kind;
      J['arm' + side] = parts[side][kind].arm; J['fore' + side] = parts[side][kind].fore; J['tip' + side] = parts[side][kind].tip;
      if (side === 'R') { inHand.visible = !!ARMS[kind].holdsTool; onBack.visible = !ARMS[kind].holdsTool; }
    }
  });
  for (const s in SLOTS) B.wear(s, starterFor(s));
  return B;
}
