// The shapes that the boy and the robots are built from. Builder in art.js puts them together into one mesh.
'use strict';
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

// ---------- metal ----------
Object.assign(COL, { loaderLite: 0xa9bdb0, rust: 0xa4552e, chrome: 0xd3dde6, shell: 0xe3e9f0, cable: 0x2b2a38, amber: 0xffd27a, orangeLite: 0xff9a45, voltDark: 0xd9a21c });
const flatOf = P => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }; // every side catches the light by itself
// A metal block with its edges cut off. top and low: [width, depth] of that end compared with the size given. lean: how far forward its upper end sits
function plate(w, h, d, c = .04, { top = [1, 1], low = [1, 1], lean = 0 } = {}) {
  c = Math.min(c, w * .45, h * .45, d * .45); const H = [w / 2, h / 2, d / 2], P = [], at = (s, k) => s.map((v, i) => v * (i === k ? H[i] : H[i] - c)), a = new V3(), b = new V3(), m = new V3();
  const tri = (p, q, r) => { a.set(...q).sub(m.set(...p)); b.set(...r).sub(m); m.set(p[0] + q[0] + r[0], p[1] + q[1] + r[1], p[2] + q[2] + r[2]); a.cross(b).dot(m) > 0 ? P.push(...p, ...q, ...r) : P.push(...p, ...r, ...q); }, quad = (p, q, r, s) => { tri(p, q, r); tri(p, r, s); };
  for (let k = 0; k < 3; k++) { const [u, v] = [0, 1, 2].filter(i => i !== k), S = (x, y, z) => { const s = [0, 0, 0]; s[k] = x; s[u] = y; s[v] = z; return s; };
    for (const e of [-1, 1]) { quad(at(S(e, -1, -1), k), at(S(e, 1, -1), k), at(S(e, 1, 1), k), at(S(e, -1, 1), k)); for (const f of [-1, 1]) { const p = [0, 0, 0]; p[u] = e; p[v] = f; const q = [...p]; p[k] = -1; q[k] = 1; quad(at(p, u), at(q, u), at(q, v), at(p, v)); } } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(at([x, y, z], 0), at([x, y, z], 1), at([x, y, z], 2));
  for (let i = 0; i < P.length; i += 3) { const t = P[i + 1] / h + .5; P[i] *= lerp1(low[0], top[0], t); P[i + 2] = P[i + 2] * lerp1(low[1], top[1], t) + lean * t; } return flatOf(P);
}
// A thick sheet cut to an outline of [z, y] points, seen from its left side. Give a third number to round that corner off
function slab(pts, wide, bevel = .012) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, wide - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 8 }); g.translate(0, 0, -(wide - bevel * 2) / 2); g.rotateY(-Math.PI / 2); return g;
}
const _y = new V3(0, 1, 0);
function rod(p, q, r, r2 = r, seg = 10) { // a bar from point p to point q
  const a = new V3(...p), v = new V3(...q).sub(a), l = v.length(), g = new THREE.CylinderGeometry(r2, r, l, seg); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_y, v.normalize())); g.translate(a.x, a.y, a.z); return g;
}
const hose = (pts, r, n = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), n, r, 6);
const mid = (p, q, t) => p.map((v, i) => lerp1(v, q[i], t));
Object.assign(Builder.prototype, {
  pl(w, h, d, c, color, x = 0, y = 0, z = 0, o = {}) { return this.add(plate(w, h, d, c, o), color, x, y, z, o.rx || 0, o.ry || 0, o.rz || 0); }, // o: also top, low and lean, see plate
  rod(p, q, r, color, r2, seg) { return this.add(rod(p, q, r, r2, seg), color); },
  piston(p, q, r, color = COL.dark) { return this.rod(p, mid(p, q, .58), r, color, r, 9).rod(mid(p, q, .54), mid(p, q, .62), r * 1.22, COL.black, r * 1.22, 9).rod(mid(p, q, .6), q, r * .58, COL.chrome, r * .58, 8); },
  bolt(x, y, z, r, o = {}) { return this.add(new THREE.CylinderGeometry(r * .8, r, r * .9, 6), o.color || COL.steel, x, y, z, o.rx ?? Math.PI / 2, 0, o.rz || 0); }, // faces the front unless it is told otherwise
  hub(x, y, z, r, w, color, s = 1) { return this.cyl(r, r, w, color, x, y, z, 0, 0, Math.PI / 2).add(new THREE.CylinderGeometry(r * .62, r * .62, r * .3, 10), COL.steel, x + s * w * .5, y, z, 0, 0, Math.PI / 2).add(new THREE.CylinderGeometry(r * .24, r * .3, r * .3, 6), COL.dark, x + s * (w * .5 + r * .14), y, z, 0, 0, Math.PI / 2); }, // a round joint, with its cover on side s
  paint(g, color, x, y, z, ry = 0, rx = 0) { return this.add(g, color, x, y, z, rx, ry, 0, 1, 1, 1, false); } // flat, without an ink line
});
const sheet = polys => { const P = []; for (const q of polys) for (let i = 1; i < q.length - 1; i++) P.push(...q[0], 0, ...q[i], 0, ...q[i + 1], 0); return flatOf(P); }; // flat shapes that face +z, drawn anticlockwise
const stripes = (w, h, n, slant = .6) => sheet(Array.from({ length: n }, (_, i) => { const s = w / n, x = -w / 2 + i * s + s * .08, k = h * slant, a = s * .5; return [[x, -h / 2], [x + a, -h / 2], [Math.min(w / 2, x + a + k), h / 2], [Math.min(w / 2, x + k), h / 2]]; })); // warning stripes
function chips(w, h, n, seed, size = .05) { // paint knocked off along the edges of a panel w wide and h high
  let s = seed * 7919 + 13; const r = () => (s = s * 16807 % 2147483647) / 2147483647; r();
  return sheet(Array.from({ length: n }, () => { const side = r() * 2 * (w + h), flat = side < 2 * w, x = flat ? side % w - w / 2 : (side % 2 < 1 ? -1 : 1) * w / 2, y = flat ? (side < w ? -1 : 1) * h / 2 : (side - 2 * w) % h - h / 2, k = size * (.5 + r()), lx = k * (flat ? 1.5 : .7), ly = k * (flat ? .7 : 1.5); return Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2, q = .6 + r() * .6; return [Math.max(-w / 2, Math.min(w / 2, x + Math.cos(a) * lx * q)), Math.max(-h / 2, Math.min(h / 2, y + Math.sin(a) * ly * q))]; }); }));
}
const ringed = (r, w, seg = 14, side = 5) => new THREE.TorusGeometry(r, w, side, seg);
// Corrugated iron, w wide and h high, standing on y = 0 with its ridges towards +z. steps: rows from bottom to top. thick: 0 for the front only, when nobody can see the back. top(x): how much higher or lower its upper edge is there
function corrugated(w, h, n, amp = .08, steps = 1, thick = .03, top) {
  const m = n * 2, P = [], x = i => -w / 2 + w * i / m, z = i => i % 2 ? amp / 2 : -amp / 2, y = (i, k) => k * (h + (top ? top(x(i)) : 0)) / steps, back = -amp / 2 - thick, quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < m; i++) { for (let k = 0; k < steps; k++) quad([x(i), y(i, k), z(i)], [x(i + 1), y(i + 1, k), z(i + 1)], [x(i + 1), y(i + 1, k + 1), z(i + 1)], [x(i), y(i, k + 1), z(i)]); if (thick) quad([x(i), y(i, steps), z(i)], [x(i + 1), y(i + 1, steps), z(i + 1)], [x(i + 1), y(i + 1, steps), back], [x(i), y(i, steps), back]); }
  if (!thick) return flatOf(P);
  for (let i = 0; i < m; i += top ? 2 : m) { const j = top ? i + 2 : m; quad([x(j), 0, back], [x(i), 0, back], [x(i), y(i, steps), back], [x(j), y(j, steps), back]); }
  quad([x(0), 0, back], [x(0), 0, z(0)], [x(0), y(0, steps), z(0)], [x(0), y(0, steps), back]); quad([x(m), 0, z(m)], [x(m), 0, back], [x(m), y(m, steps), back], [x(m), y(m, steps), z(m)]); return flatOf(P);
}
function coloured(g, paint) { // gives every triangle its own colour: paint(x, y, z of its middle) returns it
  g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position.array, C = [], c = new THREE.Color(); for (let i = 0; i < P.length; i += 9) { c.set(paint((P[i] + P[i + 3] + P[i + 6]) / 3, (P[i + 1] + P[i + 4] + P[i + 7]) / 3, (P[i + 2] + P[i + 5] + P[i + 8]) / 3)); for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
