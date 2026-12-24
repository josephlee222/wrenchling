// Wrenchling prototype: everything you can see. Models are built from simple shapes in code.
// Local axes for every character: +z is forward, +y is up, the character's RIGHT side is -x.
'use strict';
const V3 = THREE.Vector3;
const INK = 0x1c1a2b;
const COL = {
  skin: 0xffcfa3, hair: 0x2a2440, jacket: 0x31448f, jacketDark: 0x22306b, shorts: 0xcdb58a, boot: 0x7a4630, sole: 0xf3ead6,
  steel: 0xa9b4c0, dark: 0x3c4152, black: 0x24232f, red: 0xe5323b, cream: 0xf2e3c2,
  orange: 0xff7f1f, orangeDark: 0xd95d12, yellow: 0xffc928, white: 0xf7fbff, teal: 0x17bfae, tealDark: 0x0d8f88,
  loader: 0x8fa39a, loaderDark: 0x64786f, volt: 0xffdf3d, copper: 0xc4682f
};

// ---------- toon look ----------
const ramp = (() => {
  const t = new THREE.DataTexture(new Uint8Array([20, 20, 20, 20, 60, 235, 255, 255]), 8, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
function toonMat(extra) {
  const m = new THREE.MeshToonMaterial(Object.assign({ vertexColors: true, gradientMap: ramp }, extra));
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
      `float rim = 1. - abs(dot(normalize(vViewPosition), normal));
       outgoingLight += smoothstep(.70, .74, rim) * diffuseColor.rgb * vec3(.55, .34, .2);
       #include <opaque_fragment>`);
  };
  return m;
}
// Ink outline: the same shape drawn inside out and pushed along smoothed normals.
function inkMat(thick) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { th: { value: thick }, ink: { value: new THREE.Color(INK) }, fogC: { value: new THREE.Color(0xf3b088) } },
    vertexShader: `attribute vec3 smoothN; uniform float th; varying float d;
      void main(){ vec4 c = modelViewMatrix * vec4(position, 1.); d = -c.z;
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
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    g = g.index ? g.toNonIndexed() : g;
    _m.compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new V3(sx, sy, sz));
    g.applyMatrix4(_m);
    const P = g.attributes.position.array, N = g.attributes.normal.array, c = new THREE.Color(color), sum = new Map(), keys = [];
    for (let i = 0; i < P.length; i += 3) {
      const k = Math.round(P[i] * 500) + ',' + Math.round(P[i + 1] * 500) + ',' + Math.round(P[i + 2] * 500);
      keys.push(k); let a = sum.get(k); if (!a) sum.set(k, a = [0, 0, 0]);
      a[0] += N[i]; a[1] += N[i + 1]; a[2] += N[i + 2];
    }
    for (let i = 0, j = 0; i < P.length; i += 3, j++) {
      const a = sum.get(keys[j]), l = Math.hypot(a[0], a[1], a[2]) || 1;
      this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]);
      this.c.push(c.r, c.g, c.b); this.s.push(a[0] / l, a[1] / l, a[2] / l);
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

// ---------- arms ----------
// Each arm hangs down from the shoulder. `side` is 1 for left (+x) and -1 for right (-x).
function humanArm(mat, side) {
  const up = new Builder().sph(.115, COL.jacket).cyl(.1, .115, .27, COL.jacket, 0, -.14, 0);
  const lo = new Builder().cyl(.115, .125, .2, COL.jacket, 0, -.1, 0).cyl(.13, .13, .05, COL.jacketDark, 0, -.2, 0)
    .sph(.085, COL.skin, 0, -.3, 0, 0, 0, 0, 1, 1.05, 1).sph(.035, COL.skin, side * -.06, -.28, .05);
  const arm = joint(null, 0, 0, 0, up.mesh(mat)), fore = joint(arm, 0, -.29, 0, lo.mesh(mat));
  return { arm, fore, tip: joint(fore, 0, -.34, 0) };
}
function breakerArm(mat, side, k) { // the Loader's own arm: blocky, like construction machinery
  const up = new Builder().rb(.8, .74, .82, .12, COL.orange, side * .06, .02, 0).rb(.3, .5, .86, .06, COL.orangeDark, side * .36, .02, 0)
    .cyl(.2, .2, .62, COL.dark, 0, -.5, 0).cyl(.09, .09, .6, COL.steel, side * -.2, -.52, .16).cyl(.26, .26, .62, COL.black, 0, -.84, 0, 0, 0, Math.PI / 2);
  const lo = new Builder().rb(.8, .86, .82, .1, COL.orange, 0, -.5, 0).box(.84, .1, .86, COL.black, 0, -.3, 0).box(.84, .1, .86, COL.yellow, 0, -.42, 0)
    .box(.84, .1, .86, COL.black, 0, -.54, 0).cyl(.32, .32, .16, COL.dark, 0, -.98, 0)
    .cyl(.1, .1, .56, COL.steel, side * .42, -.5, 0).rb(.92, .5, .72, .1, COL.dark, 0, -1.28, 0);
  for (let i = -1; i < 2; i++) lo.rb(.27, .36, .5, .07, COL.steel, i * .31, -1.42, .3);
  lo.rb(.24, .44, .3, .07, COL.steel, side * -.5, -1.2, .16);
  const arm = joint(null, 0, 0, 0, up.mesh(mat)), fore = joint(arm, 0, -.84, 0, lo.mesh(mat));
  arm.scale.setScalar(k); return { arm, fore, tip: joint(fore, 0, -1.4, 0) };
}
// The arms the boy wears are the same length as his human arm, with elbow and hand in the same places.
const ELBOW = -.29, HAND = -.34;
function breakerWorn(mat, side) { // the Loader's arm, rebuilt to fit a boy
  const up = new Builder().rb(.25, .22, .25, .06, COL.orange, side * .025, .02, 0).rb(.08, .14, .262, .025, COL.orangeDark, side * .125, .02, 0)
    .cyl(.068, .068, .2, COL.dark, 0, -.16, 0).cyl(.026, .026, .18, COL.steel, side * -.07, -.16, .05).cyl(.08, .08, .19, COL.black, 0, ELBOW, 0, 0, 0, Math.PI / 2);
  const lo = new Builder().rb(.215, .23, .225, .045, COL.orange, 0, -.13, 0).box(.225, .026, .235, COL.black, 0, -.075, 0).box(.225, .026, .235, COL.yellow, 0, -.101, 0).box(.225, .026, .235, COL.black, 0, -.127, 0)
    .cyl(.026, .026, .16, COL.steel, side * .115, -.14, 0).cyl(.075, .075, .05, COL.dark, 0, -.255, 0).rb(.19, .13, .16, .035, COL.dark, 0, -.33, 0);
  for (let i = -1; i < 2; i++) lo.rb(.055, .095, .1, .018, COL.steel, i * .061, -.355, .065);
  lo.rb(.045, .09, .07, .016, COL.steel, side * -.105, -.315, .04);
  const arm = joint(null, 0, 0, 0, up.mesh(mat, inkThin)), fore = joint(arm, 0, ELBOW, 0, lo.mesh(mat, inkThin));
  return { arm, fore, tip: joint(fore, 0, HAND, 0) };
}
function blade(b, from, to, x, y, z, len) { // curved sword: white blade with a teal edge
  const cut = (pts, d, color) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); s.quadraticCurveTo(...pts[1]); s.quadraticCurveTo(...pts[2]); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -d / 2); g.rotateY(-Math.PI / 2); g.rotateX(Math.PI); b.add(g, color, x, y, z, 0, 0, 0, 1, len, len); };
  cut([[-.09, 0], [-.2, .62, .16, 1.12], [.02, .55, .07, 0]], .028, from); cut([[.07, .05], [.02, .55, .16, 1.1], [.07, .55, .11, .05]], .04, to);
}
function swiftArm(mat, side, len) { // slim white plates, with a blade along the outside of the forearm. len: blade length
  len = len || .56;
  const up = new Builder().sph(.125, COL.white, 0, .01, 0, 0, 0, 0, 1.05, .95, 1.1).cone(.06, .2, COL.white, side * .05, .1, -.1, -1.0, 0, side * -.3)
    .cyl(.05, .058, .2, COL.dark, 0, -.16, 0).cyl(.066, .066, .15, COL.teal, 0, ELBOW, 0, 0, 0, Math.PI / 2);
  const lo = new Builder().cyl(.092, .064, .23, COL.white, 0, -.13, 0).box(.05, .13, .07, COL.teal, side * .085, -.12, .01).cyl(.05, .05, .05, COL.dark, 0, -.25, 0)
    .rb(.12, .12, .12, .035, COL.dark, 0, -.32, 0).rb(.115, .06, .07, .02, COL.white, 0, -.34, .05);
  blade(lo, COL.white, COL.teal, side * .118, -.05, .02, len);
  const arm = joint(null, 0, 0, 0, up.mesh(mat, inkThin)), fore = joint(arm, 0, ELBOW, 0, lo.mesh(mat, inkThin));
  return { arm, fore, tip: joint(fore, 0, -.6, .03) };
}

const cable = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), 10, r, 6);
const GLOW = new THREE.MeshBasicMaterial({ color: 0xfffbd0 });
function voltArm(mat, side) { // bare copper coils and cables, with a two-pronged spark gap for a hand
  const up = new Builder().sph(.12, COL.volt, 0, .015, 0, 0, 0, 0, 1.08, .85, 1.08).cyl(.03, .045, .06, COL.white, side * .04, .125, 0).sph(.032, COL.steel, side * .04, .165, 0)
    .cyl(.045, .045, .24, COL.black, 0, -.15, 0).cyl(.07, .07, .17, COL.dark, 0, ELBOW, 0, 0, 0, Math.PI / 2).cyl(.05, .05, .185, COL.volt, 0, ELBOW, 0, 0, 0, Math.PI / 2)
    .add(cable([[side * .05, .02, -.09], [side * .07, -.12, -.15], [side * .03, -.27, -.07]], .017), COL.black);
  const lo = new Builder().cyl(.088, .078, .08, COL.volt, 0, -.065, 0).cyl(.042, .042, .2, COL.black, 0, -.17, 0).cyl(.078, .062, .055, COL.volt, 0, -.25, 0).rb(.11, .05, .09, .02, COL.dark, 0, -.292, 0)
    .add(cable([[side * -.06, -.05, -.05], [side * -.1, -.16, -.08], [side * -.05, -.27, -.04]], .015), COL.red);
  for (let i = 0; i < 3; i++) { up.tor(.06, .02, COL.copper, 0, -.105 - i * .044, 0, Math.PI / 2); lo.tor(.07, .021, COL.copper, 0, -.124 - i * .045, 0, Math.PI / 2); }
  for (const s of [-1, 1]) lo.rb(.032, .1, .042, .01, COL.steel, s * .045, -.345, 0, 0, 0, s * .3).rb(.03, .07, .036, .01, COL.steel, s * .043, -.405, 0, 0, 0, s * -.45);
  const arm = joint(null, 0, 0, 0, up.mesh(mat, inkThin)), fore = joint(arm, 0, ELBOW, 0, lo.mesh(mat, inkThin)), spark = new THREE.Mesh(new THREE.SphereGeometry(.027, 8, 6), GLOW); spark.position.y = -.375; fore.add(spark);
  return { arm, fore, tip: joint(fore, 0, -.38, 0) };
}

const horseshoe = (b, y, k = 1) => { b.rb(.19 * k, .07 * k, .1 * k, .025 * k, COL.red, 0, y, 0); for (const s of [-1, 1]) b.rb(.058 * k, .12 * k, .096 * k, .015 * k, COL.red, s * .066 * k, y - .07 * k, 0).rb(.06 * k, .055 * k, .1 * k, .012 * k, COL.white, s * .066 * k, y - .145 * k, 0); return b; };
function magnetArm(mat, side) { // the Foreman's magnet, rebuilt to fit a boy: a cable drum on the forearm and a horseshoe for a hand
  const up = new Builder().sph(.122, COL.red, 0, .01, 0, 0, 0, 0, 1.06, .9, 1.08).rb(.1, .05, .2, .02, COL.steel, side * .05, .105, 0, 0, 0, side * -.35).cyl(.055, .055, .24, COL.dark, 0, -.15, 0).cyl(.022, .022, .2, COL.steel, side * .07, -.16, .03).cyl(.022, .022, .2, COL.steel, side * -.07, -.16, .03).cyl(.074, .074, .18, COL.black, 0, ELBOW, 0, 0, 0, Math.PI / 2);
  const lo = new Builder().cyl(.105, .105, .1, COL.black, 0, -.1, -.01, 0, 0, Math.PI / 2).tor(.085, .024, COL.steel, .058, -.1, -.01, 0, Math.PI / 2).tor(.085, .024, COL.steel, -.058, -.1, -.01, 0, Math.PI / 2).rb(.13, .11, .13, .03, COL.red, 0, -.2, 0).cyl(.05, .05, .04, COL.steel, 0, -.262, 0);
  horseshoe(lo, -.295); const arm = joint(null, 0, 0, 0, up.mesh(mat, inkThin)), fore = joint(arm, 0, ELBOW, 0, lo.mesh(mat, inkThin));
  return { arm, fore, tip: joint(fore, 0, -.38, 0) };
}

// ---------- legs ----------
// The hip is at the origin, the knee at -.29 and the ground at -.59, whatever he wears.
function humanLeg(mat) {
  return { leg: new Builder().cyl(.095, .1, .24, COL.shorts, 0, -.1, 0).cyl(.06, .055, .12, COL.skin, 0, -.24, 0).mesh(mat),
    shin: new Builder().cyl(.075, .09, .16, COL.boot, 0, -.13, 0).rb(.18, .13, .3, .055, COL.boot, 0, -.21, .045).rb(.19, .05, .32, .02, COL.sole, 0, -.275, .045).mesh(mat) };
}
function breakerLeg(mat, side) { // the Loader's leg, rebuilt to fit a boy
  const up = new Builder().cyl(.095, .1, .14, COL.shorts, 0, -.05, 0).rb(.19, .15, .2, .04, COL.orange, side * .01, -.17, 0).rb(.05, .11, .15, .02, COL.orangeDark, side * .1, -.17, 0).cyl(.07, .07, .19, COL.black, 0, -.275, 0, 0, 0, Math.PI / 2);
  const lo = new Builder().rb(.2, .17, .2, .04, COL.orange, 0, -.11, 0).box(.21, .024, .21, COL.black, 0, -.075, 0).box(.21, .024, .21, COL.yellow, 0, -.099, 0).box(.21, .024, .21, COL.black, 0, -.123, 0)
    .rb(.215, .1, .33, .035, COL.dark, 0, -.225, .045).rb(.2, .085, .1, .03, COL.steel, 0, -.228, .19).rb(.23, .04, .36, .014, COL.black, 0, -.28, .05).cyl(.024, .024, .15, COL.steel, side * .1, -.12, -.06);
  return { leg: up.mesh(mat, inkThin), shin: lo.mesh(mat, inkThin) };
}
const SPRING = new THREE.CatmullRomCurve3([[0, 0], [-.05, -.12], [-.13, -.26], [-.1, -.42], [.05, -.505], [.2, -.5]].map(([z, y]) => new V3(0, y, z)));
const runner = (b, k) => b.add(new THREE.TubeGeometry(SPRING, 14, .032, 6), COL.tealDark, 0, 0, 0, 0, 0, 0, 2 * k, k, k).rb(.13 * k, .035 * k, .16 * k, .012 * k, COL.black, 0, -.535 * k, .13 * k); // springy running blade
function swiftLeg(mat) { // the Courier's running blade, cut down to fit a boy
  return { leg: new Builder().cyl(.095, .1, .14, COL.shorts, 0, -.05, 0).cyl(.045, .045, .2, COL.dark, 0, -.17, 0).rb(.135, .16, .15, .045, COL.white, 0, -.175, .005).cyl(.055, .055, .13, COL.teal, 0, -.285, 0, 0, 0, Math.PI / 2).mesh(mat, inkThin),
    shin: runner(new Builder().rb(.1, .12, .105, .03, COL.white, 0, -.065, -.005), .555).mesh(mat, inkThin) };
}
function wrenchMesh(mat) { // grip at the origin, head along +z
  const b = new Builder().rb(.09, .11, .78, .03, COL.steel, 0, 0, .34).rb(.12, .14, .34, .04, COL.red, 0, 0, .02)
    .tor(.1, .045, COL.steel, 0, 0, -.2, Math.PI / 2, 0, 0);
  b.rb(.12, .3, .2, .04, COL.steel, 0, 0, .8).rb(.12, .12, .26, .03, COL.steel, 0, .13, .95).rb(.12, .12, .26, .03, COL.steel, 0, -.13, .95);
  return b.mesh(mat, inkThin);
}

// ---------- the boy ----------
function faceTex(blink) {
  return canvasTex(512, 384, (c, W, H) => {
    for (const s of [-1, 1]) {
      const x = W / 2 + s * 104, y = 190; c.lineCap = 'round';
      c.strokeStyle = '#2a2440'; c.lineWidth = 15; c.beginPath(); c.moveTo(x - 46, 92 + s * -9); c.quadraticCurveTo(x, 78, x + 46, 92 + s * 9); c.stroke();
      if (blink) { c.lineWidth = 12; c.beginPath(); c.moveTo(x - 44, y + 12); c.quadraticCurveTo(x, y + 36, x + 44, y + 12); c.stroke(); continue; }
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, 46, 62, 0, 0, 7); c.fill();
      const g = c.createLinearGradient(0, y - 55, 0, y + 55); g.addColorStop(0, '#2b1c12'); g.addColorStop(.55, '#a24d16'); g.addColorStop(1, '#ffb04d');
      c.fillStyle = g; c.beginPath(); c.ellipse(x - s * 4, y + 6, 33, 52, 0, 0, 7); c.fill();
      c.fillStyle = '#1c1220'; c.beginPath(); c.ellipse(x - s * 4, y + 4, 14, 24, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x - 14, y - 22, 13, 17, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 13, y + 30, 7, 8, 0, 0, 7); c.fill();
      c.lineWidth = 15; c.beginPath(); c.moveTo(x - 50, y - 26); c.quadraticCurveTo(x, y - 82, x + 50, y - 26); c.stroke();
    }
    c.fillStyle = 'rgba(255,110,90,.35)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(W / 2 + s * 150, 268, 30, 15, 0, 0, 7); c.fill(); }
    c.strokeStyle = '#7a3524'; c.lineWidth = 9; c.beginPath(); c.moveTo(W / 2 - 24, 306); c.quadraticCurveTo(W / 2 + 6, 324, W / 2 + 32, 300); c.stroke();
    c.fillStyle = '#fff'; c.save(); c.translate(W / 2 - 4, 244); c.rotate(-.12); c.fillRect(-32, -10, 64, 20); c.strokeStyle = '#d8b79a'; c.lineWidth = 3; c.strokeRect(-32, -10, 64, 20); c.restore();
  });
}
function makeBoy() {
  const mat = toonMat(), root = new THREE.Group(), hips = joint(root, 0, .64, 0), J = { hips };
  const seat = new Builder().rb(.36, .22, .27, .09, COL.shorts, 0, 0, 0);
  hips.add(seat.mesh(mat));
  J.torso = joint(hips, 0, .06, 0);
  const t = new Builder().rb(.47, .46, .36, .13, COL.jacket, 0, .2, 0).rb(.5, .12, .39, .05, COL.jacketDark, 0, .01, 0)
    .box(.035, .4, .02, COL.cream, 0, .2, .18).rb(.13, .13, .03, .02, COL.jacketDark, .13, .24, .175).rb(.13, .13, .03, .02, COL.jacketDark, -.13, .24, .175)
    .tor(.15, .075, COL.red, 0, .44, .01, Math.PI / 2, 0, 0).rb(.1, .06, .03, .015, COL.yellow, -.13, .34, .18);
  J.torso.add(t.mesh(mat));
  const back = sign('工', .2, .2, null, '#fff7e6'); back.position.set(0, .2, -.186); back.rotation.y = Math.PI; J.torso.add(back);
  J.head = joint(J.torso, 0, .47, 0);
  const h = new Builder().sph(.27, COL.skin, 0, .25, 0, 0, 0, 0, 1, .95, .96).sph(.05, COL.skin, .265, .22, 0).sph(.05, COL.skin, -.265, .22, 0)
    .sph(.285, COL.hair, 0, .3, -.045, 0, 0, 0, 1.02, .96, .98);
  // spiky hair: [x, y, z, tilt x, tilt z, size]
  for (const [x, y, z, rx, rz, s] of [[0, .56, .06, .5, 0, 1], [.13, .54, .04, .3, -.6, 1], [-.13, .54, .04, .3, .6, 1], [.23, .42, -.05, -.3, -1.2, .95], [-.23, .42, -.05, -.3, 1.2, .95],
    [0, .5, -.2, -1.0, 0, 1.15], [.15, .36, -.24, -1.5, -.5, 1], [-.15, .36, -.24, -1.5, .5, 1], [0, .2, -.26, -2.0, 0, .9], [.09, .5, .2, 1.9, -.3, .62], [-.03, .51, .22, 2.1, .2, .7], [-.15, .47, .2, 2.0, .5, .6], [.19, .42, .17, 2.3, -.4, .55]])
    h.cone(.115 * s, .32 * s, COL.hair, x, y, z, rx, 0, rz);
  h.tor(.278, .022, COL.boot, 0, .39, -.02, Math.PI / 2 - .28, 0, 0);
  for (const s of [-1, 1]) h.cyl(.075, .075, .07, COL.steel, s * .09, .455, .2, 1.2, 0, 0).cyl(.055, .055, .08, COL.teal, s * .09, .458, .205, 1.2, 0, 0);
  J.head.add(h.mesh(mat));
  const open = faceTex(false), shut = faceTex(true);
  const face = new THREE.Mesh(new THREE.SphereGeometry(.2735, 20, 14, Math.PI * .22, Math.PI * .56, Math.PI * .34, Math.PI * .42),
    new THREE.MeshToonMaterial({ map: open, transparent: true, gradientMap: ramp }));
  face.position.y = .25; face.scale.set(1, .95, .96); J.head.add(face);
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
  const inHand = wrenchMesh(mat); inHand.position.set(0, 0, .03); inHand.rotation.x = .5; parts.R.human.tip.add(inHand);
  const onBack = wrenchMesh(mat); onBack.position.set(-.2, .0, -.27); onBack.quaternion.setFromUnitVectors(new V3(0, 0, 1), new V3(.62, .78, 0).normalize()); J.torso.add(onBack);
  const B = {
    root, J, mat, parts, spinner: hips, face, open, shut, worn: {},
    wear(side, kind) {
      if (side === 'legs') { for (const k in legs) legs[k].forEach(m => m.visible = k === kind); return; }
      for (const k in ARMS) parts[side][k].arm.visible = k === kind;
      B.worn[side] = kind; J['arm' + side] = parts[side][kind].arm; J['fore' + side] = parts[side][kind].fore; J['tip' + side] = parts[side][kind].tip;
      if (side === 'R') { inHand.visible = !!ARMS[kind].holdsTool; onBack.visible = !ARMS[kind].holdsTool; }
    }
  };
  B.wear('L', 'human'); B.wear('R', 'human'); B.wear('legs', 'humanLegs');
  return B;
}
class Scarf { // two tails that trail behind the boy
  constructor(scene, off, len) {
    this.off = off; this.n = 8; this.gap = len / this.n; this.pts = Array.from({ length: this.n }, () => new V3());
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.n * 6), 3));
    const ix = []; for (let i = 0; i < this.n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: off > 0 ? 0xe5323b : 0xb71f33, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false; scene.add(this.mesh); this.t = off * 9;
  }
  reset(p) { this.pts.forEach(q => q.copy(p)); }
  update(dt, anchor, back) {
    this.t += dt; const P = this.pts, a = this.g.attributes.position.array, side = new V3(back.z, 0, -back.x);
    P[0].copy(anchor).addScaledVector(side, this.off * .08);
    for (let i = 1; i < this.n; i++) {
      const p = P[i], w = Math.sin(this.t * 6 - i * .8) * .5;
      p.x += (back.x * 1.7 + side.x * w) * dt; p.z += (back.z * 1.7 + side.z * w) * dt; p.y += (-1.1 + Math.sin(this.t * 5 - i) * .7) * dt;
      const d = p.clone().sub(P[i - 1]), l = d.length() || 1e-3; p.copy(P[i - 1]).addScaledVector(d, this.gap / l); if (p.y < .06) p.y = .06;
    }
    for (let i = 0; i < this.n; i++) {
      const w = .05 + i * .008, p = P[i];
      a[i * 6] = p.x + side.x * w * .5; a[i * 6 + 1] = p.y + w; a[i * 6 + 2] = p.z + side.z * w * .5;
      a[i * 6 + 3] = p.x - side.x * w * .5; a[i * 6 + 4] = p.y - w; a[i * 6 + 5] = p.z - side.z * w * .5;
    }
    this.g.attributes.position.needsUpdate = true;
  }
}

// ---------- the Loader ----------
function makeLoader(num) {
  const root = new THREE.Group(), mats = { body: toonMat(), armL: toonMat(), armR: toonMat(), leg: toonMat() }, hips = joint(root, 0, 1.12, 0), J = { hips };
  hips.add(new Builder().rb(1.15, .4, .9, .12, COL.dark, 0, 0, 0).cyl(.3, .36, .3, COL.black, 0, .25, 0).mesh(mats.body));
  J.body = joint(hips, 0, .3, 0);
  const b = new Builder().rb(2.0, 1.5, 1.5, .2, COL.loader, 0, .75, 0).rb(2.06, .3, 1.56, .08, COL.loaderDark, 0, .2, 0)
    .rb(1.3, .62, .2, .08, COL.dark, 0, .48, .74).rb(1.62, .34, 1.1, .1, COL.loaderDark, 0, 1.55, -.05)
    .rb(1.2, 1.0, .5, .12, COL.dark, 0, .85, -.86).cyl(.12, .12, .8, COL.steel, .4, 1.7, -.9).cyl(.12, .12, .8, COL.steel, -.4, 1.7, -.9).cyl(.15, .15, .12, COL.black, .4, 2.12, -.9).cyl(.15, .15, .12, COL.black, -.4, 2.12, -.9);
  for (let i = -2; i < 3; i++) b.box(.2, .06, .24, COL.black, i * .25, .48, .77, 0, 0, 0);
  for (const s of [-1, 1]) for (const y of [.35, 1.2]) b.cyl(.06, .06, .08, COL.steel, s * .82, y, .75, Math.PI / 2, 0, 0);
  for (const s of [-1, 1]) b.cyl(.34, .34, .5, COL.black, s * 1.06, 1.12, 0, 0, 0, Math.PI / 2);
  J.body.add(b.mesh(mats.body));
  const l1 = sign('安全第一', 1.15, .3, '#f2e3c2', '#1d7a4a', { border: true }); l1.position.set(0, 1.05, .762); J.body.add(l1);
  const l2 = sign(num, .62, .5, null, '#fff7e6'); l2.position.set(0, 1.0, -1.115); l2.rotation.y = Math.PI; J.body.add(l2);
  J.head = joint(J.body, 0, 1.72, .22);
  J.head.add(new Builder().rb(.92, .5, .72, .16, COL.loader, 0, .2, 0).rb(.78, .26, .12, .06, COL.black, 0, .2, .35).cyl(.03, .03, .4, COL.steel, .34, .6, -.1).sph(.07, COL.red, .34, .82, -.1).mesh(mats.body));
  const eye = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe08a })); eye.position.set(0, .2, .4); eye.scale.z = .5; J.head.add(eye);
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    J['leg' + n] = joint(hips, s * .48, -.05, 0, new Builder().cyl(.2, .2, .5, COL.dark, 0, -.25, 0).rb(.5, .5, .56, .1, COL.orangeDark, 0, -.52, 0).mesh(mats.leg));
    J['shin' + n] = joint(J['leg' + n], 0, -.55, 0, new Builder().cyl(.16, .2, .34, COL.black, 0, -.2, 0).rb(.66, .26, .95, .1, COL.orange, 0, -.4, .08).rb(.6, .2, .24, .08, COL.steel, 0, -.41, .5).mesh(mats.leg));
    const a = breakerArm(mats['arm' + n], s, 1); a.arm.position.set(s * 1.5, 1.14, 0); J.body.add(a.arm);
    J['arm' + n] = a.arm; J['fore' + n] = a.fore; J['tip' + n] = a.tip;
  }
  J.core = joint(J.body, 0, .7, .4);
  return { root, J, mats, eye };
}

function makeCourier(num) { // slim delivery robot on running blades, with a parcel box on its back
  const root = new THREE.Group(), mats = { body: toonMat(), armL: toonMat(), armR: toonMat(), leg: toonMat() }, hips = joint(root, 0, 1.0, 0), J = { hips };
  hips.add(new Builder().rb(.34, .2, .28, .08, COL.dark).rb(.17, .24, .33, .05, COL.white, 0, -.02, 0).cyl(.1, .12, .24, COL.black, 0, .16, 0).mesh(mats.body, inkThin));
  J.body = joint(hips, 0, .22, 0);
  const b = new Builder().cyl(.35, .16, .5, COL.white, 0, .3, 0, 0, 0, 0, 1, 1, .7).rb(.62, .16, .4, .07, COL.white, 0, .52, 0).cyl(.13, .15, .12, COL.black, 0, .64, 0)
    .rb(.2, .2, .1, .04, COL.teal, 0, .4, .2, -.25).rb(.07, .3, .06, .02, COL.black, 0, .2, .17, -.35);
  for (const s of [-1, 1]) b.rb(.06, .46, .08, .02, COL.tealDark, s * .2, .36, .2, -.2, 0, s * -.12).sph(.1, COL.black, s * .38, .5, 0);
  J.body.add(b.mesh(mats.body, inkThin));
  J.box = joint(J.body, 0, .36, -.44); // the parcel box
  J.box.add(new Builder().rb(.72, .66, .46, .06, COL.teal, 0, 0, 0).rb(.76, .12, .5, .04, COL.tealDark, 0, .31, 0).rb(.74, .07, .48, .02, COL.white, 0, -.2, 0).mesh(mats.body, inkThin));
  const l1 = sign('速達', .44, .24, '#e5323b', '#fff7e6', { border: true }); l1.position.set(0, .06, -.236); l1.rotation.y = Math.PI; J.box.add(l1);
  for (const s of [-1, 1]) { const l = sign(num, .26, .2, null, '#fff7e6'); l.position.set(s * .366, .05, 0); l.rotation.y = s * Math.PI / 2; J.box.add(l); }
  J.head = joint(J.body, 0, .7, .02);
  const h = new Builder().sph(.25, COL.white, 0, .18, -.02, 0, 0, 0, .92, .96, 1.12).sph(.22, COL.black, 0, .15, .075, 0, 0, 0, .93, .62, .98).rb(.05, .07, .36, .02, COL.teal, 0, .41, -.05, -.12);
  for (const s of [-1, 1]) h.cyl(.075, .075, .05, COL.tealDark, s * .235, .16, -.02, 0, 0, Math.PI / 2).cone(.05, .46, COL.teal, s * .25, .33, -.17, -.85, 0, s * -.12);
  J.head.add(h.mesh(mats.body, inkThin));
  const eye = new THREE.Mesh(new THREE.BoxGeometry(.27, .045, .05), new THREE.MeshBasicMaterial({ color: 0x8ffff0 })); eye.position.set(0, .16, .275); J.head.add(eye);
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    J['leg' + n] = joint(hips, s * .16, -.05, 0, new Builder().cyl(.05, .05, .4, COL.dark, 0, -.2, 0).rb(.17, .32, .21, .06, COL.white, 0, -.17, .01).cyl(.068, .068, .16, COL.teal, 0, -.42, 0, 0, 0, Math.PI / 2).mesh(mats.leg, inkThin));
    J['shin' + n] = joint(J['leg' + n], 0, -.42, 0, runner(new Builder().rb(.12, .2, .12, .035, COL.white, 0, -.1, -.01), 1).mesh(mats.leg, inkThin));
    const a = swiftArm(mats['arm' + n], s, .9); a.arm.position.set(s * .43, .5, 0); a.arm.scale.setScalar(1.3); J.body.add(a.arm);
    J['arm' + n] = a.arm; J['fore' + n] = a.fore; J['tip' + n] = a.tip;
  }
  J.core = joint(J.body, 0, .35, .1);
  return { root, J, mats, eye };
}

function makeWelder(num) { // a squat transformer on rubber tracks, with a welding mask for a face
  const root = new THREE.Group(), mats = { body: toonMat(), armL: toonMat(), armR: toonMat() }, hips = joint(root, 0, .66, 0), J = { hips };
  hips.add(new Builder().rb(.86, .24, .95, .08, COL.dark, 0, -.12, 0).cyl(.34, .38, .2, COL.black, 0, .06, 0).mesh(mats.body));
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const t = new Builder().rb(.34, .52, 1.4, .25, COL.black, 0, .27, 0).rb(.4, .1, 1.0, .04, COL.volt, 0, .55, 0).rb(.36, .08, .3, .03, COL.volt, 0, .47, .6, .75, 0, 0).rb(.36, .08, .3, .03, COL.volt, 0, .47, -.6, -.75, 0, 0);
    for (let i = -2; i < 3; i++) t.box(.37, .05, .09, COL.dark, 0, .02, i * .23); for (const z of [-.7, .7]) for (const y of [.2, .34]) t.box(.37, .08, .05, COL.dark, 0, y, z);
    J['track' + n] = joint(root, s * .58, 0, 0, t.mesh(mats.body));
    for (const [m, z] of [['F', .38], ['B', -.38]]) J['wheel' + n + m] = joint(J['track' + n], s * .16, .27, z, new Builder().cyl(.19, .19, .08, COL.steel, 0, 0, 0, 0, 0, Math.PI / 2).box(.1, .32, .07, COL.dark, 0, 0, 0).box(.1, .07, .32, COL.dark, 0, 0, 0).mesh(mats.body, inkThin));
  }
  J.body = joint(hips, 0, .16, 0);
  const b = new Builder().cyl(.47, .54, .86, COL.volt, 0, .45, 0).cyl(.56, .58, .1, COL.black, 0, .06, 0).cyl(.5, .5, .07, COL.black, 0, .86, 0).cyl(.3, .42, .14, COL.dark, 0, .95, 0)
    .rb(.56, .4, .16, .05, COL.dark, 0, .62, .44).rb(.2, .12, .05, .02, COL.cream, .14, .52, .52).cyl(.04, .04, .05, COL.red, -.16, .52, .53, Math.PI / 2, 0, 0);
  for (let i = 0; i < 3; i++) b.tor(.545 - i * .008, .042, COL.copper, 0, .17 + i * .095, 0, Math.PI / 2);
  for (const s of [-1, 1]) { b.cyl(.19, .19, .36, COL.black, s * .56, .72, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 3; i++) b.cyl(.075 - i * .012, .085 - i * .012, .07, COL.white, s * .34, .96 + i * .075, -.16); b.sph(.075, COL.steel, s * .34, 1.2, -.16); } // two insulators, like the ones on a power pole
  J.body.add(b.mesh(mats.body));
  const l1 = sign('高電圧', .46, .17, '#ffdf3d', '#1c1a2b', { border: true }); l1.position.set(0, .73, .523); J.body.add(l1);
  J.tank = joint(J.body, 0, .5, -.6); // two gas bottles
  const g = new Builder().rb(.74, .1, .34, .03, COL.black, 0, .1, .03).rb(.74, .1, .34, .03, COL.black, 0, -.22, .03);
  for (const [s, c] of [[-1, COL.red], [1, COL.loader]]) g.cyl(.155, .155, .72, c, s * .18, -.04, 0).sph(.155, c, s * .18, .32, 0).cyl(.05, .05, .1, COL.steel, s * .18, .5, 0).add(cable([[s * .18, .52, 0], [s * .34, .6, .16], [s * .42, .42, .4]], .03), COL.black);
  J.tank.add(g.mesh(mats.body)); const l2 = sign(num, .26, .2, null, '#fff7e6'); l2.position.set(-.18, -.06, -.162); l2.rotation.y = Math.PI; J.tank.add(l2);
  J.head = joint(J.body, 0, 1.02, .05);
  const h = new Builder().sph(.24, COL.black, 0, .2, -.05).rb(.56, .5, .3, .13, COL.dark, 0, .22, .12, -.08).rb(.42, .22, .08, .04, COL.black, 0, .27, .265, -.08).rb(.3, .14, .2, .06, COL.dark, 0, -.01, .16, -.3).rb(.12, .06, .34, .02, COL.volt, 0, .49, .06, -.1);
  for (const s of [-1, 1]) h.cyl(.085, .085, .07, COL.volt, s * .29, .24, .02, 0, 0, Math.PI / 2).box(.03, .16, .02, COL.steel, s * .09, .04, .285, -.3);
  J.head.add(h.mesh(mats.body, inkThin));
  const eye = new THREE.Mesh(new THREE.BoxGeometry(.32, .11, .05), new THREE.MeshBasicMaterial({ color: 0xfff38a })); eye.position.set(0, .275, .295); eye.rotation.x = -.08; J.head.add(eye);
  for (const [n, s] of [['L', 1], ['R', -1]]) { const a = voltArm(mats['arm' + n], s); a.arm.position.set(s * .82, .74, 0); a.arm.scale.setScalar(1.8); J.body.add(a.arm); J['arm' + n] = a.arm; J['fore' + n] = a.fore; J['tip' + n] = a.tip; }
  J.core = joint(J.body, 0, .5, .35);
  return { root, J, mats, eye };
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
