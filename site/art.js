// Wrenchling prototype: everything you can see. Models are built from simple shapes in code.
// Local axes for every character: +z is forward, +y is up, the character's RIGHT side is -x.
'use strict';
const V3 = THREE.Vector3;
const INK = 0x1c1a2b;
const COL = {
  skin: 0xffcfa3, hair: 0x2a2440, shorts: 0xcdb58a, boot: 0x7a4630, sole: 0xf3ead6,
  steel: 0xa9b4c0, dark: 0x3c4152, black: 0x24232f, red: 0xe5323b, cream: 0xf2e3c2,
  orange: 0xff7f1f, orangeDark: 0xd95d12, yellow: 0xffc928, white: 0xf7fbff, teal: 0x17bfae, tealDark: 0x0d8f88,
  loader: 0x8fa39a, loaderDark: 0x64786f, volt: 0xffdf3d, copper: 0xc4682f
};

// ---------- toon look ----------
const ramp = (() => {
  const t = new THREE.DataTexture(new Uint8Array([20, 20, 20, 20, 60, 235, 255, 255]), 8, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
function toonMat(extra, warm) { // warm: softer, warmer shade, for skin and clothes
  const m = new THREE.MeshToonMaterial(Object.assign({ vertexColors: true, gradientMap: ramp }, extra));
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
      `float rim = 1. - abs(dot(normalize(vViewPosition), normal));
       outgoingLight += smoothstep(.70, .74, rim) * diffuseColor.rgb * vec3(.55, .34, .2);
       ${warm ? 'outgoingLight += diffuseColor.rgb * vec3(.2, .11, .13) * (1. - smoothstep(.5, .85, dot(outgoingLight, vec3(1.)) / max(.01, dot(diffuseColor.rgb, vec3(1.)))));' : ''}
       #include <opaque_fragment>`);
  };
  if (warm) m.customProgramCacheKey = () => 'warm';
  return m;
}
// Ink outline: the same shape drawn inside out and pushed along smoothed normals.
function inkMat(thick) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { th: { value: thick }, ink: { value: new THREE.Color(INK) }, fogC: { value: new THREE.Color(0xf3b088) } },
    vertexShader: `attribute vec3 smoothN; uniform float th; varying float d;
      void main(){ vec4 c = modelViewMatrix * vec4(position, 1.); d = -c.z;
        if (dot(smoothN, smoothN) < .01) { gl_Position = vec4(2., 2., 2., 1.); return; }
        vec3 n = normalize(normalMatrix * smoothN);
        c.xyz += n * th * clamp(d * .13, .7, 5.);
        gl_Position = projectionMatrix * c; }`,
    fragmentShader: `uniform vec3 ink, fogC; varying float d;
      void main(){ gl_FragColor = vec4(mix(ink, fogC, smoothstep(30., 120., d) * .85), 1.);
        #include <colorspace_fragment>
      }`
  });
}
const ink = inkMat(.022), inkThin = inkMat(.016), inkWorld = inkMat(.03);

// ---------- shape builder: merges many small shapes into one mesh ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function rbox(w, h, d, r) { // box with soft edges
  const seg = 3, g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg).toNonIndexed();
  r = Math.min(w / 2, h / 2, d / 2, r);
  const P = g.attributes.position.array, N = g.attributes.normal.array, half = .5 / seg;
  const b = [w / 2 - r, h / 2 - r, d / 2 - r], v = new V3();
  for (let i = 0; i < P.length; i += 3) {
    const s = [Math.sign(P[i]), Math.sign(P[i + 1]), Math.sign(P[i + 2])];
    v.set(P[i] - s[0] * half, P[i + 1] - s[1] * half, P[i + 2] - s[2] * half).normalize();
    for (let k = 0; k < 3; k++) { const n = v.getComponent(k); P[i + k] = b[k] * s[k] + n * r; N[i + k] = n; }
  }
  return g;
}
class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, line = true) { // line: false leaves out the ink line round this shape
    g = g.index ? g.toNonIndexed() : g;
    _m.compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new V3(sx, sy, sz));
    g.applyMatrix4(_m);
    const P = g.attributes.position.array, N = g.attributes.normal.array, own = g.attributes.color?.array, c = new THREE.Color(own ? 0 : color), sum = new Map(), keys = []; // a shape can bring its own colours
    for (let i = 0; i < P.length; i += 3) {
      const k = Math.round(P[i] * 500) + ',' + Math.round(P[i + 1] * 500) + ',' + Math.round(P[i + 2] * 500);
      keys.push(k); let a = sum.get(k); if (!a) sum.set(k, a = [0, 0, 0]);
      a[0] += N[i]; a[1] += N[i + 1]; a[2] += N[i + 2];
    }
    for (let i = 0, j = 0; i < P.length; i += 3, j++) {
      const a = sum.get(keys[j]), l = line ? Math.hypot(a[0], a[1], a[2]) || 1 : 1e9;
      this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]);
      own ? this.c.push(own[i], own[i + 1], own[i + 2]) : this.c.push(c.r, c.g, c.b); this.s.push(a[0] / l, a[1] / l, a[2] / l);
    }
    return this;
  }
  rb(w, h, d, r, color, ...t) { return this.add(rbox(w, h, d, r), color, ...t); }
  box(w, h, d, color, ...t) { return this.add(new THREE.BoxGeometry(w, h, d), color, ...t); }
  cyl(a, b, h, color, ...t) { return this.add(new THREE.CylinderGeometry(a, b, h, 12), color, ...t); }
  sph(r, color, ...t) { return this.add(new THREE.SphereGeometry(r, 16, 12), color, ...t); }
  cone(r, h, color, ...t) { return this.add(new THREE.ConeGeometry(r, h, 6), color, ...t); }
  tor(r, w, color, ...t) { return this.add(new THREE.TorusGeometry(r, w, 8, 14), color, ...t); }
  geo() {
    const g = new THREE.BufferGeometry();
    for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c], ['smoothN', this.s]])
      g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
    return g;
  }
  mesh(mat, line = ink) {
    const g = this.geo(), m = new THREE.Mesh(g, mat), o = new THREE.Mesh(g, line);
    m.castShadow = m.receiveShadow = true; m.add(o); return m;
  }
}
const joint = (parent, x, y, z, ...kids) => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.order = 'YXZ';
  if (parent) parent.add(g); kids.forEach(k => g.add(k)); return g;
};
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const JP = '"Dela Gothic One","Noto Sans CJK JP","Noto Sans JP","Hiragino Sans",sans-serif';
function sign(text, w, h, bg, fg, o = {}) { // flat painted sign or decal
  const S = 128, tex = canvasTex(Math.round(w / h * S), S, (c, W, H) => {
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); }
    if (o.border) { c.strokeStyle = fg; c.lineWidth = 7; c.strokeRect(8, 8, W - 16, H - 16); }
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    let f = H * .66; c.font = f + 'px ' + JP; const tw = c.measureText(text).width;
    if (tw > W * .86) { f *= W * .86 / tw; c.font = f + 'px ' + JP; }
    c.fillText(text, W / 2, H * .54);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.glow
    ? new THREE.MeshBasicMaterial({ map: tex, transparent: !bg })
    : new THREE.MeshToonMaterial({ map: tex, gradientMap: ramp, transparent: !bg, polygonOffset: true, polygonOffsetFactor: -2 }));
  return m;
}

// ---------- the boy's scarf. The boy himself is in art-boy.js ----------
class Scarf { // two tails that trail behind the boy
  constructor(scene, off, len) {
    this.off = off; this.n = 8; this.gap = len / this.n; this.pts = Array.from({ length: this.n }, () => new V3());
    const ix = [], strip = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.n * 6), 3)); return g; }, g = this.g = strip(), line = this.line = strip(); // line: the same strip, a little wider and drawn behind it in ink
    for (let i = 0; i < this.n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); line.setIndex(ix);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: off > 0 ? 0xe5323b : 0xb71f33, side: THREE.DoubleSide }));
    const edge = new THREE.Mesh(line, new THREE.MeshBasicMaterial({ color: INK, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 })); this.mesh.add(edge); this.mesh.frustumCulled = edge.frustumCulled = false; scene.add(this.mesh); this.t = off * 9;
  }
  reset(p) { this.pts.forEach(q => q.copy(p)); }
  update(dt, anchor, back) {
    this.t += dt; const P = this.pts, side = new V3(back.z, 0, -back.x);
    P[0].copy(anchor).addScaledVector(side, this.off * .08);
    for (let i = 1; i < this.n; i++) {
      const p = P[i], w = Math.sin(this.t * 6 - i * .8) * .5;
      p.x += (back.x * 1.7 + side.x * w) * dt; p.z += (back.z * 1.7 + side.z * w) * dt; p.y += (-1.1 + Math.sin(this.t * 5 - i) * .7) * dt;
      const d = p.clone().sub(P[i - 1]), l = d.length() || 1e-3; p.copy(P[i - 1]).addScaledVector(d, this.gap / l); if (p.y < .06) p.y = .06;
    }
    for (const [g, more] of [[this.g, 0], [this.line, .017]]) {
      const a = g.attributes.position.array, tip = P[this.n - 1].clone().sub(P[this.n - 2]).normalize();
      for (let i = 0; i < this.n; i++) {
        const w = .05 + i * .008 + more, p = P[i], k = i === this.n - 1 ? more : 0; // the ink also shows past the end
        a[i * 6] = p.x + side.x * w * .5 + tip.x * k; a[i * 6 + 1] = p.y + w + tip.y * k; a[i * 6 + 2] = p.z + side.z * w * .5 + tip.z * k;
        a[i * 6 + 3] = p.x - side.x * w * .5 + tip.x * k; a[i * 6 + 4] = p.y - w + tip.y * k; a[i * 6 + 5] = p.z - side.z * w * .5 + tip.z * k;
      }
      g.attributes.position.needsUpdate = true;
    }
  }
}

// ---------- the scrapyard ----------
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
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
const SUN_U = .807;
function groundTex() {
  return canvasTex(1024, 1024, (c, W) => {
    c.fillStyle = '#d9a878'; c.fillRect(0, 0, W, W); const u = W / 60;
    c.fillStyle = '#e3b98c'; for (let i = 0; i < 70; i++) { c.beginPath(); c.ellipse(rnd() * W, rnd() * W, rr(14, 70), rr(8, 34), rnd() * 3, 0, 7); c.fill(); }
    c.save(); c.translate(W / 2, W / 2); // concrete pad
    c.fillStyle = '#cbb9a8'; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, r = u * (14.6 + Math.sin(i * 2.7) * .5); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.clip();
    for (let x = -4; x < 4; x++) for (let y = -4; y < 4; y++) { c.fillStyle = ['#cfbfae', '#c5b2a2', '#d4c5b3', '#bfac9e'][Math.floor(rnd() * 4)]; c.fillRect(x * u * 4 + 1.5, y * u * 4 + 1.5, u * 4 - 3, u * 4 - 3); }
    c.fillStyle = 'rgba(90,60,70,.16)'; for (let i = 0; i < 6; i++) { const x = rr(-13, 13) * u, y = rr(-13, 13) * u; for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(x + rr(-9, 9), y + rr(-7, 7), rr(3, 11), rr(2, 7), rnd() * 3, 0, 7); c.fill(); } }
    c.strokeStyle = '#e8b13a'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, u * 9, .2, 5.2); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, u * 8.6, .2, 5.2); c.stroke();
    c.strokeStyle = 'rgba(110,80,85,.4)'; c.lineWidth = 1.5; for (let i = 0; i < 18; i++) { let x = rr(-14, 14) * u, y = rr(-14, 14) * u; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) c.lineTo(x += rr(-18, 18), y += rr(-18, 18)); c.stroke(); }
    c.restore();
  });
}
function car(b, x, y, z, ry, color, rz = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(0, ry, rz); g.updateMatrix();
  const put = (geo, col, px, py, pz, rx = 0) => { geo.rotateX(rx); geo.translate(px, py, pz); geo.applyMatrix4(g.matrix); b.add(geo, col); };
  put(new THREE.BoxGeometry(1.7, .6, 3.4), color, 0, .55, 0); put(new THREE.BoxGeometry(1.5, .55, 1.7), color, 0, 1.1, -.2);
  put(new THREE.BoxGeometry(1.54, .38, 1.5), 0x39405a, 0, 1.1, -.2); put(new THREE.BoxGeometry(1.74, .16, 3.5), COL.steel, 0, .32, 0);
  for (const s of [-1, 1]) for (const f of [-1, 1]) { const w = new THREE.CylinderGeometry(.34, .34, .24, 10); w.rotateZ(Math.PI / 2); put(w, COL.black, s * .8, .3, f * 1.1); }
}
const JUNK = [0xb5532f, 0x4f8f8b, 0xd9c79e, 0x7c8088, 0x4a6391, 0xb63d3a, 0xd9a13b, 0x8a5a44];
function heap(b, x, z, r, h, n) {
  const col = () => JUNK[Math.floor(rnd() * JUNK.length)];
  for (let i = 0; i < n; i++) {
    const u = Math.sqrt(rnd()), a = rnd() * 6.28, px = x + Math.cos(a) * u * r, pz = z + Math.sin(a) * u * r, y = (1 - u) * h * rr(.5, 1), k = rnd();
    if (k < .5) b.box(rr(.6, 2), rr(.3, 1.3), rr(.6, 2), col(), px, y + .3, pz, rr(-.5, .5), rnd() * 6, rr(-.5, .5));
    else if (k < .66) b.cyl(.36, .36, 1.1, col(), px, y + .4, pz, rr(-1.5, 1.5), 0, rr(-1, 1));
    else if (k < .82) b.tor(.42, .17, COL.black, px, y + .3, pz, rr(-2, 2), rnd() * 3, 0);
    else b.cyl(.1, .1, rr(1.5, 3.4), 0x8d97a3, px, y + .6, pz, rr(-1.2, 1.2), 0, rr(-1.2, 1.2));
  }
}
function buildWorld(scene) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -1; scene.add(sky);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshToonMaterial({ map: groundTex(), gradientMap: ramp }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const seaT = canvasTex(256, 256, (c, W) => { c.fillStyle = '#3f8fa6'; c.fillRect(0, 0, W, W); for (let i = 0; i < 70; i++) { c.fillStyle = ['#ffe2b0', '#6db5bd', '#2f7a96', '#ffc58a'][i % 4]; c.fillRect(rnd() * W, rnd() * W, rr(8, 44), rr(1.5, 3.5)); } });
  seaT.wrapS = seaT.wrapT = THREE.RepeatWrapping; seaT.repeat.set(26, 34);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ map: seaT })); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.4; scene.add(sea);

  const b = new Builder();
  b.cyl(30, 31, 1.6, 0x9c7a68, 0, -.86, 0); // quay wall
  // scrap heaps around the yard, open towards the sea (-z)
  const plug = new Builder(), town = new Builder(); // plug: the heap where the road to the other yards comes in
  for (const [x, z, r, h, n] of [[-19, 2, 4.2, 5, 34], [-17, 11, 3.6, 4, 26], [-9, 18, 4, 4.6, 30], [2, 20, 4.4, 5.4, 34], [12, 17, 4, 4.4, 28], [19, 7, 4, 5.2, 32], [20, -3, 3, 3, 18], [-20, -7, 3, 2.6, 16]]) heap(x === 2 ? plug : b, x, z, r, h, n);
  car(b, -17, 2.6, 4.5, .7, 0xb63d3a, .12); car(b, -19.5, 0, -2.5, 1.9, 0x4f8f8b); car(b, -19.3, 1.25, -2.7, 2.1, 0xd9a13b, .05); car(b, 17.6, 0, -9, -.6, 0xe9dcc0); car(b, 17.8, 2.4, 9, .4, 0x4a6391, -.14); car(plug, 5, 3, 19, 1.3, 0xd9c79e, .1);
  for (const [x, z] of [[14.6, -11.2], [15.5, -10.4], [-14.8, -10.6]]) b.cyl(.5, .5, 1.3, JUNK[Math.floor(rnd() * 8)], x, .65, z).cyl(.52, .52, .08, COL.steel, x, 1, z);
  // low sea wall and railings
  for (let i = -6; i <= 6; i++) { const a = -Math.PI / 2 + i * .135, x = Math.cos(a) * 21, z = Math.sin(a) * 21; b.box(3, .7, .6, 0xe6d3bb, x, .35, z, 0, -a - Math.PI / 2, 0); if (i % 3 === 0) b.cyl(.09, .09, 1.1, COL.steel, x, 1, z); }
  // workbench under a tin roof
  const wx = 11.5, wz = -11;
  b.box(3.4, .16, 1.3, 0x9a6a3f, wx, 1, wz, 0, -.75, 0).box(3.0, .8, 1, 0x5f6f86, wx, .45, wz, 0, -.75, 0);
  for (const [dx, dz] of [[-1.9, .6], [1.1, -2.2], [2.4, .6]]) b.cyl(.08, .08, 3.2, 0x7a4f34, wx + dx, 1.6, wz + dz);
  b.box(4.6, .12, 3.4, 0x4f8f8b, wx + .5, 3.25, wz - .3, .12, -.75, .06).rb(.5, .34, .4, .05, COL.red, wx - .7, 1.25, wz - .6, 0, .4, 0).box(.9, .1, .16, COL.steel, wx + .3, 1.14, wz + .3, 0, .5, 0);
  // vending machine
  b.rb(1.15, 2.1, .85, .08, COL.red, 14.2, 1.05, -7.6, 0, -1.15, 0);
  // power poles
  const poles = [[-24, -10], [-22, 10], [-6, 24], [14, 22], [25, 4]];
  for (const [x, z] of poles) b.cyl(.16, .22, 11, 0x6d5648, x, 5.5, z).box(3, .16, .16, 0x6d5648, x, 10, z, 0, Math.atan2(x, z), 0).box(2.2, .14, .14, 0x6d5648, x, 9.2, z, 0, Math.atan2(x, z), 0).cyl(.28, .28, .8, 0x9aa3ab, x + .3, 8.2, z);
  // little town on the far shore
  for (let i = 0; i < 26; i++) { const a = rr(1.0, 2.5) + (i % 2 ? .4 : -.4), d = rr(38, 58), x = Math.cos(a) * d, z = Math.sin(a) * d, w = rr(3, 6), h = rr(2.5, 6); town.box(w, h, w, [0xe9d8c0, 0xd7b9a0, 0xc9c3cf, 0xb98d7a][i % 4], x, h / 2 - .5, z, 0, a, 0).add(new THREE.ConeGeometry(w * .82, 1.8, 4), [0x4a5a86, 0x8b4a3e, 0x3f6f74][i % 3], x, h + .3, z, 0, a + .78, 0); }
  town.cyl(3.4, 3.4, 3, 0xd7e0e2, 34, 12, 26).cyl(.4, .5, 11, 0x8d97a3, 34, 5.5, 26);
  const w = b.mesh(toonMat(), inkWorld), W2 = { plug: plug.mesh(toonMat(), inkWorld), town: town.mesh(toonMat(), inkWorld) }; scene.add(w, W2.plug, W2.town);
  const land = new THREE.Mesh(new THREE.CircleGeometry(190, 40, Math.PI * 1.12, Math.PI * .76), new THREE.MeshToonMaterial({ color: 0xa7a86a, gradientMap: ramp })); land.rotation.x = -Math.PI / 2; land.position.y = -.4; scene.add(land);
  // wires
  const wp = []; for (let i = 0; i < poles.length - 1; i++) for (const off of [-1.2, 0, 1.2]) { const [x1, z1] = poles[i], [x2, z2] = poles[i + 1]; let pr = null; for (let k = 0; k <= 12; k++) { const t = k / 12, p = [x1 + (x2 - x1) * t + off * .5, 10.1 - Math.sin(t * Math.PI) * 1.6, z1 + (z2 - z1) * t + off * .5]; if (pr) wp.push(...pr, ...p); pr = p; } }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: INK })));
  // weeds
  const gr = new Builder(); for (let i = 0; i < 150; i++) { const a = rnd() * 6.28, d = rr(14.6, 21), x = Math.cos(a) * d, z = Math.sin(a) * d; for (let k = 0; k < 3; k++) gr.add(new THREE.ConeGeometry(.07, rr(.4, 1), 3), [0x7f9a3f, 0x9db04a, 0x5f8240][k], x + rr(-.25, .25), .3, z + rr(-.25, .25), rr(-.4, .4), 0, rr(-.4, .4)); }
  const gm = new THREE.Mesh(gr.geo(), toonMat()); scene.add(gm);
  // signs
  const put = (m, x, y, z, ry) => { m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  put(sign('廃材置場', 4.4, 1.1, '#fff3d6', '#c22a33', { border: true }), -14.2, 2.4, 7.6, 1.95);
  put(sign('注意', 1.6, .8, '#ffc928', '#1c1a2b', { border: true }), 15.6, 1.9, 2.2, -1.5);
  put(sign('修理', 1.5, .7, '#17bfae', '#fff', {}), wx - 1.1, 2.75, wz + 1.5, -.75);
  const ry = -1.15, fx = Math.sin(ry), fz = Math.cos(ry); // vending machine front, glowing
  put(new THREE.Mesh(new THREE.PlaneGeometry(.92, 1.75), new THREE.MeshBasicMaterial({ map: canvasTex(128, 256, (c, W, H) => { c.fillStyle = '#fff8e0'; c.fillRect(0, 0, W, H); for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) { c.fillStyle = ['#e5323b', '#17bfae', '#ffc928', '#31448f', '#ff7f1f'][(r * 2 + k) % 5]; c.fillRect(8 + k * 23, 14 + r * 46, 16, 32); } c.fillStyle = '#3c4152'; c.fillRect(14, 196, 100, 40); c.fillStyle = '#e5323b'; c.fillRect(8, 160, 112, 22); }) })), 14.2 + fx * .44, 1.1, -7.6 + fz * .44, ry);
  return { sea: seaT, sky, ...W2 };
}
