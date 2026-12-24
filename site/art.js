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

// Random numbers for the scenery: the same ones every time, and never the ones the fights use
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
