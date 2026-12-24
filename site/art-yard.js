// Everything you see in the scrapyard you explore. The yard itself is described in data/yard.js.
'use strict';
// ---------- the shape of the yard ----------
const segNear = (x, z, [x1, z1, x2, z2]) => { const dx = x2 - x1, dz = z2 - z1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz))); return [x1 + dx * t, z1 + dz * t]; };
const SHAPES = [...Object.values(YARD.places).map(p => ({ x: p.x, z: p.z, r: p.r })), ...Object.values(YARD.roads).map(q => ({ seg: q, r: q[4] }))];
const shapeGap = (s, x, z) => { const [cx, cz] = s.seg ? segNear(x, z, s.seg) : [s.x, s.z]; return Math.hypot(x - cx, z - cz) - s.r; };
const walkGap = (x, z, skip) => { let d = 99; for (const s of SHAPES) if (s !== skip) d = Math.min(d, shapeGap(s, x, z)); return d; }; // below 0: you can stand there
const acrossRoad = (road, t) => { const [x1, z1, x2, z2] = YARD.roads[road], l = Math.hypot(x2 - x1, z2 - z1); return { x: x1 + (x2 - x1) * t, z: z1 + (z2 - z1) * t, ry: Math.atan2(x1 - x2, z1 - z2), dx: (x2 - x1) / l, dz: (z2 - z1) / l }; };

function groundOf() { // the earth, and the concrete floors that lie on it. A place's floor in data/yard.js says which colour and how big
  const g = new THREE.Group(), P = [], C = []; g.add(floorMesh(...meadow((x, z) => walkGap(x, z), -72, 46, 6, 122), SOIL, groundMat(), -.03)); for (const p of Object.values(YARD.places)) if (p.floor?.tint) slabPad(P, C, p.x, p.z, p.r - (p.floor.less ?? 1.1), p.floor.tint); const m = floorMesh(P, C, SLAB, groundMat(true), .002); g.add(m); return g;
}

const POSTS = [[-2, -.9], [2, -.9], [2, 1.1], [-2, 1.1]], LID = { w: 4.8, h: .12, d: 3.2 };
KIT.tinRoof = () => { const b = iron(new Builder(), LID.w, LID.d, 13, .09, 0xf2f2f2, 0, .02, LID.d / 2, { rust: [.1, 2], steps: 2, rx: -Math.PI / 2 }); for (let i = 0, c = new THREE.Color(0x4f8f8b); i < b.c.length; i += 3) if (Math.abs(b.c[i] - b.c[i + 1]) < .004) { b.c[i] *= c.r; b.c[i + 1] *= c.g; b.c[i + 2] *= c.b; } return b.box(LID.w + .06, .16, .08, 0x2f6b68, 0, -.02, LID.d / 2).box(LID.w + .06, .16, .08, 0x2f6b68, 0, -.02, -LID.d / 2).box(1.1, .03, .8, 0xc9a08a, -1.2, .08, .5, 0, .1, 0); };
function makeShelter(x, z, ry) { // the tin roof over a workbench. Its parts can turn to glass, so it never hides him: fade[0] is the roof and its sign, fade[1] the posts and the board with his tools
  const c = Math.cos(ry), s = Math.sin(ry), g = new THREE.Group(), glass = () => { const m = toonMat(); m.transparent = true; return m; }, b = new Builder(), at = (a, e) => ({ x: x + a * c + e * s, z: z - a * s + e * c, r: .12 }); g.position.set(x, 0, z); g.rotation.y = ry;
  for (const [px, pz] of POSTS) { b.cyl(.08, .08, 3.2, COL.woodDark, px, 1.6, pz).box(.3, .14, .3, COL.concrete, px, .06, pz); beam(b, [px, 2.6, pz], [px * .72, 3.12, pz], .04, COL.woodDark); } place(b, 'toolBoard', 0, 0, -.88); beam(b, [.9, 3.1, .3], [.9, 2.5, .3], .015, INK, 3); b.add(new THREE.CylinderGeometry(.07, .24, .2, 8), COL.red, .9, 2.42, .3).add(new THREE.SphereGeometry(.1, 7, 5), 0xffeec2, .9, 2.31, .3);
  const legs = b.whole(glass()), lid = kit('tinRoof').whole(glass()), board = sign('修理', 1.5, .7, '#17bfae', '#fff', {}), edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(LID.w, LID.h, LID.d)), new THREE.LineBasicMaterial({ color: INK }));
  lid.position.set(0, 3.25, .1); lid.rotation.x = .12; edge.visible = false; lid.add(edge); board.position.set(.22, 2.75, 1.85); board.material.transparent = true; g.add(legs, lid, board);
  const look = (list, line) => k => { for (const m of list) { m.material.opacity = k; if (m.children[0]) m.children[0].visible = k > .97; } if (line) line.visible = k <= .97; };
  return { g, x, z, ry, c, s, w: 3.4, d: 1.3, lid, posts: POSTS.map(p => at(...p)), veil: [...POSTS, [-1.1, -.88], [-.4, -.88], [.4, -.88], [1.1, -.88]].map(p => at(...p)), fade: [{ k: 1, look: look([lid, board], edge) }, { k: 1, look: look([legs]) }] };
}

// How each kind of place is walled in, and what towers over its walls. The numbers say how often. Names are models in art-place.js and art-scrap.js
const PAINT = { tin: [0xc08f78, 0x8fb0aa, 0xe0cfa6, 0xa3acb5, 0xcf8660, 0x7f95b8], boxes: [0xb5532f, 0x4f8f8b, 0xd9a13b, 0x4a6391, 0xb63d3a, 0x7c8088], dark: [0x6a6a86, 0x5f6a7e, 0x776a80], wood: [0xb98d5f, 0xa87c55, 0x9a7a63], board: [0xfff3d6, 0xe6d3bb] };
const TIN = [['tin0', 5], ['tin1', 3], ['tin2', 3], ['tinTall', 2.4], ['planks', 1.8], ['blocks', 1.4], ['board', 1.1]];
const LOOKS = {
  tin: { walls: TIN, paint: 'tin', behind: [['heap', 6], ['carTower', 2.2], ['tree', 2.2], ['bush', 1], ['cedar', .8]] },
  boxes: { walls: [['tin0', 4], ['tin1', 2], ['tinTall', 4], ['blocks', 1.5]], paint: 'tin', behind: [['boxes', 9], ['tree', 1]] },
  fence: { walls: [['fence', 1]], behind: [['transformer', 6], ['heap', 2], ['tree', 1.4], ['spools', 1.4]] },
  dark: { walls: [['tin0', 4], ['tinTall', 2], ['blocks', 2]], paint: 'dark', hall: true, behind: [] },
  road: { walls: TIN, paint: 'tin', behind: [['heap', 5], ['tree', 2], ['bush', 1.5]] }
};
const STUCK = [['noodles', .95, 1], ['robotAd', .95, 1], ['film', .95, 1], ['noEntry', .9, .95], ['tag1', 1.7, .9], ['tag2', 1.7, .9], ['tag3', 1.2, .95], ['gear', 1.1, .95], ['safety', 2.1, 1.35], ['careful', 1.1, 1.35], ['rust', 1.2, 1.2], ['rust', 1.3, 1.2]]; // what ends up on a wall: how wide, and how high up
const oneIn = list => { let k = rnd() * list.reduce((n, q) => n + q[1], 0); return list.find(q => (k -= q[1]) < 0) || list[0]; };

function buildYard(scene) {
  seed = 11; const root = new THREE.Group(); scene.add(root); root.add(groundOf());
  const chunks = [], bumps = [], wires = [], parts = []; const chunk = (x, z, r, b, ...more) => { const g = new THREE.Group(); g.add(b.whole(), ...more); root.add(g); chunks.push({ g, x, z, r }); };
  const taken = YARD.scenery.map(([n, x, z, o = {}]) => [x, z, o.room ?? 4]), clear = (x, z, r) => walkGap(x, z) > r && Object.values(YARD.benches).every(([bx, bz]) => Math.hypot(x - bx - 3.1, z - bz + 2.8) > r + 2.4) && Math.hypot(x, z) > 25 + r && taken.every(q => Math.hypot(x - q[0], z - q[1]) > r + q[2]); // room for something big here?
  const wall = (b, L, x, z, ry) => { // one length of wall, facing in
    const [name] = oneIn(L.walls), fx = Math.sin(ry), fz = Math.cos(ry), paint = PAINT[name === 'planks' ? L.paint === 'dark' ? 'dark' : 'wood' : name === 'board' ? 'board' : L.paint] || PAINT.tin; place(b, name, x, 0, z, { ry: ry + rr(-.03, .03), rz: rr(-.018, .018), tint: anyOf(paint) });
    if (name === 'board') { const [n, w] = anyOf(STUCK.slice(0, 7)); b.stick(n, x + fx * .06, 1.2, z + fz * .06, { ry, w: Math.min(w, 1.7) }); } else if (name !== 'fence' && rnd() < .42) { const [n, w, y] = anyOf(STUCK), a = rr(-.4, .4); b.stick(n, x + fx * .12 + fz * a, y, z + fz * .12 - fx * a, { ry, rz: rr(-.06, .06), w }); }
    for (let i = 0; i < 2; i++) if (rnd() < .7) { const a = rr(-1.2, 1.2), d = rr(.16, .42); tuft(b, x + fx * d + fz * a, z + fz * d - fx * a, rr(.7, 1.2)); }
    if (rnd() < .3) { const a = rr(-.8, .8), [n, y, o] = anyOf([['tyre', .34, { rx: 1.25 }], ['pipe', .95, { rx: -.28 }], ['door', .42, { ry: 1.57, rz: .2 }], ['sheetIron', .5, { rx: -.24 }], ['wheel', .34, { rx: 1.3 }], ['gear', .4, { rx: -.2 }], ['crateBox', .3, { k: .6 }]]); place(b, n, x + fx * .3 + fz * a, y, z + fz * .3 - fx * a, { k: .85, ...o, ry: ry + (o.ry || 0), tint: anyOf(JUNK) }); } // something small leaning on it
  };
  const behind = (b, L, x, z, ry) => { // what towers over the wall
    if (!L.behind.length || !clear(x, z, 3)) return; const [n] = oneIn(L.behind), turn = ry + rr(-.14, .14);
    if (n === 'heap') heap(b, x, z, rr(2.6, 3.3), rr(3, 4.8), 15);
    else if (n === 'boxes') for (let i = 0, up = rnd() < .3 ? 3 : 2; i < up; i++) { const q = turn + rr(-.12, .12) * i, c = Math.cos(q), s = Math.sin(q); place(b, 'box', x, i * 2.52, z, { ry: q, tint: anyOf(PAINT.boxes) }); if (rnd() < .75) b.stick(anyOf(['ship1', 'ship2', 'ship3']), x + s * 1.2, i * 2.52 + 1.4, z + c * 1.2, { ry: q, w: 3.9 }); if (rnd() < .6) b.stick('rust', x + s * 1.2 + c * 2.1, i * 2.52 + 1.7, z + c * 1.2 - s * 2.1, { ry: q, w: 1.4 }); }
    else if (n === 'tree' || n === 'cedar' || n === 'bush') { for (let i = 0; i < 3; i++) place(b, n, x + rr(-2.2, 2.2), -.1, z + rr(-1.4, 1.4), { ry: rnd() * 6, k: rr(.8, 1.35) }); } else place(b, n, x, 0, z, { ry: turn });
  };
  const nearBench = (x, z) => Object.values(YARD.benches).some(([bx, bz]) => Math.hypot(x - bx - 3.1, z - bz + 2.8) < 3);
  for (const [id, p] of Object.entries(YARD.places)) {
    if (!p.look) continue; const b = new Builder(), L = LOOKS[p.look], own = SHAPES.find(s => s.x === p.x && s.z === p.z), n = Math.round(2 * Math.PI * (p.r + .6) / 2.4), round = (d, many, f) => { for (let i = 0; i < many; i++) { const a = i / many * 6.2832; f(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, Math.atan2(-Math.cos(a), -Math.sin(a)), a); } };
    round(p.r + .6, n, (x, z, ry) => { if (walkGap(x, z, own) > .5 && !nearBench(x, z)) wall(b, L, x, z, ry); }); round(p.r + 4.7, Math.round(2 * Math.PI * (p.r + 5) / 7.2), (x, z, ry) => behind(b, L, x, z, ry));
    if (L.hall) round(p.r + 3.4, Math.round(2 * Math.PI * (p.r + 3.4) / 2.44), (x, z, ry) => { if (walkGap(x, z) > 2.7) place(b, 'shedWall', x, 0, z, { ry, tint: 0x6f7690 }); });
    for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, d = p.r + rr(-.4, .3), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (walkGap(x, z, own) > 1) tuft(b, x, z, rr(.8, 1.3)); }
    const posts = []; for (const k of [.7, 3.6]) { const a = k + p.x * .1, x = p.x + Math.cos(a) * (p.r + 1.5), z = p.z + Math.sin(a) * (p.r + 1.5); if (walkGap(x, z) > 1) { place(b, 'pole', x, 0, z, { ry: -a }); posts.push([x, z]); } } if (posts.length > 1) sag(wires, posts[0], posts[1], 7.95, .9);
    b.lay('at-' + id, p.x, p.z, 4.6, 0, .03); for (const [n, dx, dz, w, turn = 0, h] of p.floor?.marks || []) b.lay(n, p.x + dx, p.z + dz, w, turn, .02, h); parts.push([p.x, p.z, p.r + 8, b]);
  }
  for (const s of SHAPES) if (s.seg) { // walls along the roads
    const b = new Builder(), [x1, z1, x2, z2] = s.seg, l = Math.hypot(x2 - x1, z2 - z1), dx = (x2 - x1) / l, dz = (z2 - z1) / l, n = Math.ceil((l + 4) / 2.4), turn = Math.atan2(-dx, -dz);
    for (const o of [-1, 1]) for (let i = 0; i <= n; i++) { const t = i / n * (l + 4) - 2, x = x1 + dx * t + dz * o * (s.r + .6), z = z1 + dz * t - dx * o * (s.r + .6); if (walkGap(x, z, s) > .4 && Math.hypot(x, z) > 13.5) wall(b, LOOKS.road, x, z, Math.atan2(-dz * o, dx * o)); if (i % 3 === 1) behind(b, LOOKS.road, x + dz * o * 4, z - dx * o * 4, 0); }
    for (let t = 1.6; t < l; t += 4.6) b.lay('tracks', x1 + dx * t, z1 + dz * t, 1.7, turn, .006); b.lay('gravel', x1 + dx * l * .3 + dz * 1.2, z1 + dz * l * .3 - dx * 1.2, 2, 1, .008); parts.push([(x1 + x2) / 2, (z1 + z2) / 2, l / 2 + 6, b]);
  }
  const nearest = (x, z) => parts.reduce((a, e) => Math.hypot(a[0] - x, a[1] - z) - a[2] <= Math.hypot(e[0] - x, e[1] - z) - e[2] ? a : e)[3]; for (const [name, x, z, o = {}] of YARD.scenery) place(nearest(x, z), name, x, o.y || 0, z, { ry: o.turn || 0, tint: o.tint, k: o.size || 1 }); for (const [name, x, z, r] of YARD.props) { place(nearest(x, z), name, x, 0, z, { ry: rnd() * 6, tint: anyOf(JUNK) }); bumps.push({ x, z, r }); }
  for (const [x, z, r, b] of parts) chunk(x, z, r, b); { const b = new Builder(); for (const [name, x, z, o = {}] of YARD.horizon) place(b, name, x, o.y || -.4, z, { ry: o.turn || 0, tint: o.tint, k: o.size || 1 }); const m = b.whole(); m.castShadow = false; root.add(m); } // the landmarks far away are always there
  for (const [a, c, y, drop] of YARD.wires) sag(wires, a, c, y, drop, [-2.4, 0, 2.4]); root.add(lineMesh(wires)); const lights = new Builder(); for (const [a, c, y, drop, y2] of YARD.lanterns) { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(l / 1.5); let was = null; for (let i = 0; i <= n; i++) { const t = i / n, q = [lerp1(a[0], c[0], t), lerp1(y, y2 ?? y, t) - Math.sin(t * Math.PI) * drop, lerp1(a[1], c[1], t)]; if (was) beam(lights, was, q, .014, INK, 3); if (i && i < n) lights.add(new THREE.SphereGeometry(.13, 7, 5), [0xffeec2, 0xffc46b, 0xff8f6b][i % 3], q[0], q[1] - .16, q[2]); was = q; } } chunk(-30, 92, 14, lights);
  const shelters = Object.entries(YARD.benches).filter(([id]) => id !== 'quay').map(([, [x, z]]) => { const s = makeShelter(x + 3.1, z - 2.8, -.75); chunk(x, z, 5, place(new Builder(), 'workbench', s.x, 0, s.z, { ry: s.ry }), s.g); bumps.push(...s.posts); return s; });
  const life = new Life(root, YARD.life); return { root, chunks, shelters, bumps, life };
}

// ---------- things that move or change ----------
const GATE = { shutter: 0xff7f1f, wall: 0xff7f1f, cables: 0x17bfae, fuse: 0xffdf3d, plate: 0xe5323b }; // painted in the colour of the arm that opens them
function drinksFront() { return new THREE.Mesh(new THREE.PlaneGeometry(.94, 1.5), new THREE.MeshBasicMaterial({ map: canvasTex(256, 408, (c, W, H) => { // the lit window with the cans
  c.fillStyle = '#fff8e0'; c.fillRect(0, 0, W, H); for (let r = 0; r < 3; r++) { c.fillStyle = '#e8d9b8'; c.fillRect(8, 84 + r * 92, W - 16, 10); for (let k = 0; k < 5; k++) { const x = 16 + k * 47; c.fillStyle = ['#e5323b', '#17bfae', '#ffc928', '#31448f', '#ff7f1f', '#7f9a3f'][(r * 2 + k) % 6]; c.beginPath(); c.roundRect(x, 20 + r * 92, 34, 62, 7); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(x, 42 + r * 92, 34, 14); c.fillStyle = '#c9ced6'; c.fillRect(x + 4, 16 + r * 92, 26, 6); c.fillStyle = (r + k) % 4 ? '#17bfae' : '#e5323b'; c.beginPath(); c.roundRect(x + 6, 98 + r * 92, 22, 9, 4); c.fill(); } }
  c.fillStyle = '#e5323b'; c.fillRect(0, 298, W, 62); c.fillStyle = '#fff8e0'; c.font = '44px ' + JP; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('つめた~い', W / 2, 330); c.fillStyle = '#3c4152'; c.fillRect(0, 360, W, 48); c.fillStyle = '#8fa0ab'; c.fillRect(186, 370, 44, 28); c.fillStyle = '#1c1a2b'; c.fillRect(204, 374, 6, 20); }) })); }
function makeThing(o) { // built round its own middle, facing +z
  const g = new THREE.Group(), w = o.width, add = (b, x = 0, y = 0, z = 0) => { const m = b.whole(toonMat(), ink); m.position.set(x, y, z); g.add(m); return m; }, out = { g, parts: [] }, both = (b, name, x, y, z, q) => b.stick(name, x, y, z, { w: q }).stick(name, x, y, -z, { w: q, ry: Math.PI });
  if (o.kind === 'crate') out.parts.push(add(place(new Builder(), 'crateBox', 0, .5, 0)));
  if (o.kind === 'drinks') { out.parts.push(add(place(new Builder(), 'drinks', 0, 0, 0).stick('gear', .583, 1.2, 0, { ry: Math.PI / 2, w: .6 }).stick('gear', -.583, 1.2, 0, { ry: -Math.PI / 2, w: .6 }))); const f = drinksFront(); f.position.set(0, 1.14, .435); g.add(f); }
  if (o.kind === 'wall') for (let i = -1; i < 2; i++) { // three slabs of cracked concrete with bare steel sticking out
    const t = w / 3, b = new Builder().pl(t - .05, 2.24, .66, .07, i ? 0xd2c7bc : 0xddd3c9, 0, 1.12, 0).pl(t + .02, .3, .8, .05, 0xb9aca2, 0, .15, 0); for (const x of [-.5, -.1, .42]) beam(b, [x * t * .8, 2.1, x * .3], [x * t * .8 + .06, 2.48 + noise2(x, i) * .22, x * .3 - .05], .022, COL.rust, 4);
    for (const s of [0, Math.PI]) b.paint(sheet([[[-t / 2 + .1, -.17], [t / 2 - .1, -.17], [t / 2 - .1, .17], [-t / 2 + .1, .17]]]), GATE.wall, 0, 1.9, s ? -.336 : .336, s).paint(stripes(t - .24, .32, 5), COL.black, 0, 1.9, s ? -.341 : .341, s); both(b, 'crack', i * .1, 1.08, .338, 1.5); if (!i) both(b, 'fist', 0, 1.08, .345, .8); else both(b, 'moss', 0, .42, .41, t * .9); out.parts.push(add(b, i * t)); }
  if (o.kind === 'cables') { // a barred gate, tied shut
    const b = new Builder(), n = Math.round(w / .5); for (const y of [.3, 1.2, 2.1]) b.box(w, .13, .13, 0x8d97a3, 0, y, 0); for (let i = 0; i <= n; i++) b.add(new THREE.CylinderGeometry(.045, .045, 2.25, 6), 0xaab4be, -w / 2 + i * w / n, 1.15, 0).add(new THREE.ConeGeometry(.075, .2, 6), 0xaab4be, -w / 2 + i * w / n, 2.36, 0); for (const s of [-1, 1]) { b.box(.2, 2.6, .24, 0x5f6f86, s * w / 2, 1.3, 0).box(.28, .1, .32, GATE.cables, s * w / 2, 2.62, 0); beam(b, [s * .3, .34, 0], [s * (w / 2 - .1), 2.06, 0], .05, 0x8d97a3); }
    for (let i = 0; i < 5; i++) { const k = i * 1.3, R = .42 + (i % 3) * .1; b.add(new THREE.TorusGeometry(R, .062, 6, 16), [GATE.cables, COL.black, 0x0d8f88][i % 3], (i - 2) * .16, 1.2 + (i % 2) * .14, 0, .5 + Math.sin(k) * .3, .5 * Math.cos(k), k); } for (const s of [-1, 1]) b.add(hose([[s * .4, 1.5, .1], [s * .9, 1.7, .16], [s * 1.3, 1.2, -.14], [s * 1.8, 1.3, .14], [s * 2.0, .7, .1]], .055, 10), s > 0 ? COL.black : GATE.cables);
    out.parts.push(add(b.pl(.62, .5, .2, .05, COL.yellow, 0, 1.2, .36).add(ringed(.2, .05, 8, 5), COL.steel, 0, 1.52, .36).stick('blade', 0, 1.2, .47, { w: .44 }))); }
  if (o.kind === 'fuse') { // an electric sliding gate
    for (const s of [-1, 1]) { const q = w / 2, b = new Builder().add(corrugated(q - .1, 2.4, Math.round(q * 3), .07, 1, .06), 0x7286a0, 0, .12, .05).box(q, .2, .28, 0x5f6f86, 0, 2.5, 0).box(q, .2, .28, 0x5f6f86, 0, .14, 0).box(q, .14, .26, 0x5f6f86, 0, 1.6, 0); for (const x of [-1, 1]) b.box(.16, 2.5, .28, 0x5f6f86, x * (q / 2 - .08), 1.3, 0); for (const a of [0, Math.PI]) { const z = a ? -.146 : .15; b.paint(sheet([[[-q / 2 + .16, -.24], [q / 2 - .16, -.24], [q / 2 - .16, .24], [-q / 2 + .16, .24]]]), GATE.fuse, 0, .62, z, a).paint(stripes(q - .36, .46, 6), COL.black, 0, .62, a ? z - .005 : z + .005, a); } both(b, s < 0 ? 'bolt' : 'volts', 0, 2.02 - .02, .16, .62); out.parts.push(add(b, s * w / 4)); }
    const b = new Builder(); for (const s of [-1, 1]) b.pl(.32, 3.2, .42, .05, 0x6d7480, s * (w / 2 + .14), 1.6, 0).box(.44, .16, .54, GATE.fuse, s * (w / 2 + .14), 3.24, 0); b.pl(w + .6, .34, .5, .05, 0x6d7480, 0, 3.02, 0).pl(.86, 1.14, .4, .05, GATE.fuse, o.side, 1.3, .5).pl(.66, .8, .06, .02, COL.dark, o.side, 1.34, .71).add(hose([[o.side, .75, .5], [o.side, .3, .56], [o.side - Math.sign(o.side) * .5, .12, .5], [Math.sign(o.side) * (w / 2 + .1), .5, .26]], .06, 9), COL.black).box(.2, .7, .16, COL.dark, o.side, .4, .5); add(b.stick('bolt', o.side, 1.36, .745, { w: .6 }).stick('panel', o.side, .9, .705, { w: .3, h: .2 }));
    out.lamp = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0x5a4b5c })); out.lamp.position.set(o.side, 2.0, .55); g.add(out.lamp);
  }
  if (o.kind === 'shutter') { // a roller shutter that came off its rails. The dent is where a head would fit
    const b = new Builder().add(corrugated(2.1, w - .1, 9, .1, 1, .05), 0x9aa5b1, (w - .1) / 2, 1.1, 0, 0, 0, Math.PI / 2 + .03).box(w - .1, .18, .2, GATE.shutter, 0, .1, 0, 0, 0, .03); for (const a of [0, Math.PI]) b.paint(stripes(w - .3, .15, 12), COL.black, 0, .1, a ? -.103 : .103, a); both(b, 'rust', -w * .32, 1.5, .07, 1.1); out.parts.push(add(b.pl(1.06, .9, .16, .06, GATE.shutter, 0, 1.25, .04).pl(.78, .64, .18, .06, COL.dark, 0, 1.25, .05).stick('headbutt', 0, 1.25, .147, { w: .64 })));
    const f = new Builder(); for (const s of [-1, 1]) f.pl(.28, 2.7, .44, .04, 0x5f6f86, s * (w / 2 + .1), 1.35, 0).box(.3, .4, .46, GATE.shutter, s * (w / 2 + .1), .2, 0); add(f.cyl(.26, .26, w + .3, 0x7286a0, 0, 2.72, 0, 0, 0, Math.PI / 2).cyl(.31, .31, .12, 0x5f6f86, w / 2 + .1, 2.72, 0, 0, 0, Math.PI / 2).cyl(.31, .31, .12, 0x5f6f86, -w / 2 - .1, 2.72, 0, 0, 0, Math.PI / 2));
  }
  if (o.kind === 'buried') { // a hump of loose earth, and the hole that is left
    const clod = (b, r, i, x, z) => b.add(new THREE.IcosahedronGeometry(r, 1), i % 2 ? 0xb98a62 : 0xa87850, x, .02, z, 0, i, 0, 1, .6, 1), b = new Builder(); for (let i = 0; i < 7; i++) clod(b, .2 + (i * 7 % 3) * .05, i, Math.cos(i * 2.4) * .34 * (i ? 1 : 0), Math.sin(i * 2.4) * .34); out.parts.push(add(b));
    const h = new Builder().cyl(.5, .5, .02, 0x4a3530, 0, .01, 0); for (let i = 0; i < 9; i++) clod(h, .13 + (i * 5 % 3) * .03, i, Math.cos(i * .7) * .56, Math.sin(i * .7) * .56); out.parts.push(add(h)); out.parts[1].visible = false;
  }
  if (o.kind === 'plate') { const b = new Builder().rb(1.25, 1.25, .12, .04, COL.white, 0, 0, 0).box(1.0, 1.0, .1, COL.red, 0, 0, .03); horseshoe(b, .22, 3.4); for (const x of [-.52, .52]) for (const y of [-.52, .52]) b.bolt(x, y, .07, .05); const m = add(b, 0, 1.75, .04); m.children[0].visible = true; out.parts.push(m); }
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
  const g = new THREE.Group(), b = place(new Builder(), 'box', 0, 0, 0, { tint: o.color }).stick('rust', -2.2, 1.7, 1.2, { w: 1.3 }).stick('ship3', -.2 - 1.6, 1.4, 1.2, { w: 2.4 }); for (const s of [-1, 1]) b.box(.1, .02, o.d, COL.yellow, s * (o.w / 2 - .06), o.h + .01, 0); b.box(o.w, .02, .1, COL.yellow, 0, o.h + .01, o.d / 2 - .06);
  if (o.exit) { // a bridge over the scrap to the next area
    b.box(2.2, .2, 15, 0x8d97a3, 0, o.h - .1, -8.7); for (const s of [-1, 1]) { b.box(.08, .08, 15, COL.yellow, s * 1.05, o.h + 1, -8.7); for (let i = 0; i < 7; i++) b.box(.07, 1, .07, COL.yellow, s * 1.05, o.h + .5, -2 - i * 2.2); } b.box(.4, 3.4, .4, COL.red, -1.7, o.h + 1.6, -5).box(.4, 3.4, .4, COL.red, 1.7, o.h + 1.6, -5).box(4.8, .4, .5, COL.red, 0, o.h + 3.3, -5).box(4.0, .28, .4, COL.red, 0, o.h + 2.7, -5); for (const s of [-1, 1]) b.box(.4, o.h, .4, 0x6d7480, s * .8, o.h / 2 - .1, -12);
    const m = sign('駅 →', 1.9, .7, '#1d7a4a', '#fff7e6', { border: true }); m.position.set(0, o.h + 3.0, -4.72); g.add(m);
  }
  g.add(b.whole(toonMat(), ink)); g.position.set(o.at[0], 0, o.at[1]); g.rotation.y = face; return g;
}
