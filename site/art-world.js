// The world round the yards: sky, sea, ground, the quay where the practice fights are, and what you see far away.
'use strict';
const SUN_U = .807;
function skyTex() {
  return canvasTex(2048, 1024, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H * .53); g.addColorStop(0, '#2f5fa8'); g.addColorStop(.45, '#6d9fd0'); g.addColorStop(.72, '#ffc79a'); g.addColorStop(.9, '#ff9e6b'); g.addColorStop(1, '#ffd08a');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const sx = W * SUN_U, sy = H * .455, r = c.createRadialGradient(sx, sy, 20, sx, sy, 420); r.addColorStop(0, 'rgba(255,248,214,.95)'); r.addColorStop(.25, 'rgba(255,220,150,.5)'); r.addColorStop(1, 'rgba(255,180,120,0)');
    c.fillStyle = r; c.fillRect(0, 0, W, H); c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(sx, sy, 44, 0, 7); c.fill();
    // big summer clouds: shadow colour first, then the lit side
    const cloud = (x, y, s) => {
      const puffs = []; for (let i = 0; i < 26; i++) { const u = rr(-1, 1); puffs.push([x + u * 170 * s, y - (1 - u * u) * rr(0, 110) * s, rr(22, 52) * s]); }
      for (const [col, dx, dy, k] of [['#e99a86', 0, 6, 1], ['#ffd9bd', -7, -8, .9], ['#fff6e8', -13, -18, .68]]) {
        c.fillStyle = col; c.save(); c.beginPath(); c.rect(0, 0, W, y + 14 * s); c.clip();
        for (const [px, py, pr] of puffs) for (const w of [-W, 0, W]) { c.beginPath(); c.arc(px + dx * s + w, py + dy * s, pr * k, 0, 7); c.fill(); } c.restore();
      }
    };
    for (const [u, v, s] of [[.05, .43, 1.25], [.2, .37, .8], [.33, .44, 1.1], [.47, .33, .6], [.58, .43, 1.35], [.72, .39, .9], [.86, .44, 1.1], [.95, .31, .55]]) cloud(W * u, H * v, s);
    c.fillStyle = 'rgba(255,246,230,.75)'; for (let i = 0; i < 16; i++) { const x = rnd() * W, y = H * rr(.12, .34); c.beginPath(); c.ellipse(x, y, rr(60, 200), rr(2, 5), 0, 0, 7); c.fill(); }
    c.fillStyle = '#8a7fae'; c.beginPath(); c.moveTo(0, H * .503); for (let x = 0; x <= W; x += 16) c.lineTo(x, H * (.499 - .022 * Math.max(0, Math.sin(x * .0062 + 1) + .5 * Math.sin(x * .021)))); c.lineTo(W, H * .51); c.lineTo(0, H * .51); c.fill();
    c.fillStyle = '#c98a6a'; c.fillRect(0, H * .506, W, H);
  });
}

// ---------- ground ----------
const SOIL = 16, SLAB = 12; // metres before each picture repeats
const wrapDraw = (c, W, x, y, f) => { for (const a of [-W, 0, W]) for (const e of [-W, 0, W]) { if (x + a < -160 || x + a > W + 160 || y + e < -160 || y + e > W + 160) continue; c.save(); c.translate(x + a, y + e); f(); c.restore(); } };
const tile = (draw, W = 1024) => { const t = canvasTex(W, W, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const soilTex = () => tile((c, W) => { // trodden earth with stones in it
  c.fillStyle = '#e6cba8'; c.fillRect(0, 0, W, W);
  for (let i = 0; i < 64; i++) { const w = rr(40, 150), h = rr(12, 44), a = rr(-.35, .35), col = ['#dfc19b', '#edd6b6', '#dbbb95', '#ead1ae'][i % 4]; wrapDraw(c, W, rnd() * W, rnd() * W, () => { c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, w, h, a, 0, 7); c.ellipse(w * .5, h * .7, w * .5, h * .5, a, 0, 7); c.fill(); }); }
  for (let i = 0; i < 46; i++) { const l = rr(20, 90), a = rr(-.5, .5); wrapDraw(c, W, rnd() * W, rnd() * W, () => { c.strokeStyle = 'rgba(150,104,84,.32)'; c.lineWidth = rr(2, 4); c.lineCap = 'round'; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, a * 40, l, a * 20); c.stroke(); }); }
  for (let i = 0; i < 150; i++) { const r = rr(3, 9), q = rnd() * 3, k = i % 3; wrapDraw(c, W, rnd() * W, rnd() * W, () => { c.fillStyle = 'rgba(120,80,78,.45)'; c.beginPath(); c.ellipse(r * .35, r * .4, r * 1.1, r * .8, q, 0, 7); c.fill(); c.fillStyle = ['#f3dfc0', '#c9a588', '#d9c2b0'][k]; c.beginPath(); c.ellipse(0, 0, r, r * .72, q, 0, 7); c.fill(); }); }
});
const slabTex = () => tile((c, W) => { // old concrete in slabs of four metres
  const u = W / 3; for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) { c.fillStyle = ['#ded6ce', '#d5ccc6', '#e6ded4', '#cfc6c1'][Math.floor(rnd() * 4)]; c.fillRect(x * u, y * u, u, u); }
  for (let i = 0; i < 40; i++) { const w = rr(30, 120), h = rr(8, 30), col = ['rgba(255,248,236,.5)', 'rgba(176,150,146,.22)'][i % 2], a = rr(-.3, .3); wrapDraw(c, W, rnd() * W, rnd() * W, () => { c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, w, h, a, 0, 7); c.fill(); }); }
  c.lineCap = 'round'; for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(104,88,104,.7)'; c.fillRect(k * u - 2, 0, 4, W); c.fillRect(0, k * u - 2, W, 4); c.fillStyle = 'rgba(255,250,240,.6)'; c.fillRect(k * u + 2, 0, 2, W); c.fillRect(0, k * u + 2, W, 2); } c.fillStyle = 'rgba(104,88,104,.7)'; c.fillRect(W - 2, 0, 2, W); c.fillRect(0, W - 2, W, 2);
  for (let i = 0; i < 22; i++) { const x = Math.floor(rnd() * 3) * u, y = Math.floor(rnd() * 3) * u, sx = rnd() < .5 ? 1 : -1, sy = rnd() < .5 ? 1 : -1, r = rr(8, 26); wrapDraw(c, W, x, y, () => { c.fillStyle = 'rgba(142,112,108,.65)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(sx * r * 1.6, sy * 2); c.lineTo(sx * r, sy * r * .7); c.lineTo(sx * 3, sy * r * 1.5); c.fill(); }); } // broken corners
  for (let i = 0; i < 12; i++) { let x = 0, y = 0, a = rnd() * 6.28; const p = Array.from({ length: 6 }, () => { a += rr(-.7, .7); return [x += Math.cos(a) * 24, y += Math.sin(a) * 24]; }); wrapDraw(c, W, rnd() * W, rnd() * W, () => { c.strokeStyle = 'rgba(120,92,100,.6)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); for (const q of p) c.lineTo(...q); c.stroke(); }); }
});
let _soil, _slab; const groundMat = slab => { const m = o => new THREE.MeshToonMaterial({ map: o, vertexColors: true, gradientMap: ramp, side: THREE.DoubleSide }); return slab ? _slab ||= m(slabTex()) : _soil ||= m(soilTex()); };
function floorMesh(P, C, per, mat, y) { // P: corners as x, z, height. C: a colour for each
  const n = P.length / 3, V = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { V[i * 3] = P[i * 3]; V[i * 3 + 1] = P[i * 3 + 2]; V[i * 3 + 2] = P[i * 3 + 1]; N[i * 3 + 1] = 1; U[i * 2] = P[i * 3] / per; U[i * 2 + 1] = -P[i * 3 + 1] / per; }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', V, 3], ['normal', N, 3], ['uv', U, 2], ['color', new Float32Array(C), 3]]) g.setAttribute(k, new THREE.BufferAttribute(a, s)); const m = new THREE.Mesh(g, mat); m.position.y = y; m.receiveShadow = true; return m;
}
const TONES = [[-9, 0xfff6ea], [-3, 0xfdf3e4], [-.9, 0xf0dfc8], [.6, 0xd4caa2], [2.4, 0xbccf9b], [6, 0xb9dcae]].map(([d, c]) => [d, new THREE.Color(c)]), _tone = new THREE.Color();
const toneAt = d => { let i = 0; while (i < TONES.length - 2 && d > TONES[i + 1][0]) i++; const [a, c] = TONES[i], [e, f] = TONES[i + 1]; return _tone.copy(c).lerp(f, clamp01((d - a) / (e - a))); }; // d: metres from the edge of where you can walk. Bare in the middle, overgrown outside
function meadow(gap, x0, x1, z0, z1, s = 1.7) { // the earth under everything, as a sheet of squares painted by how far they are from a path
  const P = [], C = [], out = 8.4, memo = new Map(), at = (i, j) => { const k = i * 4096 + j; let v = memo.get(k); if (!v) { const x = x0 + i * s, z = z0 + j * s, d = gap(x, z), c = toneAt(d + (noise2(i, j) - .5) * 1.6); memo.set(k, v = [x, z, d > 5 ? -Math.min(.42, (d - 5) * .14) : 0, d, c.r, c.g, c.b]); } return v; };
  for (let i = 0; x0 + i * s < x1; i++) for (let j = 0; z0 + j * s < z1; j++) { const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; if (Math.min(q[0][3], q[1][3], q[2][3], q[3][3]) > out) continue; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(q[k][0], q[k][1], q[k][2]); C.push(q[k][4], q[k][5], q[k][6]); } } return [P, C];
}
function slabPad(P, C, x, z, r, tint, rim = .05) { // a patch of concrete with a worn edge
  const n = 72, R = i => r + Math.sin(i * 2.7) * .1 + Math.sin(i * .9 + x) * .22 + Math.sin(i * .35 + z) * .3, dark = new THREE.Color(0x8d7168), c = new THREE.Color(tint); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, e = (i + 1) / n * 6.2832, p = R(i), q = R((i + 1) % n), at = (w, k, y) => [x + Math.cos(w) * k, z + Math.sin(w) * k, y]; for (const v of [at(a, p + rim, -.008), at(e, q + rim, -.008), at(a, 0, -.008)]) { P.push(...v); C.push(dark.r, dark.g, dark.b); } for (const v of [[x, z, 0], at(e, q, 0), at(a, p, 0)]) { P.push(...v); C.push(c.r, c.g, c.b); } }
}

// ---------- far away ----------
function hut(b, x, z, w, h, ry, wall, roof) { // a house in the distance
  const c = Math.cos(ry), s = Math.sin(ry); b.box(w, h, w * .8, wall, x, h / 2 - .5, z, 0, ry, 0).add(slab([[-w * .5, 0], [w * .5, 0], [0, w * .34]], w * 1.12, 0), roof, x, h - .5, z, 0, ry, 0); for (const u of [-.24, .24]) b.stick(noise2(x, u) < .6 ? 'window' : 'windowDark', x + u * w * c + w * .41 * s, h * .5, z - u * w * s + w * .41 * c, { ry, w: w * .28 });
}
const HILL = [0x7f9458, 0x8b9d5c, 0x748a55], WALLS = [0xe9d8c0, 0xd7b9a0, 0xc9c3cf, 0xc99f8a], ROOFS = [0x4a5a86, 0x8b4a3e, 0x3f6f74];
function buildWorld(scene) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -1; scene.add(sky);
  const seaT = canvasTex(256, 256, (c, W) => { c.fillStyle = '#3f8fa6'; c.fillRect(0, 0, W, W); for (let i = 0; i < 70; i++) { c.fillStyle = ['#ffe2b0', '#6db5bd', '#2f7a96', '#ffc58a'][i % 4]; c.beginPath(); c.ellipse(rnd() * W, rnd() * W, rr(5, 24), rr(1, 2.2), 0, 0, 7); c.fill(); } });
  seaT.wrapS = seaT.wrapT = THREE.RepeatWrapping; seaT.repeat.set(26, 34); const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ map: seaT })); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.4; scene.add(sea);
  const land = new THREE.Mesh(new THREE.CircleGeometry(190, 40, Math.PI * 1.12, Math.PI * .76), new THREE.MeshToonMaterial({ color: 0xa7a86a, gradientMap: ramp })); land.rotation.x = -Math.PI / 2; land.position.y = -.45; scene.add(land);

  // the quay: earth, a concrete floor, and a ring painted on it
  const own = []; // everything that is only drawn near the quay
  { const P = [], C = [], n = 48, R = [0, 8, 13, 15.5, 18, 22, 26, 30], at = (i, j) => { const a = (j % n) / n * 6.2832, r = R[i], c = toneAt(r - 16 + (noise2(i, j % n) - .5) * 2.4); return [[Math.cos(a) * r, Math.sin(a) * r, 0], [c.r, c.g, c.b]]; }; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) for (const [k, l] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) { const [p, c] = at(i + k, j + l); P.push(...p); C.push(...c); } own.push(floorMesh(P, C, SOIL, groundMat(), 0)); }
  { const P = [], C = []; slabPad(P, C, 0, 0, 14.4, 0xf4ebe0); own.push(floorMesh(P, C, SLAB, groundMat(true), .012)); } for (const [r, w] of [[8.95, .1], [8.6, .05]]) { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + w, 60, 1, .2, 5), new THREE.MeshToonMaterial({ color: 0xe8b13a, gradientMap: ramp })); m.rotation.x = -Math.PI / 2; m.position.y = .018; m.receiveShadow = true; own.push(m); }

  const b = new Builder(), plug = new Builder(), town = new Builder(), far = new Builder(); // plug: the heap where the road to the other yards comes in
  b.cyl(30, 31, 1.6, 0x9c7a68, 0, -.86, 0); for (let i = 0; i < 22; i++) { const a = -Math.PI / 2 + (i - 10.5) * .15; b.add(new THREE.CylinderGeometry(.3, .3, .7, 8), COL.black, Math.cos(a) * 30.6, -.75, Math.sin(a) * 30.6, 0, 0, Math.PI / 2 ); if (i % 2) place(b, 'tetrapod', Math.cos(a) * 33, -1.3 + noise2(i, 1) * .5, Math.sin(a) * 33, { ry: i * 1.7, rx: i * .4, k: 1.1 }); }
  for (const [x, z, r, h, n] of [[-19, 2, 4.2, 5, 34], [-17, 11, 3.6, 4, 26], [-9, 18, 4, 4.6, 30], [2, 20, 4.4, 5.4, 34], [12, 17, 4, 4.4, 28], [19, 7, 4, 5.2, 32], [20, -3, 3, 3, 18], [-20, -7, 3, 2.6, 16]]) heap(x === 2 ? plug : b, x, z, r, h, n);
  car(b, -17, 2.9, 4.5, .7, 0xb63d3a, .12, 'sedan'); car(b, -19.5, 0, -2.5, 1.9, 0x4f8f8b, 0, 'van'); car(b, -19.3, 1.72, -2.7, 2.1, 0xd9a13b, .05, 'keiTruck'); car(b, 17.6, 0, -9, -.6, 0xe9dcc0, 0, 'keiTruck'); car(b, 17.8, 3.1, 9, .4, 0x4a6391, -.14, 'sedan'); car(plug, 5, 3.4, 19, 1.3, 0xd9c79e, .1, 'van'); place(b, 'forklift', -15.6, 0, 14.6, { ry: 2.4, tint: COL.yellow });
  for (const [x, z] of [[14.6, -11.2], [15.5, -10.4], [-14.8, -10.6]]) place(b, 'drum', x, .5, z, { tint: anyOf(JUNK) }); place(b, 'tyres', -16.2, 0, -9.6); place(far, 'claw', -24, 0, 14, { ry: 1.9, k: .9 }); place(far, 'tower', 23, 0, 13, { tint: 0xd7e0e2, ry: -2.1 });
  for (let i = -6; i <= 6; i++) { const a = -Math.PI / 2 + i * .135, x = Math.cos(a) * 21, z = Math.sin(a) * 21, ry = -a - Math.PI / 2; b.pl(2.8, .62, .6, .08, 0xe6d3bb, x, .31, z, { ry, top: [1, .72] }); if (i % 3 === 0) b.add(lathe([[.2, 0], [.13, .1], [.13, .34], [.24, .42], [.24, .52], [.1, .58]], 10), COL.dark, x, .6, z); if (i === -4 || i === 4) { beam(b, [x, 0, z], [x, 4.6, z], .07, COL.dark, 6); b.pl(.5, .16, .8, .04, COL.dark, x, 4.65, z + .3, { ry }).box(.36, .04, .6, 0xffeec2, x, 4.56, z + .3); } if (i % 2) b.stick('hazard', x - Math.sin(a - 1.57) * 0 - Math.cos(a) * .27, .3, z - Math.sin(a) * .27, { ry: ry, w: 2.2, h: .34 }); }
  // workbench under a tin roof, and a drinks machine
  const wx = 11.5, wz = -11, ry = -.75, c = Math.cos(ry), s = Math.sin(ry), to = (x, z) => [wx + x * c + z * s, wz - x * s + z * c]; place(b, 'workbench', wx, 0, wz, { ry }); { const [x, z] = to(0, -.88); place(b, 'toolBoard', x, 0, z, { ry }); } for (const p of POSTS) { const [x, z] = to(...p); beam(b, [x, 0, z], [x, 3.2, z], .08, COL.woodDark, 7); } place(b, 'tinRoof', wx + s * .1, 3.25, wz + c * .1, { ry, rx: .12 }); { const [x, z] = to(.22, 1.87); b.stick('repair', x, 2.78, z, { ry, w: 1.5 }); }
  place(b, 'drinks', 14.2, 0, -7.6, { ry: -1.15 }); const f = drinksFront(); f.position.set(14.2 + Math.sin(-1.15) * .435, 1.14, -7.6 + Math.cos(-1.15) * .435); f.rotation.y = -1.15; own.push(f);
  // power poles and their wires
  const poles = [[-24, -10], [-22, 10], [-6, 24], [14, 22], [25, 4]]; for (const [x, z] of poles) place(far, 'pole', x, 0, z, { ry: Math.atan2(x, z), k: 1.25 }); const wires = []; for (let i = 0; i < poles.length - 1; i++) sag(wires, poles[i], poles[i + 1], 9.8, 1.6); scene.add(lineMesh(wires));
  b.stick('yard', -14.2, 2.4, 7.6, { ry: 1.95, w: 4.4, h: 1.1 }).stick('careful', 15.6, 1.9, 2.2, { ry: -1.5, w: 1.6 }); for (const [x, z] of [[-14.4, 5.6], [-14.0, 9.6]]) beam(b, [x - .1, 0, z], [x - .1, 3, z], .06, COL.woodDark, 5); b.box(4.6, 1.3, .08, COL.woodDark, -14.27, 2.4, 7.57, 0, 1.95, 0); beam(b, [15.7, 0, 2.2], [15.7, 2.3, 2.2], .05, COL.woodDark, 5); b.box(1.7, .9, .05, COL.woodDark, 15.64, 1.9, 2.2, 0, -1.5, 0);
  for (const [n, x, z, w, t] of [['puddle', -6.4, 5.6, 3.2, .6], ['oil', 5, 7.4, 2.2, 1], ['oil', -8.6, -4.4, 1.8, 2.2], ['cracks', 3.4, -6.2, 2.6, 0], ['cracks', -3, 10, 2.8, 2], ['cracks', 9.8, 1.4, 2.2, 4], ['tracks', -11.5, 1.8, 1.7, .5], ['skid', 6.6, -2.4, 4.6, 2], ['manhole', -10.4, 8.6, 1.1, 0], ['gravel', 11.4, 9.2, 2.6, 0], ['gravel', -13, -5, 2.8, 1], ['hazard', 2.2, 13.4, 5, 0], ['leaves', 12.6, -4.8, 1.6, 0], ['at-quay', 0, 0, 5.4, 0]]) b.lay(n, x, z, w, t, .03);
  { const gr = new Builder(); for (let i = 0; i < 120; i++) { const a = rnd() * 6.28, d = rr(14.9, 22); tuft(gr, Math.cos(a) * d, Math.sin(a) * d, rr(.8, 1.2)); } const gm = new THREE.Mesh(gr.geo(), toonMat()); gm.receiveShadow = true; own.push(gm); }

  // out at sea
  place(far, 'ship', 14, -1.6, -66, { ry: -1.35 }); place(far, 'lighthouse', 46, -1.2, -52); place(far, 'portCrane', -52, -1, -30, { ry: .9 }); far.pl(26, 2.4, 15, .3, 0xb9a79a, -55, -1.4, -30, { ry: .9 }); for (const [x, z, t] of [[-50, -22, 0xb5532f], [-59, -30, 0x4a6391], [-46, -36, 0xd9a13b]]) { place(far, 'box', x, -.2, z, { ry: .9, tint: t }); place(far, 'box', x + .3, 2.3, z, { ry: 1, tint: 0x4f8f8b }); }
  // the little town, with hills behind it. It moves along with the yards, see yard.js
  for (let i = 0; i < 24; i++) { const a = rr(1.0, 2.5) + (i % 2 ? .4 : -.4), d = rr(38, 58); hut(town, Math.cos(a) * d, Math.sin(a) * d, rr(3.4, 6), rr(2.8, 5.6), Math.PI + rr(-.5, .5) - (a - 1.57), WALLS[i % 4], ROOFS[i % 3]); if (i % 2) place(town, i % 4 === 1 ? 'tree' : 'cedar', Math.cos(a + .06) * (d + 5), -.4, Math.sin(a + .06) * (d + 5), { k: rr(1, 1.7) }); }
  place(town, 'tower', 34, -.4, 30, { k: 1.5, tint: 0xd7e0e2, ry: 3.6 }); for (const [x, z, r, h] of [[-46, 78, 26, 17], [-8, 92, 34, 22], [38, 84, 28, 15], [78, 62, 24, 12], [-84, 52, 26, 13]]) mound(town, x, z, r, h, 13, HILL); for (let i = 0; i < 26; i++) { const x = rr(-70, 70), z = rr(56, 70); place(town, 'cedar', x, -.6, z + Math.abs(x) * -.1, { k: rr(1.3, 2.4) }); }
  for (const s2 of [-1, 1]) town.box(.5, 6, .5, COL.red, -8 + s2 * 2.6, 24, 86); town.box(8, .6, .7, COL.red, -8, 27.2, 86).box(6.4, .4, .5, COL.red, -8, 25.7, 86); // a gate on the hill
  const W2 = { plug: plug.whole(), town: town.whole() }; W2.quay = b.whole(); W2.quay.add(...own); const out = far.whole(); out.castShadow = W2.town.castShadow = false; scene.add(W2.quay, out, W2.plug, W2.town);
  const life = new Life(scene, { gulls: [2, 14, -34], smoke: [[14 + 3.2, 12.4, -68.6]], blink: [[-24 + 6.1, 11.2, 11.9], [-52, 22, -30]] });
  return { sea: seaT, sky, life, ...W2 };
}
const sag = (out, [x1, z1], [x2, z2], y, drop, offs = [-1.2, 0, 1.2], y2 = y) => { const l = Math.hypot(x2 - x1, z2 - z1) || 1, nx = (z2 - z1) / l, nz = -(x2 - x1) / l; for (const o of offs) { let was = null; for (let k = 0; k <= 12; k++) { const t = k / 12, p = [lerp1(x1, x2, t) + nx * o, lerp1(y, y2, t) - Math.sin(t * Math.PI) * drop, lerp1(z1, z2, t) + nz * o]; if (was) out.push(...was, ...p); was = p; } } }; // wires that hang between two points
const lineMesh = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: INK })); };

// ---------- small things that move ----------
const WING = [[0, 0, .16], [0, 0, -.16], [.5, .12, -.02], [.5, .12, -.02], [0, 0, -.16], [.5, .12, -.14], [.5, .12, -.02], [.5, .12, -.14], [1.05, .02, -.2]];
class Life { // o: gulls [x, height, z] of the middle of their circle. smoke: chimneys [x, height, z, how big, how wide at the bottom]. blink: red lamps. cloth: washing on a line [x, y, z, turn, length]. turbine: [x, z, turn]
  constructor(root, o) {
    this.g = new THREE.Group(); root.add(this.g); this.o = o; const flat = (c, x = {}) => new THREE.MeshBasicMaterial({ color: c, ...x });
    if (o.gulls) { this.wing = new THREE.BufferGeometry(); this.wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 18 * 3), 3)); const m = new THREE.Mesh(this.wing, flat(0xffffff, { side: THREE.DoubleSide })); m.frustumCulled = false; this.g.add(m); }
    if (o.smoke) { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshToonMaterial({ color: 0xf6e4d6, gradientMap: ramp }), o.smoke.length * 7); m.frustumCulled = false; this.g.add(this.puffs = m); }
    if (o.blink) { const b = new Builder(); for (const p of o.blink) b.add(new THREE.SphereGeometry(.24, 8, 6), 0xffffff, ...p); this.g.add(this.lamps = new THREE.Mesh(b.geo(), flat(0xff3b30, { fog: false }))); }
    if (o.cloth) this.cloth = o.cloth.map(([x, y, z, ry, n]) => { const c = new Builder(); beam(c, [-n / 2 - .3, 0, 0], [n / 2 + .3, 0, 0], .02, INK, 3); for (let i = 0; i < n; i++) { const k = [COL.white, 0x7fb3e0, COL.red, 0xffd98a][i % 4], q = i - n / 2 + .5; if (i % 2) c.box(.52, .74, .04, k, q, -.42, 0); else c.box(.5, .62, .05, k, q, -.38, 0).box(.24, .2, .05, k, q - .32, -.18, 0, 0, 0, .5).box(.24, .2, .05, k, q + .32, -.18, 0, 0, 0, -.5); } const m = c.mesh(toonMat(), inkThin); m.position.set(x, y, z); m.rotation.set(0, ry, 0, 'YXZ'); this.g.add(m); return m; });
    if (o.turbine) { this.blades = o.turbine.map(([x, z, ry]) => { const h = new THREE.Group(), r = new Builder().add(new THREE.SphereGeometry(.7, 8, 6), COL.white); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832; r.add(rod([Math.sin(a) * .5, Math.cos(a) * .5, 0], [Math.sin(a) * 9, Math.cos(a) * 9, 0], .42, .12, 4), COL.white); } const m = new THREE.Mesh(r.geo(), toonMat()); h.position.set(x, 21.7, z); h.rotation.y = ry; m.position.z = 1.9; h.add(m); this.g.add(h); return m; }); }
  }
  update(t) {
    const o = this.o; if (this.wing) { const a = this.wing.attributes.position; let k = 0; for (let i = 0; i < 6; i++) { const w = i * 1.1 + t * (.16 + (i % 2) * .05), r = 9 + i * 2.6, X = o.gulls[0] + Math.cos(w) * r, H = o.gulls[1] + (i % 3) * 1.8 + Math.sin(t * .5 + i), Z = o.gulls[2] + Math.sin(w) * r * .6, f = Math.sin(t * 5 + i * 7) * Math.max(0, Math.sin(t * .7 + i * 2)) * .5, c = Math.cos(-w), s = Math.sin(-w); for (const d of [-1, 1]) for (const [x, y, z] of WING) { const p = x * d * 1.3, q = z * 1.3; a.setXYZ(k++, X + p * c + q * s, H + y + x * f, Z - p * s + q * c); } } a.needsUpdate = true; }
    if (this.puffs) { let i = 0; o.smoke.forEach(([x, y, z, k = 1, w = .35], j) => { for (let n = 0; n < 7; n++) { const u = (t * .09 + n / 7 + j * .37) % 1, s = (w + u * 1.7) * k * Math.min(1, (1 - u) * 3) + .001; this.puffs.setMatrixAt(i++, _pm.compose(_pt.set(x + u * u * 6 * k, y + u * 7 * k, z + Math.sin(u * 5 + j) * .5), _pq.identity(), _ps.setScalar(s))); } }); this.puffs.instanceMatrix.needsUpdate = true; }
    if (this.lamps) this.lamps.visible = t % 1.8 < .9; if (this.cloth) this.cloth.forEach((m, i) => { m.rotation.x = Math.sin(t * 1.7 + i * .8) * .22 + .1; }); if (this.blades) this.blades.forEach((m, i) => { m.rotation.z = t * (.5 + i * .12); });
  }
}
