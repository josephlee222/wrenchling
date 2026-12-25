// Carries the browser game over to Godot: node godot/tools/export.js (needs test/node_modules)
// It opens the browser game, and writes what it finds there:
//   models/*.glb     the boy with every part he can wear, the robots, what a robot throws, and the quay. Joints keep their names and places
//   textures/*.png   everything painted: signs, faces, the ground, the sky
//   models/scrapyard.glb, models/things.glb   the scrapyard to explore, and everything in it that opens, breaks or can be picked up
//   data/yard.json   where everything in the scrapyard is: site/data/yard.js, and what the browser game worked out from it
//   data/quay.json   the wires round the quay, and the small things that move there
//   data/game.json   robots, arms, legs, heads, moves and poses, straight from site/data. Both versions share these numbers
//   sounds/*.wav     every sound and both pieces of music
//   icons/*.svg      the icons on the buttons
//   models/suzu.glb, nine.glb, story.glb   who and what only the story in the Godot version has. They are built in tools/cast.js
//   data/check/*.json what the browser game does in a set of scripted fights, for test/parity.gd to compare with
//   data/walks/*.json the same for scripted walks through the scrapyard, for test/yard.gd
'use strict';
const fs = require('fs'), path = require('path'), run = require('../../test/run.js');
const OUT = path.join(__dirname, '..'), put = (f, d) => { const p = path.join(OUT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, d); };

// ---------- in the page: one model as plain lists ----------
function collect() {
  const textures = {}, srgb = v => Math.round((v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055) * 255), seen = new Map();
  const texture = (map, name) => { if (!seen.has(map)) { let n = name; for (let i = 2; textures[n]; i++) n = name + '_' + i; seen.set(map, n); textures[n] = map.image.toDataURL('image/png'); } return seen.get(map); };
  const look = (m, name) => { // a name that tells look.gd in Godot which material to use
    if (m.uniforms?.th) return 'ink ' + m.uniforms.th.value;
    const kind = m.isMeshToonMaterial ? 'toon' : 'flat', o = [kind]; if (m.customProgramCacheKey?.() === 'warm') o.push('warm'); if (m.vertexColors) o.push('painted'); if (m.map) o.push('map=' + texture(m.map, name)); if (m.transparent) o.push('clear'); if (m.polygonOffset) o.push('sticker'); if (m.side === THREE.DoubleSide) o.push('both'); if (!m.vertexColors && m.color.getHex() !== 0xffffff) o.push('color=' + m.color.getHexString()); return o.join(' ');
  };
  const mesh = (o, name) => { // welds equal corners together, and leaves out what is drawn nowhere
    const g = o.geometry, A = g.attributes, ink = !!o.material.uniforms?.th, P = A.position.array, N = (ink ? A.smoothN : A.normal).array, C = !ink && o.material.vertexColors && A.color?.array, U = !ink && o.material.map && A.uv?.array, n = g.index ? g.index.count : A.position.count, at = i => g.index ? g.index.array[i] : i, flip = o.material.side === THREE.BackSide && !ink;
    const p = [], q = [], c = [], u = [], ix = [], memo = new Map();
    for (let t = 0; t < n; t += 3) {
      const tri = [at(t), at(t + 1), at(t + 2)]; if (flip) tri.reverse(); if (ink && tri.some(i => Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) < .1)) continue;
      const w = tri.map(i => { const v = [...P.slice(i * 3, i * 3 + 3)].map(x => +x.toFixed(5)), l = Math.hypot(...N.slice(i * 3, i * 3 + 3)) || 1, m = [...N.slice(i * 3, i * 3 + 3)].map(x => +(x / l).toFixed(3)), k = C ? [...C.slice(i * 3, i * 3 + 3)].map(srgb) : [], e = U ? [+U[i * 2].toFixed(5), +(1 - U[i * 2 + 1]).toFixed(5)] : [], key = [v, m, k, e].join(); let id = memo.get(key); if (id === undefined) { memo.set(key, id = p.length / 3); p.push(...v); q.push(...m); if (C) c.push(...k, 255); if (U) u.push(...e); } return id; });
      if (w[0] !== w[1] && w[1] !== w[2] && w[0] !== w[2]) ix.push(...w);
    }
    return ix.length ? { p, n: q, c: C ? c : null, u: U ? u : null, ix, look: look(o.material, name) } : null;
  };
  const tree = (root, names, skip = () => false, only = null) => { // names: a Map from an object to its name
    let count = 0; const used = new Set(); const walk = (o, up) => {
      if (skip(o)) return null; let name = names.get(o) || `${up}_${o.isMesh ? o.material.uniforms?.th ? 'ink' : 'mesh' : 'node'}`; if (used.has(name)) name += '_' + ++count; used.add(name);
      const node = { name, t: o.position.toArray(), r: o.quaternion.toArray(), s: o.scale.toArray(), kids: [] }; if (o.isMesh) node.mesh = mesh(o, name); for (const k of o.children) { const w = walk(k, name); if (w) node.kids.push(w); } return node;
    }; return walk(root, only || 'root');
  };
  self.EXPORT = { tree, textures, texture, mesh };
}
function models() {
  const { tree, textures, texture } = EXPORT, out = {}, joints = J => Object.entries(J).map(([k, o]) => [o, k]);
  for (const type in ROBOTS) { // every robot, straight from its builder
    const m = ROBOTS[type].build(0), names = new Map([[m.root, type], ...joints(m.J), [m.eye, 'eye']]), keys = new Map(Object.entries(m.mats).map(([k, v]) => [v, k])), n = {};
    m.root.traverse(o => { if (o.isMesh && keys.has(o.material)) { const k = keys.get(o.material); names.set(o, `paint_${k}_${n[k] = (n[k] || 0) + 1}`); } }); out[type] = tree(m.root, names); if (m.wreck) out[type + '_wreck'] = tree(m.wreck, new Map([[m.wreck, 'wreck']]));
  }
  { // the boy, with every part he can wear
    const b = makeBoy(), names = new Map([[b.root, 'boy']]); for (const n of ['hips', 'torso', 'head', 'legL', 'shinL', 'legR', 'shinR']) names.set(b.J[n], n);
    for (const s of ['L', 'R']) { names.set(b.parts[s].socket, 'socket' + s); names.set(b.parts[s].mount, 'mount' + s); for (const k in ARMS) { const a = b.parts[s][k]; names.set(a.arm, `${k}_arm${s}`); names.set(a.fore, `${k}_fore${s}`); names.set(a.tip, `${k}_tip${s}`); }
      const kids = Object.keys(LEGS); for (const [j, part] of [['leg' + s, 'leg'], ['shin' + s, 'shin']]) { const own = b.J[j].children.filter(o => ![...names.keys()].includes(o)); kids.forEach((k, i) => names.set(own[i], `${k}_${part}${s}`)); } }
    for (const s in b.bits) { names.set(b.bits[s], 'bits_' + s); for (const k in b.bits[s].list) names.set(b.bits[s].list[k], k); }
    const hand = b.parts.R.human.tip.children.at(-1), back = b.J.torso.children.at(-1); names.set(hand, 'wrench_hand'); names.set(back, 'wrench_back'); names.set(b.face, 'face'); names.set(b.lamps, 'lamps'); names.set(b.J.torso.children.find(o => o.isMesh && o.material.map), 'badge');
    for (const k in FACES) { b.mood = null; b.look(k); texture(b.face.material.map, 'face_' + k); } b.look('calm'); out.boy = tree(b.root, names);
  }
  { // the quay and everything you can see from it
    const root = new THREE.Group(), names = new Map([[root, 'quay'], [world.crane, 'crane']]); const life = new Set([world.life.g]);
    const far = scene.children.filter(o => o.isMesh && o.castShadow === false && o.geometry.attributes.smoothN && o !== world.town || o.isMesh && o.material.color?.getHex() === 0xa7a86a);
    const list = [world.sky, scene.children.find(o => o.isMesh && o.material.map === world.sea), ...far, world.quay, world.plug, world.town]; ['sky', 'sea', ...far.map((_, i) => 'far' + (i || '')), 'yard', 'plug', 'town'].forEach((n, i) => names.set(list[i], n));
    out.quay = { name: 'quay', t: [0, 0, 0], r: [0, 0, 0, 1], s: [1, 1, 1], kids: list.map((o, i) => tree(o, names, x => life.has(x), names.get(o))) };
    out.quayMore = { wires: [...scene.children.find(o => o.isLineSegments).geometry.attributes.position.array].map(v => +v.toFixed(3)), life: world.life.o };
  }
  { const b = new Builder(), g = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 1), new THREE.MeshBasicMaterial()); out.puff = { name: 'puff', t: [0, 0, 0], r: [0, 0, 0, 1], s: [1, 1, 1], kids: [tree(g, new Map([[g, 'ball']]))] }; }
  { const h = new THREE.Mesh(horseshoe(new Builder(), .1, 1.7).geo(), new THREE.MeshBasicMaterial({ vertexColors: true })); out.horseshoe = { name: 'horseshoe', t: [0, 0, 0], r: [0, 0, 0, 1], s: [1, 1, 1], kids: [tree(h, new Map([[h, 'hook']]))] }; } // the hand of the Magnet arm in flight
  for (const k in fx.tex) texture(fx.tex[k], 'star_' + k);
  return { out, textures };
}

function scrapyard() { // runs after models(), so that a picture both use keeps its name
  const { tree, textures } = EXPORT, id = { name: '', t: [0, 0, 0], r: [0, 0, 0, 1], s: [1, 1, 1] }, line = o => o.isLineSegments; buildOnce(); const B = Y.built, names = new Map(), kids = [], n = B.chunks.length - Y.things.length - Object.keys(Y.ledges).length;
  const add = (o, name, to = kids, m = names) => { m.set(o, name); to.push(tree(o, m, line, name)); };
  B.root.children[0].children.forEach((o, i) => add(o, i ? 'slabs' : 'soil')); add(B.root.children.find(o => o.isMesh), 'far_yard');
  const benches = Object.keys(YARD.benches).filter(k => k !== 'quay'); B.shelters.forEach((s, i) => { const k = 'shelter_' + benches[i]; names.set(s.g, k); const [legs, lid, board] = s.g.children; names.set(legs, k + '_legs').set(lid, k + '_lid').set(board, k + '_board'); board.material.map = B.shelters[0].g.children[2].material.map; });
  B.chunks.slice(0, n).forEach((c, i) => add(c.g, 'chunk_' + i)); const ledges = Object.keys(Y.ledges); ledges.forEach((k, i) => add(B.chunks[n + i].g, 'ledge_' + k));
  B.life.cloth.forEach((o, i) => add(o, 'cloth_' + i)); B.life.blades.forEach((o, i) => { names.set(o, 'blades_' + i); add(o.parent, 'turbine_' + i); });
  const things = [], put = (name, o, more = []) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); add(o, name, things, new Map(more)); };
  for (const q of Y.things) { const name = q.id && q.width ? q.id : q.kind; if (things.some(o => o.name === name)) continue; q.reset(); q.g.visible = true; put(name, q.g, [...q.parts.map((o, i) => [o, `${name}_part${i}`]), ...(q.lamp ? [[q.lamp, name + '_lamp']] : [])]); }
  for (const [kind, gives] of [['toy'], ['battery'], ['can'], ...YARD.finds.filter(f => f.gives).map(f => [f.kind, f.gives])]) { const f = makeFind(kind, gives); f.g.remove(f.halo); put('find_' + (gives || kind), f.g, [[f.m, `find_${gives || kind}_model`]]); }
  const plain = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'number' ? isFinite(v) ? +v.toFixed(6) : 1e9 : v)), wires = B.root.children.find(line).geometry.attributes.position.array;
  return { out: { scrapyard: { ...id, name: 'scrapyard', kids }, things: { ...id, name: 'things', kids: things } }, textures, data: plain({ kinds: KINDS, ...YARD, chunks: B.chunks.slice(0, n).map(c => [c.x, c.z, c.r]), solid: B.bumps.map(q => [q.x, q.z, q.r]), shelters: B.shelters.map((s, i) => ({ at: benches[i], x: s.x, z: s.z, turn: s.ry, w: s.w, d: s.d, veil: s.veil.map(q => [q.x, q.z]) })), lid: LID, wires: [...wires], gateColours: GATE }) };
}

// ---------- one model as a .glb file ----------
function glb(root) {
  const bin = [], views = [], acc = [], meshes = [], mats = [], nodes = []; let size = 0;
  const add = (arr, type, comp, target, minmax, norm) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - b.length % 4) % 4; views.push({ buffer: 0, byteOffset: size, byteLength: b.length, target }); bin.push(b, Buffer.alloc(pad)); size += b.length + pad; const w = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type], a = { bufferView: views.length - 1, componentType: comp, count: arr.length / w, type }; if (norm) a.normalized = true; if (minmax) { a.min = [0, 1, 2].map(i => { let v = Infinity; for (let k = i; k < arr.length; k += 3) v = Math.min(v, arr[k]); return v; }); a.max = [0, 1, 2].map(i => { let v = -Infinity; for (let k = i; k < arr.length; k += 3) v = Math.max(v, arr[k]); return v; }); } return acc.push(a) - 1; };
  const node = o => {
    const n = { name: o.name, translation: o.t, rotation: o.r, scale: o.s }, id = nodes.push(n) - 1;
    if (o.mesh) { const m = o.mesh, at = { POSITION: add(new Float32Array(m.p), 'VEC3', 5126, 34962, true), NORMAL: add(new Float32Array(m.n), 'VEC3', 5126, 34962) }; if (m.c) at.COLOR_0 = add(new Uint8Array(m.c), 'VEC4', 5121, 34962, false, true); if (m.u) at.TEXCOORD_0 = add(new Float32Array(m.u), 'VEC2', 5126, 34962); let k = mats.findIndex(x => x.name === m.look); if (k < 0) k = mats.push({ name: m.look }) - 1; n.mesh = meshes.push({ name: o.name, primitives: [{ attributes: at, indices: add(new Uint32Array(m.ix), 'SCALAR', 5125, 34963), material: k }] }) - 1; }
    const kids = o.kids.map(node); if (kids.length) n.children = kids; return id;
  };
  node(root); const json = Buffer.from(JSON.stringify({ asset: { version: '2.0', generator: 'wrenchling' }, scene: 0, scenes: [{ nodes: [0] }], nodes, meshes, materials: mats, accessors: acc, bufferViews: views, buffers: [{ byteLength: size }] })), jp = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]), body = Buffer.concat(bin), head = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.write(type, 4, 'latin1'); return b; };
  const top = Buffer.alloc(12); top.write('glTF', 0, 'latin1'); top.writeUInt32LE(2, 4); top.writeUInt32LE(12 + 8 + jp.length + 8 + body.length, 8); return Buffer.concat([top, head(jp.length, 'JSON'), jp, head(body.length, 'BIN\0'), body]);
}

// ---------- numbers ----------
function numbers() {
  const plain = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'function' ? undefined : typeof v === 'number' ? isFinite(v) ? +v.toFixed(9) : 1e9 : v)); // a file can't hold Infinity
  const moves = plain(MOVES); for (const k in moves) for (const m of moves[k]) delete m.keys;
  return { robots: plain(ROBOTS), arms: plain(ARMS), legs: plain(LEGS), brokenLegs: plain(BROKEN_LEGS), heads: plain(HEADS), eyes: plain(EYES), ears: plain(EARS), slots: Object.fromEntries(Object.entries(SLOTS).map(([s, { list, ...o }]) => [s, plain(o)])), power: POWER, repair: REPAIR, finishers: plain(FINISHERS), moves, charge: plain(CHARGE), style: plain(STYLE), poses: plain(POSE), fights: plain(FIGHTS), repeatFrom: REPEAT_FROM, tips: TIPS, setups: plain(SETUPS), cut: plain(CUT), pulled: PULLED, tuning: plain(TUNING), tuneCost: TUNE_COST, traits: plain(TRAITS), clean: plain(CLEAN) };
}

// ---------- sound ----------
async function sounds() {
  const wav = (d, rate) => { const b = new DataView(new ArrayBuffer(44 + d.length * 2)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); b.setUint32(4, 36 + d.length * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, d.length * 2, true); d.forEach((v, i) => b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true)); let t = ''; const u = new Uint8Array(b.buffer); for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t); };
  const RATE = 44100, on = (len, rate = RATE) => { const o = new OfflineAudioContext(1, Math.ceil(len * rate), rate), b = o.createBuffer(1, rate, rate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const fake = { currentTime: 0, state: 'running' }; for (const f of ['createBufferSource', 'createBiquadFilter', 'createGain', 'createOscillator']) fake[f] = () => o[f](); const g = o.createGain(); g.gain.value = .55; g.connect(o.destination); Object.assign(Snd, { ctx: fake, out: g, noiseBuf: b, on: true }); return [o, fake]; };
  const out = {}; for (const [n, len] of Object.entries({ swing: .2, punch: .15, clang: .3, boom: .55, charge: .85, full: .3, warn: .35, dodge: .25, hurt: .28, loose: .4, creak: .55, snap: .8, fit: .25, pick: .1, win: .8, lose: .95, tap: .08, cutair: .13, cut: .12, buzz: .1, zap: .13, shock: .45, hum: .33, ping: .4, horn: 1.35, step: .24 })) { const [o] = on(len); Snd.play(n); out[n] = wav((await o.startRendering()).getChannelData(0), RATE); }
  for (const [n, live, boss] of [['music_fight', true, false], ['music_calm', false, false], ['music_boss', true, true]]) { const beat = boss ? .132 : .148, bar = 64 * beat, rate = 32000, [o, fake] = on(bar * 2, rate); Snd.step = 0; Snd.next = 0; for (let t = 0; t < bar * 2 - .2; t += .1) { fake.currentTime = t; Snd.music(live, boss); } const d = (await o.startRendering()).getChannelData(0), k = Math.round(bar * rate); out[n] = wav(d.slice(k, k * 2), rate); } // the second time round, so that the end of one loop rings into the next
  Snd.ctx = null; return out;
}

// ---------- scripted fights ----------
// Both versions get the same list of buttons at the same moments, and every random number is the same constant, so they have to agree.
// plan: the parts he goes for, one after another. stand: he never attacks. far: he keeps this far away, once everything in the plan is gone
// time: how many seconds it lasts at most, if not 40. hints: what he has already been told
const PLAIN = { L: 'human', R: 'human', legs: 'humanLegs', head: 'humanHead', eyes: 'humanEyes', ears: 'humanEars' };
const CASES = [
  { name: 'arms', dice: .5, round: 1, robots: ['loader'], plan: ['armR'] }, { name: 'sweeps', dice: .2, round: 1, robots: ['loader'], plan: ['body'] },
  { name: 'leg', dice: .35, round: 2, robots: ['loader'], plan: ['leg'] }, { name: 'breaker', dice: .7, round: 2, robots: ['loader'], plan: ['armR'], worn: { R: 'breaker', legs: 'breakerLegs' } },
  { name: 'head', dice: .5, round: 3, robots: ['loader'], plan: ['head'], worn: { L: 'breaker', head: 'breakerHead' } }, { name: 'hurt', dice: .6, round: 4, robots: ['loader'], stand: true },
  { name: 'courier', dice: .3, round: 2, robots: ['courier'], plan: ['armR', 'armL', 'body'] }, { name: 'courier-leg', dice: .6, round: 2, robots: ['courier'], plan: ['leg', 'head'] }, { name: 'courier-hurt', dice: .45, round: 3, robots: ['courier'], stand: true },
  { name: 'welder', dice: .4, round: 3, robots: ['welder'], plan: ['armR', 'armL', 'body'] }, { name: 'welder-ram', dice: .4, round: 2, robots: ['welder'], plan: ['armR', 'armL'], far: 6 }, { name: 'courier-dash', dice: .7, round: 3, robots: ['courier'], plan: ['armL'], far: 7, worn: { R: 'swift' } }, { name: 'welder-head', dice: .8, round: 3, robots: ['welder'], plan: ['head'] }, { name: 'welder-far', dice: .3, round: 3, robots: ['welder'], stand: true, far: 6 }, { name: 'welder-near', dice: .65, round: 3, robots: ['welder'], stand: true },
  { name: 'swift', dice: .55, round: 4, robots: ['loader', 'courier'], plan: ['armL', 'body'], worn: { R: 'swift', legs: 'swiftLegs', ears: 'swiftEars' } }, { name: 'swift-welder', dice: .15, round: 3, robots: ['welder'], plan: ['armR', 'head'], worn: { L: 'swift', R: 'swift', eyes: 'trackerEyes' } },
  { name: 'volt', dice: .5, round: 4, robots: ['loader', 'courier'], plan: ['head', 'armR', 'body'], worn: { R: 'volt', eyes: 'trackerEyes' } }, { name: 'volt-welder', dice: .25, round: 5, robots: ['welder', 'courier'], plan: ['armL', 'body'], worn: { L: 'volt', ears: 'swiftEars' } },
  { name: 'three', dice: .35, round: 7, robots: ['loader', 'courier', 'welder'], plan: ['body'], worn: { L: 'breaker', legs: 'swiftLegs' } }, { name: 'three-hurt', dice: .75, round: 7, robots: ['loader', 'courier', 'welder'], stand: true, worn: { R: 'volt', legs: 'breakerLegs' } },
  // set-ups, tuning and bonuses. tune: the upgrades he has bought, trait: the bonuses his parts came with
  { name: 'shatter', dice: .4, round: 4, robots: ['loader', 'courier'], plan: ['armR', 'armL', 'body'], worn: { R: 'volt', L: 'breaker' }, tune: { volt: ['third', 'deep'], breaker: ['quick', 'crush'] } },
  { name: 'shatter-head', dice: .6, round: 5, robots: ['courier', 'loader'], plan: ['leg', 'armL', 'body'], worn: { L: 'volt', head: 'breakerHead' }, tune: { volt: ['arc', 'leap'], breakerHead: ['soon', 'skull'] } },
  { name: 'short-circuit', dice: .55, round: 4, robots: ['welder', 'courier'], plan: ['armL', 'head', 'body'], worn: { L: 'swift', R: 'volt' }, tune: { swift: ['bare', 'saw'], volt: ['third'] } },
  { name: 'short-plain', dice: .25, round: 3, robots: ['loader'], plan: ['body'], worn: { L: 'volt', R: 'swift', legs: 'swiftLegs' }, tune: { swift: ['long', 'spin'], swiftLegs: ['dash', 'third'] } },
  { name: 'tuned-breaker', dice: .3, round: 4, robots: ['loader', 'welder'], plan: ['armR', 'head'], worn: { R: 'breaker', legs: 'breakerLegs' }, tune: { breaker: ['wide', 'topple'], breakerLegs: ['wide', 'plate'] }, trait: { breaker: 'light', breakerLegs: 'springy' } },
  { name: 'tuned-legs', dice: .7, round: 5, robots: ['courier'], plan: ['armR', 'leg'], worn: { R: 'swift', legs: 'breakerLegs', head: 'breakerHead' }, tune: { breakerLegs: ['hard', 'spring'], breakerHead: ['far', 'brave'], swift: ['bare'] }, trait: { swift: 'sharp', breakerHead: 'eager' } },
  { name: 'tuned-eyes', dice: .45, round: 6, robots: ['loader', 'courier'], plan: ['armL', 'leg'], worn: { L: 'swift', eyes: 'trackerEyes', ears: 'swiftEars' }, tune: { trackerEyes: ['sharp', 'far'], swiftEars: ['long', 'deep'] }, trait: { trackerEyes: 'keen', swiftEars: 'warm', swift: 'heavy' } },
  { name: 'tuned-calm', dice: .8, round: 6, robots: ['welder', 'courier'], stand: true, worn: { R: 'volt', eyes: 'trackerEyes', ears: 'swiftEars', legs: 'swiftLegs' }, tune: { trackerEyes: ['calm', 'tough'], swiftEars: ['far', 'tough'], swiftLegs: ['run', 'breath'] }, trait: { volt: 'sturdy', trackerEyes: 'warm', swiftLegs: 'warm' } },
  // the Magnet arm: pulling light and heavy robots, throwing them, and cutting what it pulled
  { name: 'magnet', dice: .5, round: 5, robots: ['courier', 'loader'], plan: ['armR', 'body'], worn: { R: 'magnet' } }, { name: 'magnet-heavy', dice: .3, round: 4, robots: ['loader'], plan: ['armL', 'leg'], far: 5, worn: { L: 'magnet', R: 'magnet' } }, { name: 'magnet-welder', dice: .65, round: 5, robots: ['welder', 'courier'], plan: ['head', 'armR'], worn: { L: 'magnet', legs: 'swiftLegs' }, tune: { magnet: ['yank', 'fists'] } },
  { name: 'throw', dice: .4, round: 6, robots: ['courier', 'loader', 'welder'], plan: ['armL', 'body'], worn: { L: 'magnet', R: 'breaker' }, tune: { breaker: ['wide', 'topple'] } }, { name: 'throw-alone', dice: .7, round: 6, robots: ['loader'], plan: ['body'], worn: { R: 'magnet', head: 'breakerHead', legs: 'breakerLegs' }, tune: { magnet: ['cable', 'claw'] } },
  { name: 'shred', dice: .55, round: 6, robots: ['courier', 'welder'], plan: ['armL', 'head', 'body'], worn: { L: 'swift', R: 'magnet' }, tune: { magnet: ['yank'] } },
  // the Foreman
  { name: 'foreman', dice: .5, round: 8, robots: ['foreman'], plan: ['legL', 'legR', 'body'], time: 100, worn: { R: 'breaker', L: 'breaker' }, tune: { breaker: ['quick', 'crush'] } }, { name: 'foreman-swift', dice: .3, round: 8, robots: ['foreman'], plan: ['legR', 'legL', 'body'], time: 100, worn: { R: 'swift', L: 'magnet', legs: 'swiftLegs' }, tune: { magnet: ['yank', 'claw'], swift: ['bare', 'saw'] } },
  { name: 'foreman-volt', dice: .75, round: 13, robots: ['foreman'], plan: ['body'], time: 100, worn: { R: 'volt', L: 'breaker', legs: 'breakerLegs', head: 'breakerHead' }, hints: ['met-foreman'] }, { name: 'foreman-hurt', dice: .15, round: 8, robots: ['foreman'], stand: true, worn: { R: 'volt', legs: 'swiftLegs' }, hints: ['met-foreman'] }, { name: 'foreman-stand', dice: .9, round: 8, robots: ['foreman'], plan: ['legL'], stand: true, far: 6, hints: ['met-foreman'] },
  { name: 'foreman-eyes', dice: .62, round: 8, robots: ['foreman'], plan: ['legL', 'body'], time: 100, worn: { R: 'magnet', L: 'swift', eyes: 'trackerEyes', ears: 'swiftEars' }, hints: ['met-foreman'] }, { name: 'foreman-dodge', dice: .05, round: 8, robots: ['foreman'], plan: ['legL', 'body'], time: 100, worn: { L: 'breaker', legs: 'swiftLegs' }, hints: ['met-foreman'], tune: { breaker: ['wide', 'crush'] } }
];
function scripted([c, PLAIN]) {
  const tidy = o => { for (const k in o) if (typeof o[k] === 'number') o[k] = +o[k].toFixed(9); else if (o[k] && typeof o[k] === 'object') tidy(o[k]); }; tidy(MOVES); tidy(ROBOTS); // the same round numbers as in data/game.json. Else a sum such as .117 is a hair off, and an attack can start one frame later
  let clock = 1000; performance.now = () => clock; Object.assign(P, { buf: null, chain: { L: null, R: null }, dodgeCd: 0, headCd: 0, extra: 0, calm: 0, step: 0, blink: 2, pressT: { L: -9, R: -9 }, sharp: 0 }); G.yard = false; G.time = 0; G.scrap = 0; G.hints = Object.fromEntries(['move', ...c.hints || []].map(k => [k, 1])); G.tune = { ...c.tune }; G.trait = { ...c.trait }; G.rival = {}; G.setups = 0;
  const w = { ...PLAIN, ...c.worn }; for (const k of EXTRA) { G.owned[k] = true; G.cond[k] = 100; } G.arms = { L: w.L, R: w.R }; for (const s of SINGLE) G[s] = w[s]; G.round = c.round; FIGHTS.forEach(f => f.robots = c.robots); G.intro = []; const dice = Math.random; Math.random = () => c.dice; win = () => { G.mode = 'over'; }; startFight(); for (const n of JOINTS) boy.J[n].rotation.set(0, 0, 0);
  const log = []; G.stop = 0;
  for (let i = 0; i < 60 * (c.time || 40); i++) {
    clock += 1000 / 60; const r = G.robots.find(q => q.alive);
    if (G.mode === 'fight' && r && r.st !== 'drop') { // the player: test/parity.gd plays by the same rules
      const part = c.plan?.find(n => !r.gone[n]) || 'body', big = r.d.giant, at = big ? r.at(r.aimPart(part)) : r, d = Math.hypot(at.x - P.p.x, at.z - P.p.z), dx = (at.x - P.p.x) / d, dz = (at.z - P.p.z) / d, cy = Math.cos(G.cam.yaw), sy = Math.sin(G.cam.yaw), go = (x, z) => { input.x = x * cy - z * sy; input.y = x * sy + z * cy; };
      const danger = G.robots.find(q => q.alive && q.st === 'windup' && q.t > .72 * q.a.windup * q.fast && q.dist() < (q.d.giant ? 12 : 6)), idle = c.stand || c.far && c.plan.every(n => r.gone[n]), stay = idle && c.far || (big ? at.r + 1.1 : 3), walk = () => { if (d > stay) go(dx, dz); else if (idle && c.far && d < c.far - 1) go(-dx, -dz); else input.x = input.y = 0; };
      if (idle) { release('L'); release('R'); walk(); }
      else {
        const hand = Math.floor(i / 90) % 2 ? 'L' : 'R', off = hand === 'L' ? 'R' : 'L', reach = w[hand] === 'magnet' ? 5.5 : w[hand] === 'volt' ? 5 : big ? at.r + 2.4 : 3.8; if (!(r.loose[part] > 0)) G.tgt = { r, part };
        if (danger && (P.dodgeCd <= 0 && P.act?.kind !== 'dodge' || P.extra > 0 && P.act?.t > .2)) { release('L'); release('R'); const e = danger.dist(); go((danger.z - P.p.z) / e, -(danger.x - P.p.x) / e); dodge(); }
        else { walk(); if (tearable()) tear(); else if (P.combo >= 100 && d < 4) { release('L'); release('R'); press('L'); press('R'); release('L'); release('R'); } else if (d < reach) { if (i % 240 === 0 || r.st === 'frozen') press('H'); release(off); if (w[hand] === 'breaker') { if (P.act?.kind === 'charge') { if (P.act.t > .62) release(hand); } else if (!P.act) press(hand); } else if (!P.held[hand]) press(hand); } }
      }
    }
    step(1 / 60); if (G.mode === 'over') break;
    if (i % 15 === 14) log.push({ n: [P.p.x, P.p.z, P.yaw, P.hp, P.combo, G.cam.yaw, ...Object.values(w).filter(k => k in G.cond).map(k => G.cond[k]), ...G.robots.flatMap(q => [q.x, q.z, q.y, q.yaw, ...Object.values(q.hp)])].map(v => +v.toFixed(5)), s: [G.mode, P.act?.kind || '-', G.tgt?.part || '-', `set-ups ${G.setups}`, ...['trait', 'rival'].map(o => Object.keys(G[o]).sort().map(k => `${k} ${G[o][k]}`).join('+')), ...G.robots.flatMap(q => [q.st, q.atk || '-', `phase ${q.phase}`, Object.keys(q.gone).filter(k => q.gone[k]).sort().join('+')])] }); if (!['fight', 'won', 'ko'].includes(G.mode)) break;
  }
  Math.random = dice; return log;
}

// ---------- scripted walks through the scrapyard ----------
// from: where he starts. do: [x, z] walks there, for 9 seconds at most, a word and seconds does that: wait, an arm (L or R: keeps using it), dodge (then on with the next), or run (keeps pushing in a direction)
const ALL = ['loader', 'courier', 'welder', 'pack', 'patrol', 'visitors'];
const WALKS = [
  { name: 'home', from: [-30, 98], cleared: ALL, do: [[-39.5, 96], [-40, 86], [-33, 84], [-23, 82], [-20, 92], ['R', 1.2], [-22, 95], ['R', 2], [-38.6, 91], ['R', 2], [-41, 93.2], ['R', 1.5], [-28, 78], ['dodge', .4], ['run', 1.5, 0, -1], ['run', 1.5, 1, -.3], ['run', 1.5, -1, -.3]] },
  { name: 'wall', from: [-28, 82], cleared: ALL, worn: { R: 'breaker' }, do: [[-27.4, 78.4], ['R', 3], [-25.5, 69], [-24, 60], ['dodge', .4], [-34, 66], [-33, 50], [-19, 47], [-12, 53]] },
  { name: 'gates', from: [-14, 54], cleared: ALL, worn: { R: 'swift', L: 'volt' }, do: [[-10.8, 51.2], ['R', 3], [-5, 46.5], [2, 49], [14, 43.4], ['L', 3], [19, 44.3], [25, 45], [26.5, 48], [14, 43.4], [4, 33], [4.4, 29.6], ['L', 3], [0, 38]] },
  { name: 'climb', from: [-30, 87], cleared: ALL, worn: { R: 'magnet' }, do: [[-34, 88], ['R', .3], ['wait', 1.2], ['run', .5, 1, .5], ['run', 1.5, -.5, -1], ['run', 2.5, 1, 0], ['wait', 1]] },
  { name: 'way-out', from: [0, 6], cleared: [...ALL, 'ambush', 'boss'], open: ['wall', 'cables', 'gate'], worn: { L: 'magnet' }, do: [[-7.6, 4.4], ['L', .3], ['wait', 1.2], ['run', 3, -.87, .5], ['wait', .5]] },
  { name: 'seen', from: [-30, 101], worn: { R: 'swift', L: 'volt' }, do: [[-29.5, 93], ['wait', .5], [-37, 96], ['wait', 3]] },
  { name: 'sneak', from: [-30, 101], worn: { R: 'swift', L: 'volt', legs: 'swiftLegs' }, do: [[-29, 91.5], ['R', 4], ['L', 4]] },
  { name: 'escape', from: [-25, 67], open: ['wall'], cleared: ['loader'], do: [[-24.6, 61], ['wait', 1.5], [-25.5, 69], [-28.4, 82], [-30, 92], ['wait', 3]] },
  { name: 'fight', from: [-28, 93], worn: { R: 'breaker' }, do: [[-28, 87.93], ['R', 6], ['L', 4], ['dodge', .4], ['R', 6]] }
];
function walked([c, PLAIN]) {
  let clock = 1000; performance.now = () => clock; enterYard(); const w = { ...PLAIN, ...c.worn }; for (const k of EXTRA) { G.owned[k] = true; G.cond[k] = 100; } G.arms = { L: w.L, R: w.R }; for (const s of SINGLE) G[s] = w[s]; wearAll();
  Object.assign(P, { buf: null, chain: { L: null, R: null }, dodgeCd: 0, headCd: 0, extra: 0, calm: 0, step: 0, blink: 2, pressT: { L: -9, R: -9 }, sharp: 0 }); G.hints = { move: 1 }; G.time = 0; G.scrap = 0; const dice = Math.random; Math.random = () => .5;
  Y.cleared = Object.fromEntries((c.cleared || []).map(k => [k, 1])); Y.open = Object.fromEntries((c.open || []).map(k => [k, 1])); Y.found = {}; standUp(c.from); for (const n of JOINTS) boy.J[n].rotation.set(0, 0, 0);
  const log = []; let n = 0, i = 0;
  for (let t = 0; n < c.do.length; t++, i++) {
    const d = c.do[n], go = (x, z) => { const l = Math.hypot(x, z) || 1, C = Math.cos(G.cam.yaw), S = Math.sin(G.cam.yaw); input.x = (x * C - z * S) / l; input.y = (x * S + z * C) / l; }; let over;
    if (typeof d[0] === 'number') { const x = d[0] - P.p.x, z = d[1] - P.p.z; over = Math.hypot(x, z) < .5 || i > 540; if (!over) go(x, z); }
    else { over = i >= d[1] * 60; input.x = input.y = 0; if (!over) { if (d[0] === 'run') go(d[2], d[3]); if (d[0] === 'dodge' && !i) { const m = c.do[n + 1]; go(typeof m[0] === 'number' ? m[0] - P.p.x : 0, typeof m[0] === 'number' ? m[1] - P.p.z : 1); dodge(); } if (d[0] === 'L' || d[0] === 'R') { if (w[d[0]] === 'breaker') { if (P.act?.kind === 'charge') { if (P.act.t > .62) release(d[0]); } else if (!P.act) press(d[0]); } else if (!P.held[d[0]]) press(d[0]); } } }
    if (over) { release('L'); release('R'); input.x = input.y = 0; n++; i = -1; }
    clock += 1000 / 60; step(1 / 60);
    if (t % 15 === 14) { const near = G.robots.filter(q => q.awake && q.dist() < 20); log.push({ n: [P.p.x, P.p.z, P.p.y, P.yaw, P.hp, G.cam.yaw, G.scrap, ...near.flatMap(q => [q.x, q.z, q.yaw])].map(v => +v.toFixed(5)), s: [G.mode, P.act?.kind || '-', Object.keys(Y.live).filter(k => Y.live[k].awake).join('+'), Object.keys(Y.open).sort().join('+'), Object.keys(Y.found).sort().join('+'), Y.near?.bench || '-', near.map(q => q.st).join('+')] }); }
    if (!['fight', 'ko'].includes(G.mode)) break;
  }
  Math.random = dice; return log;
}

(async () => {
  const [what, ...names] = process.argv.slice(2); // nothing for everything, or only one of 'models', 'yard' (the models and the data of the scrapyard), 'cast' (the story), 'fights', 'walks'. After the last two: the names of the only ones to do again
  const yard = async p => { const { out, textures, data } = await p.evaluate(scrapyard); for (const k in textures) put(`textures/${k}.png`, Buffer.from(textures[k].split(',')[1], 'base64')); for (const k in out) put(`models/${k}.glb`, glb(out[k])); put('data/yard.json', JSON.stringify(data, null, 1)); };
  if (what === 'yard') await run({ w: 412, h: 780 }, async p => { await p.evaluate(collect); await p.evaluate(models); await yard(p); });
  if (!what || what === 'models') {
    await run({ w: 412, h: 780 }, async p => {
      await p.evaluate(collect); const { out, textures } = await p.evaluate(models); for (const k in textures) put(`textures/${k}.png`, Buffer.from(textures[k].split(',')[1], 'base64')); put('data/quay.json', JSON.stringify(out.quayMore)); delete out.quayMore; for (const k in out) put(`models/${k}.glb`, glb(out[k]));
      put('data/game.json', JSON.stringify(await p.evaluate(numbers), null, 1)); const snd = await p.evaluate(sounds); for (const k in snd) put(`sounds/${k}.wav`, Buffer.from(snd[k], 'base64'));
      const icons = await p.evaluate(() => ICON); for (const k in icons) put(`icons/${k}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 24 24" fill="none" stroke="#1c1a2b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${icons[k]}</svg>\n`);
      await yard(p);
    });
    for (const f of ['DelaGothicOne-Regular.woff2', 'DelaGothicOne-OFL.txt', 'MPLUSRounded1c-ExtraBold.woff2', 'MPLUSRounded1c-OFL.txt']) put('fonts/' + f, fs.readFileSync(path.join(OUT, '../site/fonts', f))); put('icon.png', fs.readFileSync(path.join(OUT, '../site/icons/icon-512.png')));
  }
  if (!what || what === 'cast') await run({ w: 412, h: 780 }, async p => { // who and what only the story has: tools/cast.js
    await p.evaluate(collect); await p.addScriptTag({ path: path.join(__dirname, 'cast.js') }); const { out, textures } = await p.evaluate(() => castModels()); for (const k in textures) put(`textures/${k}.png`, Buffer.from(textures[k].split(',')[1], 'base64')); for (const k in out) put(`models/${k}.glb`, glb(out[k]));
  });
  if (!what || what === 'fights') { // four at a time
    if (!names.length) fs.rmSync(path.join(OUT, 'data/check'), { recursive: true, force: true }); const left = CASES.filter(c => !names.length || names.includes(c.name)), seen = {};
    await Promise.all([1, 2, 3, 4].map(async () => { for (let c; (c = left.shift());) await run({ w: 412, h: 780 }, async p => {
      const log = await p.evaluate(scripted, [c, PLAIN]); put(`data/check/${c.name}.json`, JSON.stringify({ ...c, worn: { ...PLAIN, ...c.worn }, log })); for (const e of log) for (const t of e.s) seen[t] = 1; console.log(c.name, log.length, log.at(-1).s.join(' '));
    }); })); console.log('happened in these fights: ' + Object.keys(seen).join(' '));
  }
  if (!what || what === 'walks') for (const c of WALKS.filter(c => !names.length || names.includes(c.name))) await run({ w: 412, h: 780 }, async p => { const log = await p.evaluate(walked, [c, PLAIN]); put(`data/walks/${c.name}.json`, JSON.stringify({ ...c, worn: { ...PLAIN, ...c.worn }, log })); console.log(c.name, log.length, log.at(-1).s.join(' ')); });
  console.log('done');
})();
