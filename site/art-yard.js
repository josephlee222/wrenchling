// Everything you see in the scrapyard you explore. The yard itself is described in data/yard.js.
'use strict';
function stamp(b, m, x, y, z, ry = 0, tint) { // copy a finished model into a bigger one, turned and tinted
  const c = Math.cos(ry), s = Math.sin(ry), T = tint === undefined ? { r: 1, g: 1, b: 1 } : new THREE.Color(tint);
  for (let i = 0; i < m.p.length; i += 3) {
    b.p.push(m.p[i] * c + m.p[i + 2] * s + x, m.p[i + 1] + y, m.p[i + 2] * c - m.p[i] * s + z);
    for (const k of ['n', 's']) b[k].push(m[k][i] * c + m[k][i + 2] * s, m[k][i + 1], m[k][i + 2] * c - m[k][i] * s);
    b.c.push(m.c[i] * T.r, m.c[i + 1] * T.g, m.c[i + 2] * T.b);
  }
  return b;
}
const KIT = { // pieces to build with. White parts take the tint
  tin() { const b = new Builder().box(2.42, 1.75, .06, 0xffffff, 0, .95, 0).box(2.42, .1, .12, 0xb9b4b8, 0, 1.8, 0); for (let i = -3; i < 4; i++) b.box(.12, 1.7, .12, 0xf0ece8, i * .34, .95, 0); return b.cyl(.06, .06, 2.0, 0x6d5648, 1.2, 1, 0); },
  fence() { const b = new Builder().box(2.42, .55, .3, 0xd9cfc6, 0, .27, 0).box(2.42, .07, .07, 0x8d97a3, 0, 1.75, 0).box(2.42, .05, .05, 0x8d97a3, 0, 1.15, 0).cyl(.06, .06, 1.5, 0x6d7480, 1.2, 1.1, 0); for (let i = -2; i < 3; i++) b.box(.035, 1.2, .035, 0x8d97a3, i * .48, 1.15, 0); return b; },
  box() { const b = new Builder().box(6.1, 2.4, 2.4, 0xffffff, 0, 1.25, 0).box(6.16, .14, 2.46, 0xcfcfd4, 0, .1, 0).box(6.16, .14, 2.46, 0xcfcfd4, 0, 2.43, 0); for (let i = -5; i < 6; i++) b.box(.16, 2.1, 2.5, 0xe6e6ea, i * .52, 1.25, 0); for (const s of [-1, 1]) b.box(.08, 2.1, 1.05, 0xf2f2f2, 3.06, 1.25, s * .56).cyl(.035, .035, 2.1, 0x8d97a3, 3.13, 1.25, s * .2); return b; },
  pole() { return new Builder().cyl(.13, .18, 8, 0x6d5648, 0, 4, 0).box(2.2, .13, .13, 0x6d5648, 0, 7.3, 0).cyl(.22, .22, .6, 0x9aa3ab, .3, 6.4, 0).box(.9, .08, .08, 0x6d5648, .5, 5.2, .2).cone(.3, .3, 0x3f6f74, .9, 5.05, .2); },
  coil() { const b = new Builder().rb(2.4, 1.9, 1.7, .1, 0x9aa3ab, 0, .95, 0).box(2.5, .16, 1.8, 0x6d7480, 0, 1.95, 0).box(.7, .5, .06, COL.volt, 0, 1.1, .87); for (const x of [-.7, 0, .7]) { b.cyl(.1, .14, 1.2, 0xe9dcc0, x, 2.6, 0).cyl(.09, .09, .12, COL.copper, x, 3.25, 0); for (let i = 0; i < 3; i++) b.cyl(.22, .22, .07, 0xd9cfc6, x, 2.3 + i * .28, 0); } for (let i = -4; i < 5; i++) b.box(.07, 1.4, .14, 0x6d7480, i * .24, .95, -.9); return b; },
  tyres() { const b = new Builder(); for (let i = 0; i < 4; i++) b.tor(.38, .16, COL.black, (i % 2) * .06, .17 + i * .3, 0, Math.PI / 2); return b.tor(.38, .16, COL.black, .95, .17, .2, Math.PI / 2); },
  barrel() { return new Builder().cyl(.42, .42, 1.1, 0xffffff, 0, .55, 0).cyl(.45, .45, .07, 0xd0d0d4, 0, .4, 0).cyl(.45, .45, .07, 0xd0d0d4, 0, .78, 0); },
  bench() { return new Builder().box(3.4, .16, 1.3, 0x9a6a3f, 0, 1, 0).box(3.0, .8, 1, 0x5f6f86, 0, .45, 0).rb(.5, .34, .4, .05, COL.red, -1, 1.25, .1).box(.9, .1, .16, COL.steel, .4, 1.14, 0, 0, .5, 0); },
  house() { const b = new Builder().box(7, 3.2, 4.6, 0xe9d8c0, 0, 1.6, 0).box(7.1, .5, 4.7, 0x7a4f34, 0, .25, 0).box(1.6, 2.2, .1, 0x5a3f2e, -1.9, 1.2, 2.33).box(2.1, 1.1, .1, 0xffd98a, 1.4, 1.8, 2.33).box(2.3, .12, .16, 0x7a4f34, 1.4, 1.8, 2.36).box(.12, 1.2, .16, 0x7a4f34, 1.4, 1.8, 2.36); b.box(8, .16, 3.1, 0x4a5a86, 0, 3.95, 1.35, .52, 0, 0).box(8, .16, 3.1, 0x4a5a86, 0, 3.95, -1.35, -.52, 0, 0).box(8.1, .22, .4, 0x39405a, 0, 4.7, 0).cyl(.16, .16, 1.4, 0x9aa3ab, 2.6, 5, -.6); return b; },
  crane() { const b = new Builder(); for (const s of [-1, 1]) { b.box(.5, 8.5, .5, 0xffc928, s * 13.2, 4.2, -1.2, 0, 0, s * .02).box(.5, 8.5, .5, 0xffc928, s * 13.2, 4.2, 1.2, 0, 0, s * .02).box(.4, .4, 2.6, 0xffc928, s * 13.2, 2.6, 0); } return b.box(27.6, .7, .6, 0xf0ab2c, 0, 8.6, -1.2).box(27.6, .7, .6, 0xf0ab2c, 0, 8.6, 1.2).box(1.8, 1, 3.2, 0x39405a, 1.6, 9.1, 0).cyl(.04, .04, 3, INK, 1.6, 7, 0).rb(1.6, .3, 1, .1, COL.red, 1.6, 5.5, 0); }
};
const PAINT = { tin: [0xb98d7a, 0x8fb0aa, 0xd9c79e, 0x9aa3ab, 0xc97f5a, 0x7f95b8], boxes: [0xb5532f, 0x4f8f8b, 0xd9a13b, 0x4a6391, 0xb63d3a, 0x7c8088], dark: [0x4a4a66, 0x3f4a5e, 0x574a60] };

// ---------- the shape of the yard ----------
const segNear = (x, z, [x1, z1, x2, z2]) => { const dx = x2 - x1, dz = z2 - z1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz))); return [x1 + dx * t, z1 + dz * t]; };
const SHAPES = [...Object.values(YARD.places).map(p => ({ x: p.x, z: p.z, r: p.r })), ...Object.values(YARD.roads).map(q => ({ seg: q, r: q[4] }))];
const shapeGap = (s, x, z) => { const [cx, cz] = s.seg ? segNear(x, z, s.seg) : [s.x, s.z]; return Math.hypot(x - cx, z - cz) - s.r; };
const walkGap = (x, z, skip) => { let d = 99; for (const s of SHAPES) if (s !== skip) d = Math.min(d, shapeGap(s, x, z)); return d; }; // below 0: you can stand there
const acrossRoad = (road, t) => { const [x1, z1, x2, z2] = YARD.roads[road], l = Math.hypot(x2 - x1, z2 - z1); return { x: x1 + (x2 - x1) * t, z: z1 + (z2 - z1) * t, ry: Math.atan2(x1 - x2, z1 - z2), dx: (x2 - x1) / l, dz: (z2 - z1) / l }; };

function dirtTex() { // repeats every 12 metres
  const t = canvasTex(768, 768, (c, W) => {
    c.fillStyle = '#d3ab82'; c.fillRect(0, 0, W, W); const u = W / 12, wrap = (x, y, f) => { for (const a of [-W, 0, W]) for (const e of [-W, 0, W]) { c.save(); c.translate(x + a, y + e); f(); c.restore(); } };
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) if (rnd() < .62) { c.fillStyle = ['#cfbfae', '#c5b2a2', '#d4c5b3', '#bfac9e'][Math.floor(rnd() * 4)]; c.fillRect(x * u * 4 + 2, y * u * 4 + 2, u * 4 - 4, u * 4 - 4); }
    for (let i = 0; i < 26; i++) { const w = rr(16, 70), h = rr(8, 30), a = rnd() * 3, col = ['#e0b68a', '#c99f78', '#dcc3a4'][i % 3]; wrap(rnd() * W, rnd() * W, () => { c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, w, h, a, 0, 7); c.fill(); }); }
    for (let i = 0; i < 3; i++) { const x = rnd() * W, y = rnd() * W, q = Array.from({ length: 6 }, () => [rr(-26, 26), rr(-20, 20), rr(5, 24), rr(3, 14), rnd() * 3]); wrap(x, y, () => { c.fillStyle = 'rgba(90,60,70,.15)'; for (const [a, e, w, h, r] of q) { c.beginPath(); c.ellipse(a, e, w, h, r, 0, 7); c.fill(); } }); }
    c.strokeStyle = 'rgba(110,80,85,.35)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { let x = rr(80, W - 80), y = rr(80, W - 80); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo(x += rr(-20, 20), y += rr(-20, 20)); c.stroke(); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function groundOf() { // one sheet under every place and road, painted by position so the pieces join up
  const P = [], tri = (...v) => { for (const [x, z] of v) P.push(x, 0, z); };
  for (const s of SHAPES) if (s.seg) { const [x1, z1, x2, z2] = s.seg, l = Math.hypot(x2 - x1, z2 - z1), w = s.r + 4.5, nx = (z2 - z1) / l * w, nz = -(x2 - x1) / l * w; tri([x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x2 + nx, z2 + nz]); tri([x2 + nx, z2 + nz], [x1 - nx, z1 - nz], [x2 - nx, z2 - nz]); }
    else { const R = s.r + 7; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.2832, e = (i + 1) / 30 * 6.2832; tri([s.x, s.z], [s.x + Math.cos(e) * R, s.z + Math.sin(e) * R], [s.x + Math.cos(a) * R, s.z + Math.sin(a) * R]); } }
  const g = new THREE.BufferGeometry(), n = P.length / 3, N = new Float32Array(n * 3), U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { N[i * 3 + 1] = 1; U[i * 2] = P[i * 3] / 12; U[i * 2 + 1] = -P[i * 3 + 2] / 12; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ map: dirtTex(), gradientMap: ramp, side: THREE.DoubleSide })); m.position.y = -.03; m.receiveShadow = true; return m;
}

const POSTS = [[-2, -.9], [2, -.9], [2, 1.1], [-2, 1.1]], LID = { w: 4.8, h: .12, d: 3.2 };
function makeShelter(x, z, ry) { // the tin roof over a workbench. Its parts can turn to glass, so it never hides him: fade[0] is the roof and its sign, fade[1] the posts
  const c = Math.cos(ry), s = Math.sin(ry), g = new THREE.Group(), glass = () => { const m = toonMat(); m.transparent = true; return m; }, b = new Builder(); g.position.set(x, 0, z); g.rotation.y = ry; for (const [px, pz] of POSTS) b.cyl(.08, .08, 3.2, 0x7a4f34, px, 1.6, pz);
  const legs = b.mesh(glass(), inkWorld), lid = new Builder().box(LID.w, LID.h, LID.d, 0x4f8f8b, 0, 0, 0).mesh(glass(), inkWorld), board = sign('修理', 1.5, .7, '#17bfae', '#fff', {}), edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(LID.w, LID.h, LID.d)), new THREE.LineBasicMaterial({ color: INK }));
  lid.position.set(0, 3.25, .1); lid.rotation.x = .12; edge.visible = false; lid.add(edge); board.position.set(.22, 2.75, 1.85); board.material.transparent = true; g.add(legs, lid, board);
  const look = (list, line) => k => { for (const m of list) { m.material.opacity = k; if (m.children[0]) m.children[0].visible = k > .97; } if (line) line.visible = k <= .97; };
  return { g, x, z, ry, c, s, w: 3.4, d: 1.3, lid, posts: POSTS.map(([a, e]) => ({ x: x + a * c + e * s, z: z - a * s + e * c, r: .12 })), fade: [{ k: 1, look: look([lid, board], edge) }, { k: 1, look: look([legs]) }] };
}

function buildYard(scene) {
  seed = 11; const root = new THREE.Group(); scene.add(root); root.add(groundOf()); const kit = {}; for (const k in KIT) kit[k] = KIT[k]();
  const chunks = [], pick = a => a[Math.floor(rnd() * a.length)], bumps = [], put = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; return m; };
  const chunk = (x, z, r, b, ...more) => { const g = new THREE.Group(); g.add(b.mesh(toonMat(), inkWorld), ...more); root.add(g); chunks.push({ g, x, z, r }); };
  const clear = (x, z, r) => walkGap(x, z) > r && Object.values(YARD.benches).every(([bx, bz]) => Math.hypot(x - bx - 3.1, z - bz + 2.8) > r + 2.4) && Math.hypot(x, z) > 25 + r; // room for something big here?
  const wall = (b, look, x, z, ry) => { // one length of wall, facing in
    if (look === 'fence') return stamp(b, kit.fence, x, 0, z, ry); stamp(b, kit.tin, x, 0, z, ry, pick(PAINT[look] || PAINT.tin));
    if (rnd() < .16) { const q = { x: x + Math.sin(ry) * .75, z: z + Math.cos(ry) * .75, r: .5 }; bumps.push(q); stamp(b, rnd() < .5 ? kit.tyres : kit.barrel, q.x, 0, q.z, rnd() * 6, rnd() < .5 ? pick(JUNK) : undefined); }
  };
  const behind = (b, p, x, z, ry) => { // what towers over the wall
    if (!clear(x, z, 3.2)) return; const k = rnd();
    if (p.look === 'boxes') { stamp(b, kit.box, x, 0, z, ry + rr(-.1, .1), pick(PAINT.boxes)); if (k < .7) stamp(b, kit.box, x + rr(-.5, .5), 2.5, z, ry + rr(-.14, .14), pick(PAINT.boxes)); if (k < .25) stamp(b, kit.box, x, 5, z, ry + rr(-.3, .3), pick(PAINT.boxes)); }
    else if (p.look === 'fence' && k < .6) stamp(b, kit.coil, x, 0, z, ry); else if (k < .22) { car(b, x, 0, z, rnd() * 6, pick(JUNK)); car(b, x + rr(-.3, .3), 1.3, z, rnd() * 6, pick(JUNK), .05); car(b, x, 2.6, z, rnd() * 6, pick(JUNK), -.06); } else heap(b, x, z, rr(2.6, 3.4), rr(3, 5), 15);
  };
  for (const [id, p] of Object.entries(YARD.places)) {
    if (!p.look) continue; const b = new Builder(), own = SHAPES.find(s => s.x === p.x && s.z === p.z), n = Math.round(2 * Math.PI * (p.r + .6) / 2.4);
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, x = p.x + Math.cos(a) * (p.r + .6), z = p.z + Math.sin(a) * (p.r + .6), ry = Math.atan2(-Math.cos(a), -Math.sin(a)); if (walkGap(x, z, own) > .5 && !Object.values(YARD.benches).some(([bx, bz]) => Math.hypot(x - bx - 3.1, z - bz + 2.8) < 3)) wall(b, p.look === 'boxes' ? 'tin' : p.look, x, z, ry); }
    const big = Math.round(2 * Math.PI * (p.r + 5) / 7.2); for (let i = 0; i < big; i++) { const a = (i + .5) / big * 6.2832; behind(b, p, p.x + Math.cos(a) * (p.r + 4.7), p.z + Math.sin(a) * (p.r + 4.7), Math.atan2(-Math.cos(a), -Math.sin(a))); }
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = p.r + rr(-.5, .3), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (walkGap(x, z, own) > 1) for (let k = 0; k < 3; k++) b.add(new THREE.ConeGeometry(.07, rr(.35, .8), 3), [0x7f9a3f, 0x9db04a, 0x5f8240][k], x + rr(-.25, .25), .25, z + rr(-.25, .25), rr(-.4, .4), 0, rr(-.4, .4)); }
    const more = []; for (const k of [.7, 3.6]) { const a = k + p.x * .1, x = p.x + Math.cos(a) * (p.r + 1.5), z = p.z + Math.sin(a) * (p.r + 1.5); if (walkGap(x, z) > 1) stamp(b, kit.pole, x, 0, z, a); }
    if (id === 'home') stamp(b, kit.house, -30, 0, 108.5, Math.PI); if (id === 'lanes') stamp(b, kit.crane, -24, 0, 58, -.257);
    const d = sign(p.jp, 4.4, 1.5, null, 'rgba(255,247,230,.75)'); d.rotation.order = 'YXZ'; d.position.set(p.x, .012, p.z); d.rotation.set(-Math.PI / 2, 0, 0); more.push(d); chunk(p.x, p.z, p.r + 8, b, ...more);
  }
  for (const s of SHAPES) if (s.seg) { // walls along the roads
    const b = new Builder(), [x1, z1, x2, z2] = s.seg, l = Math.hypot(x2 - x1, z2 - z1), dx = (x2 - x1) / l, dz = (z2 - z1) / l, n = Math.ceil((l + 4) / 2.4);
    for (const o of [-1, 1]) for (let i = 0; i <= n; i++) { const t = i / n * (l + 4) - 2, x = x1 + dx * t + dz * o * (s.r + .6), z = z1 + dz * t - dx * o * (s.r + .6); if (walkGap(x, z, s) > .4 && Math.hypot(x, z) > 13.5) wall(b, 'tin', x, z, Math.atan2(-dz * o, dx * o)); if (i % 3 === 1) behind(b, { look: 'tin' }, x + dz * o * 4, z - dx * o * 4, 0); }
    if (b.p.length) chunk((x1 + x2) / 2, (z1 + z2) / 2, l / 2 + 6, b);
  }
  const shelters = Object.entries(YARD.benches).filter(([id]) => id !== 'quay').map(([, [x, z]]) => { const s = makeShelter(x + 3.1, z - 2.8, -.75); chunk(x, z, 5, stamp(new Builder(), kit.bench, s.x, 0, s.z, s.ry), s.g); bumps.push(...s.posts); return s; });
  return { root, chunks, shelters, bumps };
}

// ---------- things that move or change ----------
const GATE = { shutter: 0xff7f1f, wall: 0xff7f1f, cables: 0x17bfae, fuse: 0xffdf3d, plate: 0xe5323b }; // painted in the colour of the arm that opens them
function makeThing(o) { // built round its own middle, facing +z
  const g = new THREE.Group(), w = o.width, add = (b, x = 0, y = 0, z = 0) => { const m = b.mesh(toonMat(), ink); m.position.set(x, y, z); g.add(m); return m; }, out = { g, parts: [] };
  if (o.kind === 'crate') out.parts.push(add(new Builder().box(1.05, 1.0, 1.05, 0xb98452, 0, .5, 0).box(1.12, .14, 1.12, 0x8a5a34, 0, .08, 0).box(1.12, .14, 1.12, 0x8a5a34, 0, .93, 0).box(.14, .9, 1.1, 0x9a6a3f, 0, .5, 0).box(1.1, .9, .14, 0x9a6a3f, 0, .5, 0)));
  if (o.kind === 'drinks') {
    out.parts.push(add(new Builder().rb(1.15, 2.1, .85, .08, COL.red, 0, 1.05, 0).box(1.0, .1, .1, COL.dark, 0, .5, .42)));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(.92, 1.75), new THREE.MeshBasicMaterial({ map: canvasTex(128, 256, (c, W, H) => { c.fillStyle = '#fff8e0'; c.fillRect(0, 0, W, H); for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) { c.fillStyle = ['#e5323b', '#17bfae', '#ffc928', '#31448f', '#ff7f1f'][(r * 2 + k) % 5]; c.fillRect(8 + k * 23, 14 + r * 46, 16, 32); } c.fillStyle = '#3c4152'; c.fillRect(14, 196, 100, 40); c.fillStyle = '#e5323b'; c.fillRect(8, 160, 112, 22); }) })); f.position.set(0, 1.1, .44); g.add(f);
  }
  if (o.kind === 'wall') for (let i = -1; i < 2; i++) { const t = w / 3; out.parts.push(add(new Builder().box(t - .06, 2.3, .7, i ? 0xcfc3b8 : 0xd9cfc6, 0, 1.15, 0).box(t - .5, .12, .06, 0x5a4b5c, .1, 1.6, .36, 0, 0, .7 - i * .4).box(t - .7, .1, .06, 0x5a4b5c, -.1, 1.1, .36, 0, 0, -.6 + i * .5).box(.1, .8, .06, 0x5a4b5c, .2, .6, .36, 0, 0, .3).box(t - .06, .3, .74, GATE.wall, 0, 2.1, 0).box(.4, .3, .78, COL.black, i * .1, 2.1, 0, 0, 0, 0), i * t)); }
  if (o.kind === 'cables') {
    const b = new Builder().box(w, .16, .16, 0x8d97a3, 0, 2.1, 0).box(w, .16, .16, 0x8d97a3, 0, .35, 0); for (let i = 0; i < 9; i++) b.cyl(.07, .07, 2.2, 0x8d97a3, -w / 2 + .2 + i * (w - .4) / 8, 1.15, 0);
    for (let i = 0; i < 4; i++) b.tor(.46 + i * .07, .075, i % 2 ? COL.black : GATE.cables, (i - 1.5) * .16, 1.2 + (i % 2) * .16, .12, .2 * i, .3 - i * .2, 0); out.parts.push(add(b.rb(.7, .5, .2, .06, COL.cream, 0, 1.25, .28)));
  }
  if (o.kind === 'fuse') {
    for (const s of [-1, 1]) { const b = new Builder().rb(w / 2, 2.6, .3, .05, 0x5f6f86, 0, 1.35, 0); for (let i = 0; i < 4; i++) b.box(.3, .5, .34, i % 2 ? COL.black : GATE.fuse, (i - 1.5) * w / 9, .5, 0, 0, 0, .5); b.box(w / 2 - .3, .12, .36, 0x8d97a3, 0, 2.3, 0).box(w / 2 - .3, .12, .36, 0x8d97a3, 0, 1.4, 0); out.parts.push(add(b, s * w / 4)); }
    add(new Builder().cyl(.12, .12, 3.2, 0x6d7480, -w / 2 - .1, 1.6, 0).cyl(.12, .12, 3.2, 0x6d7480, w / 2 + .1, 1.6, 0).box(w + .5, .3, .4, 0x6d7480, 0, 3.1, 0).rb(.8, 1.1, .4, .06, GATE.fuse, o.side, 1.3, .55).box(.5, .6, .06, COL.black, o.side, 1.35, .78).cyl(.06, .06, 1.2, COL.black, o.side, .5, .5));
    out.lamp = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0x5a4b5c })); out.lamp.position.set(o.side, 2.0, .6); g.add(out.lamp);
  }
  if (o.kind === 'shutter') { // a roller shutter that came off its rails. The dent is where a head would fit
    const b = new Builder().box(w - .1, 2.1, .1, 0x8d97a3, 0, 1.1, 0, 0, 0, .03); for (let i = 0; i < 9; i++) b.box(w - .06, .05, .15, 0x6d7480, 0, .2 + i * .23, 0, 0, 0, .03); b.box(w - .1, .16, .2, GATE.shutter, 0, .1, 0, 0, 0, .03).rb(1.0, .84, .16, .05, GATE.shutter, 0, 1.25, .05).rb(.62, .5, .18, .05, COL.black, 0, 1.25, .06).cyl(.07, .07, .22, COL.yellow, .14, 1.27, .06, Math.PI / 2).cyl(.07, .07, .22, COL.yellow, -.14, 1.27, .06, Math.PI / 2); out.parts.push(add(b));
    add(new Builder().box(.24, 2.7, .4, 0x5f6f86, -w / 2 - .1, 1.35, 0).box(.24, 2.7, .4, 0x5f6f86, w / 2 + .1, 1.35, 0).cyl(.24, .24, w + .4, 0x5f6f86, 0, 2.7, 0, 0, 0, Math.PI / 2));
  }
  if (o.kind === 'buried') { // a hump of loose earth, and the hole that is left
    const b = new Builder(); for (let i = 0; i < 7; i++) b.sph(.2 + (i * 7 % 3) * .05, i % 2 ? 0xb98a62 : 0xa87850, Math.cos(i * 2.4) * .34 * (i ? 1 : 0), .02, Math.sin(i * 2.4) * .34, 0, i, 0, 1, .6, 1); out.parts.push(add(b));
    const h = new Builder().cyl(.5, .5, .02, 0x4a3530, 0, .01, 0); for (let i = 0; i < 9; i++) h.sph(.13 + (i * 5 % 3) * .03, i % 2 ? 0xb98a62 : 0xa87850, Math.cos(i * .7) * .56, .03, Math.sin(i * .7) * .56, 0, i, 0, 1, .6, 1); out.parts.push(add(h)); out.parts[1].visible = false;
  }
  if (o.kind === 'plate') { const b = new Builder().rb(1.25, 1.25, .12, .04, COL.white, 0, 0, 0).box(1.0, 1.0, .1, COL.red, 0, 0, .03); horseshoe(b, .22, 3.4); const m = add(b, 0, 1.75, .04); m.children[0].visible = true; out.parts.push(m); }
  return out;
}
function makeFind(kind, gives) {
  const g = new THREE.Group(), b = new Builder();
  if (kind === 'toy') b.rb(.3, .3, .24, .05, COL.red, 0, .3, 0).rb(.24, .2, .2, .04, COL.cream, 0, .56, 0).cyl(.03, .03, .14, COL.steel, 0, .72, 0).sph(.045, COL.yellow, 0, .8, 0).box(.05, .05, .03, COL.black, .06, .58, .1).box(.05, .05, .03, COL.black, -.06, .58, .1).cyl(.035, .035, .24, COL.steel, .19, .28, 0).cyl(.035, .035, .24, COL.steel, -.19, .28, 0).rb(.1, .16, .14, .03, COL.teal, .08, .08, 0).rb(.1, .16, .14, .03, COL.teal, -.08, .08, 0).cyl(.09, .09, .03, COL.yellow, 0, .3, -.15, Math.PI / 2);
  if (kind === 'battery') b.cyl(.2, .2, .55, COL.volt, 0, .35, 0).cyl(.21, .21, .1, COL.black, 0, .12, 0).cyl(.21, .21, .1, COL.black, 0, .58, 0).cyl(.08, .08, .1, COL.steel, 0, .68, 0).box(.09, .22, .05, COL.black, .03, .36, .19, 0, 0, -.4);
  if (kind === 'can') b.cyl(.1, .1, .3, COL.teal, 0, .2, 0).cyl(.08, .1, .04, COL.steel, 0, .37, 0).cyl(.102, .102, .1, COL.white, 0, .2, 0);
  let m; if (kind === 'part') { m = new THREE.Group(); const q = PARTS[gives].build(toonMat(), {}); q.position.set(0, -.1, -.25); m.add(q); m.scale.setScalar(2.2); } else { m = b.mesh(toonMat(), inkThin); m.scale.setScalar(kind === 'battery' ? 1.5 : 1.3); } g.add(m); const halo = new THREE.Mesh(new THREE.RingGeometry(.42, .52, 24), new THREE.MeshBasicMaterial({ color: kind === 'can' ? 0x8ffff0 : 0xffe14d, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = .03; g.add(halo); return { g, m, halo };
}
function makeLedge(o, face) { // a container to stand on, with the way out if there is one
  const g = new THREE.Group(), b = stamp(new Builder(), KIT.box(), 0, 0, 0, 0, o.color); for (const s of [-1, 1]) b.box(.1, .02, o.d, COL.yellow, s * (o.w / 2 - .06), o.h + .01, 0); b.box(o.w, .02, .1, COL.yellow, 0, o.h + .01, o.d / 2 - .06);
  if (o.exit) { // a bridge over the scrap to the next area
    b.box(2.2, .2, 15, 0x8d97a3, 0, o.h - .1, -8.7); for (const s of [-1, 1]) { b.box(.08, .08, 15, COL.yellow, s * 1.05, o.h + 1, -8.7); for (let i = 0; i < 7; i++) b.box(.07, 1, .07, COL.yellow, s * 1.05, o.h + .5, -2 - i * 2.2); } b.box(.4, 3.4, .4, COL.red, -1.7, o.h + 1.6, -5).box(.4, 3.4, .4, COL.red, 1.7, o.h + 1.6, -5).box(4.8, .4, .5, COL.red, 0, o.h + 3.3, -5).box(4.0, .28, .4, COL.red, 0, o.h + 2.7, -5); for (const s of [-1, 1]) b.box(.4, o.h, .4, 0x6d7480, s * .8, o.h / 2 - .1, -12);
    const m = sign('駅 →', 1.9, .7, '#1d7a4a', '#fff7e6', { border: true }); m.position.set(0, o.h + 3.0, -4.72); g.add(m);
  }
  g.add(b.mesh(toonMat(), ink)); g.position.set(o.at[0], 0, o.at[1]); g.rotation.y = face; return g;
}
