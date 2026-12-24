// Wrenchling prototype: sparks, impact flashes, manga sound words and synthesised audio.
'use strict';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

class Swarm { // many small tumbling pieces drawn in one go
  constructor(scene, geo, mat, n, shrink) {
    this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.n = n; this.i = 0; this.shrink = shrink;
    this.a = Array.from({ length: n }, () => ({ life: 0, max: 1, p: new V3(), v: new V3(), r: new V3(), s: 1, g: 0, home: false, floor: 0 }));
    const c = new THREE.Color(1, 1, 1); for (let i = 0; i < n; i++) this.m.setColorAt(i, c);
    this.o = new THREE.Object3D(); scene.add(this.m); this.update(0);
  }
  add(p, v, color, size, life, g = 14, home = false) {
    const i = this.i; this.i = (i + 1) % this.n; const q = this.a[i];
    q.p.copy(p); q.v.copy(v); q.life = q.max = life; q.s = size; q.g = g; q.home = home; q.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    this.m.setColorAt(i, _c.set(color)); this.m.instanceColor.needsUpdate = true;
  }
  update(dt, hero, got) {
    this.a.forEach((q, i) => {
      const o = this.o;
      if (q.life <= 0) o.scale.setScalar(0);
      else {
        q.life -= dt; q.v.y -= q.g * dt;
        if (q.home && hero && q.max - q.life > .7) {
          const d = _v.copy(hero).sub(q.p); const l = d.length();
          if (l < .5) { q.life = 0; got && got(); } else q.v.lerp(d.multiplyScalar(13 / l), Math.min(1, dt * 7));
        }
        q.p.addScaledVector(q.v, dt);
        if (q.p.y < q.s * .5 && q.g > 0) { q.p.y = q.s * .5; q.v.y *= -.42; q.v.x *= .7; q.v.z *= .7; }
        o.position.copy(q.p); o.rotation.set(q.r.x + q.life * 9, q.r.y + q.life * 7, q.r.z);
        const u = q.life / q.max; o.scale.setScalar(Math.max(0, q.s * (this.shrink ? Math.sin(Math.min(1, u * 1.05) * Math.PI * .5) * (1.6 - u * .6) : Math.min(1, u * 3))));
      }
      o.updateMatrix(); this.m.setMatrixAt(i, o.matrix);
    });
    this.m.instanceMatrix.needsUpdate = true;
  }
}
const _c = new THREE.Color(), _v = new V3();

class Arcs { // jagged lightning: up to n bolts drawn in one go, each an ink edge, a yellow body and a white core
  constructor(scene, n = 20, k = 9) {
    this.k = k; this.wide = [1, .62, .26]; this.a = Array.from({ length: n }, () => ({ t: 0, life: 0, on: false, a: new V3(), b: new V3(), o: new Float32Array(k * 2 + 2) })); this.i = 0;
    const row = (k + 1) * 2, verts = n * 3 * row, col = new Float32Array(verts * 3), ix = []; this.pos = new Float32Array(verts * 3);
    for (let b = 0; b < n; b++) for (let l = 0; l < 3; l++) { const v0 = (b * 3 + l) * row; _c.set([0x1c1a2b, 0xffe14d, 0xffffff][l]); for (let v = 0; v < row; v++) _c.toArray(col, (v0 + v) * 3); for (let s = 0; s < k; s++) { const a = v0 + s * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', this.at = new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(ix);
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 8; scene.add(this.m);
  }
  add(a, b, w, life, amp) { const q = this.a[this.i]; this.i = (this.i + 1) % this.a.length; q.a.copy(a); q.b.copy(b); q.t = 0; q.life = life; q.w = w; q.amp = amp ?? .06 + a.distanceTo(b) * .07; q.tick = 0; q.on = true; }
  update(dt, eye) {
    let live = false, dirty = false; const { k, pos } = this, row = (k + 1) * 6;
    this.a.forEach((q, b) => {
      if (!q.on) return; const at = b * 3 * row; dirty = true; q.t += dt; if (q.t >= q.life) { q.on = false; pos.fill(0, at, at + 3 * row); return; }
      live = true; q.tick -= dt; if (q.tick <= 0) { q.tick = .045; for (let i = 2; i < k * 2; i++) q.o[i] = Math.random() * 2 - 1; } // a new zigzag about 20 times a second
      const d = _d.copy(q.b).sub(q.a), s = _s.copy(eye).sub(q.a).cross(d).normalize(), u2 = _u.copy(d).cross(s).normalize(), w = q.w * (1 - Math.pow(q.t / q.life, 3));
      for (let i = 0; i <= k; i++) {
        const u = i / k, e = q.amp * Math.sin(Math.PI * Math.min(1, u * 1.6 + .12)), o1 = q.o[i * 2] * e, o2 = q.o[i * 2 + 1] * e, x = q.a.x + d.x * u + s.x * o1 + u2.x * o2, y = Math.max(.05, q.a.y + d.y * u + s.y * o1 + u2.y * o2), z = q.a.z + d.z * u + s.z * o1 + u2.z * o2, h = w * (1 - u * .45);
        for (let l = 0; l < 3; l++) { const p = at + l * row + i * 6, r = h * this.wide[l]; pos[p] = x + s.x * r; pos[p + 1] = y + s.y * r; pos[p + 2] = z + s.z * r; pos[p + 3] = x - s.x * r; pos[p + 4] = y - s.y * r; pos[p + 5] = z - s.z * r; }
      }
    });
    this.m.visible = live; if (dirty) this.at.needsUpdate = true;
  }
}
const _d = new V3(), _s = new V3(), _u = new V3();

class FX {
  constructor(scene, layer) {
    this.scene = scene; this.live = []; this.shake = 0; this.layer = layer;
    this.bits = new Swarm(scene, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 150, false);
    this.dust = new Swarm(scene, new THREE.IcosahedronGeometry(.5, 1), new THREE.MeshToonMaterial({ gradientMap: ramp }), 60, true); this.arcs = new Arcs(scene);
    const burst = (n, inner, cols) => canvasTex(256, 256, c => {
      cols.forEach(([col, k]) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = 124 * k * (i % 2 ? inner : .72 + .28 * Math.abs(Math.sin(i * 12.9))); c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.fill(); });
    });
    this.tex = {
      hit: burst(9, .42, [['#1c1a2b', 1], ['#ffc928', .9], ['#fffdf0', .62]]),
      heavy: burst(13, .5, [['#1c1a2b', 1], ['#ff5a1f', .93], ['#ffd23c', .72], ['#fffdf0', .5]]),
      cut: burst(4, .16, [['#0d8f88', 1], ['#5ff0df', .9], ['#ffffff', .66]]),
      volt: burst(7, .3, [['#1c1a2b', 1], ['#ffe14d', .88], ['#ffffff', .6]]),
      hurt: burst(8, .45, [['#1c1a2b', 1], ['#e5323b', .92], ['#ffd9d0', .5]])
    };
    this.words = Array.from({ length: 9 }, () => { const e = document.createElement('b'); layer.append(e); return e; }); this.wi = 0;
  }
  star(p, kind, size) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex[kind], depthTest: false, rotation: Math.random() * 6 })); s.position.copy(p); s.renderOrder = 9;
    this.play(s, .16, (o, u) => o.scale.setScalar(size * (.55 + .6 * Math.sqrt(u)) * (u > .7 ? (1 - u) / .3 : 1)));
  }
  play(o, life, step) { this.scene.add(o); step(o, 0); this.live.push({ o, life, t: 0, step }); }
  ring(p, r, color, life = .4) {
    const m = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, .07, p.z);
    this.play(m, life, (o, u) => { o.scale.setScalar(r * (1 - Math.pow(1 - u, 3)) + .01); o.material.opacity = 1 - u; });
  }
  slash(p, yaw, tilt, color, r = 1.7, life = .13) { // sweeping blade trail
    const g = new THREE.Group(); g.position.copy(p); g.rotation.set(0, yaw, tilt, 'YXZ');
    const m = new THREE.Mesh(ARC, new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.PI / 2; g.add(m);
    this.play(g, life, (o, u) => { o.scale.setScalar(r * (.8 + .3 * u)); m.material.opacity = 1 - u * u; m.scale.set(1, 1 - u * .5, 1); });
  }
  arc(a, b, w = .07, life = .15, amp) { this.arcs.add(a, b, w, life, amp); }
  crackle(p, r, w = .03) { this.arcs.add(p, _v.set(p.x + (Math.random() - .5) * r * 2, p.y + (Math.random() - .5) * r * 2, p.z + (Math.random() - .5) * r * 2), w, .1); } // one small spark around a point
  shockwave(x, z, r, from) { // lightning running out over the ground in every direction
    const n = 9, t = Math.random() * 6; for (let i = 0; i < n; i++) { const a = t + i / n * Math.PI * 2, k = r * (.82 + Math.random() * .2); this.arcs.add(_a.set(x + Math.cos(a) * .3, .12, z + Math.sin(a) * .3), _b.set(x + Math.cos(a) * k, .1, z + Math.sin(a) * k), .13, .3 + Math.random() * .16, .3); }
    for (const f of from || []) this.arcs.add(f, _b.set(f.x, .06, f.z), .12, .3); this.ring(_a.set(x, 0, z), r * 1.12, 0xfff38a, .4);
  }
  sparks(p, n, color, sp = 6) { for (let i = 0; i < n; i++) this.bits.add(p, _v.set(Math.random() - .5, Math.random() * .8, Math.random() - .5).multiplyScalar(sp * 2 * (.4 + Math.random())), Array.isArray(color) ? color[i % color.length] : color, .05 + Math.random() * .07, .3 + Math.random() * .4); }
  puff(p, n, r, sp = 3) { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random(); this.dust.add(_v.set(p.x + Math.cos(a) * r, .2, p.z + Math.sin(a) * r).clone(), new V3(Math.cos(a) * sp, .8 + Math.random(), Math.sin(a) * sp), 0xf5dcc0, .35 + Math.random() * .4, .45 + Math.random() * .25, 0); } }
  hookshot(from, to) { // the magnet hand on its cable, out and back
    if (!this.cable) { const g = new THREE.CylinderGeometry(.022, .022, 1, 5); g.translate(0, .5, 0); g.rotateX(Math.PI / 2); this.cable = [new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x1c1a2b })), new THREE.Mesh(horseshoe(new Builder(), .1, 1.7).geo(), new THREE.MeshBasicMaterial({ vertexColors: true }))]; }
    const [line, head] = this.cable, end = to.clone(), a = new V3(), b = new V3(), o = new THREE.Group(); o.add(line, head);
    this.play(o, .3, (_, u) => { from.getWorldPosition(a); b.copy(a).lerp(end, u < .3 ? u / .3 : 1 - (u - .3) / .7); line.position.copy(a); line.lookAt(b); line.scale.z = Math.max(.01, a.distanceTo(b)); head.position.copy(b); head.quaternion.setFromUnitVectors(_a.set(0, -1, 0), _b.copy(end).sub(a).normalize()); });
  }
  steam(p) { this.dust.add(_v.set(p.x + (Math.random() - .5) * .7, p.y + .3, p.z + (Math.random() - .5) * .7).clone(), new V3((Math.random() - .5) * .8, 2.4 + Math.random(), (Math.random() - .5) * .8), 0xffffff, .2 + Math.random() * .22, .5 + Math.random() * .3, 0); }
  scrap(p, n) { for (let i = 0; i < n; i++) this.bits.add(p, _v.set(Math.random() - .5, .7 + Math.random() * .6, Math.random() - .5).multiplyScalar(8), [0xffc928, 0xff7f1f, 0xa9b4c0][i % 3], .16, 5, 16, true); }
  word(text, x, y, color, size = 1) { // manga sound word, so every sound is also seen
    const e = this.words[this.wi++ % this.words.length]; e.textContent = text; e.className = '';
    const W = this.layer.clientWidth, H = this.layer.clientHeight; x = Math.max(50, Math.min(W - 60, x + (Math.random() - .5) * 60)); y = Math.max(70, Math.min(H - 120, y - 40 - Math.random() * 30));
    e.style.cssText = `left:${x}px;top:${y}px;color:${color};font-size:${Math.round(30 * size)}px;--r:${(Math.random() * 24 - 14).toFixed(0)}deg`;
    void e.offsetWidth; e.className = 'go';
  }
  kick(a) { if (!REDUCED) this.shake = Math.max(this.shake, a); }
  update(dt, hero, got) {
    this.bits.update(dt, hero, got); this.dust.update(dt); this.arcs.update(dt, camera.position);
    this.live = this.live.filter(f => { f.t += dt; const u = f.t / f.life; if (u >= 1) { this.scene.remove(f.o); f.o.traverse(m => m.material && m.material.dispose()); return false; } f.step(f.o, u); return true; });
  }
}
const _a = new V3(), _b = new V3();
const RING = new THREE.RingGeometry(.8, 1, 40), ARC = new THREE.RingGeometry(.45, 1, 24, 1, -1.25, 2.5);

// ---------- sound, made in code ----------
const Snd = {
  on: true, ctx: null,
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    try {
      const A = window.AudioContext || window.webkitAudioContext; this.ctx = new A(); const c = this.ctx;
      this.out = c.createGain(); this.out.gain.value = this.on ? .55 : 0; const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
      const b = this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.next = c.currentTime + .1; this.step = 0;
    } catch (e) { this.ctx = null; }
  },
  mute(m) { this.on = !m; if (this.ctx) this.out.gain.value = m ? 0 : .55; },
  noise(t, dur, f, q, vol, type = 'bandpass', to) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur); fl.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t, Math.random() * .5); s.stop(t + dur);
  },
  tone(t, dur, f, to, vol, type = 'sine') {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur);
  },
  play(n, k = 1) { // k: higher or lower
    if (!this.ctx || !this.on) return; const t = this.ctx.currentTime;
    ({
      swing: () => this.noise(t, .16, 700, 1.2, .25, 'bandpass', 1900),
      cutair: () => this.noise(t, .1, 2600, 2, .22, 'bandpass', 6500),
      punch: () => { this.noise(t, .08, 900, .8, .5); this.tone(t, .1, 190, 70, .5); },
      clang: () => { this.noise(t, .05, 3200, .6, .4); for (const f of [523, 1187, 1911]) this.tone(t, .24, f * (.97 + Math.random() * .06), 0, .11, 'triangle'); this.tone(t, .1, 160, 60, .5); },
      cut: () => { this.noise(t, .09, 5200, 1.4, .4, 'bandpass', 2400); this.tone(t, .09, 2300, 1500, .1, 'triangle'); },
      boom: () => { this.tone(t, .5, 120, 30, 1); this.noise(t, .4, 900, .4, .8, 'lowpass', 90); for (const f of [220, 347]) this.tone(t, .3, f, 0, .12, 'square'); },
      buzz: () => this.tone(t, .07, 95, 150, .1, 'sawtooth'),
      zap: () => { this.noise(t, .07, 5200, .8, .32, 'highpass'); this.tone(t, .08, 1500, 260, .13, 'square'); this.tone(t, .1, 120, 90, .16, 'sawtooth'); },
      shock: () => { this.noise(t, .4, 3800, .6, .5, 'bandpass', 1100); for (const f of [98, 103.500]) this.tone(t, .42, f, f * .7, .24, 'sawtooth'); this.tone(t, .2, 2100, 160, .16, 'square'); },
      step: () => { this.tone(t, .22, 82, 34, .5); this.noise(t, .08, 420, .7, .25, 'lowpass'); },
      hum: () => { this.tone(t, .3, 62, 88, .2, 'sawtooth'); this.tone(t, .3, 124, 176, .1, 'square'); },
      horn: () => { for (const f of [87.3, 110, 130.8]) { this.tone(t, 1.3, f, f * .94, .22, 'sawtooth'); this.tone(t, 1.3, f * 2, f * 1.88, .06, 'square'); } this.noise(t, .9, 300, .5, .2, 'lowpass'); },
      charge: () => this.tone(t, .8, 90, 420, .14, 'sawtooth'),
      full: () => { this.tone(t, .12, 880, 0, .2, 'square'); this.tone(t + .07, .16, 1320, 0, .2, 'square'); },
      warn: () => { this.tone(t, .13, 440, 0, .13, 'square'); this.tone(t + .16, .13, 440, 0, .13, 'square'); },
      dodge: () => this.noise(t, .22, 500, .7, .4, 'bandpass', 1600),
      hurt: () => { this.tone(t, .22, 260, 80, .5, 'sawtooth'); this.noise(t, .15, 500, .6, .6); },
      loose: () => { for (let i = 0; i < 4; i++) this.noise(t + i * .07, .05, 4200, 3, .4); this.tone(t, .35, 700, 1400, .12, 'square'); },
      creak: () => this.tone(t, .5, 140, 260, .25, 'sawtooth'),
      snap: () => { this.noise(t, .3, 2400, .5, 1, 'bandpass', 500); this.tone(t, .35, 330, 50, .8, 'square'); for (const f of [784, 988, 1175, 1568]) this.tone(t + .12, .6, f, 0, .09, 'triangle'); },
      fit: () => { this.noise(t, .04, 3500, 2, .5); this.tone(t, .06, 1500, 700, .3, 'square'); this.tone(t + .05, .16, 240, 120, .4); },
      pick: () => this.tone(t, .08, 1300 + Math.random() * 500, 0, .08, 'triangle'),
      win: () => [523, 659, 784, 1047].forEach((f, i) => this.tone(t + i * .1, .4, f, 0, .16, 'triangle')),
      lose: () => [392, 330, 262].forEach((f, i) => this.tone(t + i * .18, .5, f, 0, .16, 'triangle')),
      ping: () => { this.tone(t, .1, 1568 * k, 0, .13, 'sine'); this.tone(t + .06, .3, 2349 * k, 2300 * k, .1, 'sine'); },
      tap: () => this.tone(t, .05, 900, 0, .1, 'square')
    })[n]?.();
  },
  music(live, boss) { // taiko and plucked strings on a Japanese hirajoshi scale
    const c = this.ctx; if (!c || !this.on || c.state !== 'running') return; const beat = boss ? .132 : .148;
    if (this.next < c.currentTime) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .25) {
      const s = this.step++ % 64, t = this.next, k = s % 16; this.next += beat;
      if (live) {
        if ([0, 3, 6, 10, 12].includes(k)) { this.tone(t, .26, 105, 42, k ? .3 : .5); this.noise(t, .05, 700, .6, .12); }
        if (k % 4 === 2) this.noise(t, .03, 7000, 1, .07);
        if (boss && (k === 8 || k === 14)) { this.tone(t, .4, 70, 30, .5); this.noise(t, .12, 300, .5, .2, 'lowpass'); }
        if (k % 2 === 0) this.tone(t, .13, (boss ? [55, 55, 58.27, 51.9] : [73.4, 73.4, 87.3, 65.4])[s >> 4] * (k % 8 === 6 ? 1.5 : 1), 0, .13, 'sawtooth');
      }
      const mel = live && boss ? '5.5.6.5.4...3.4.' + '3.3.4.3.0.......' + '5.5.6.7.6...5.4.' + '3...4...0.0.0...' : live ? '0..3..4.2...4..3' + '5..4..3.2.0.....' + '0..3..4.5...7..5' + '4.3.2.3.0.......' : '0.......3.......' + '4...2...........' + '5.......4...3...' + '2...............';
      const m = mel[s]; if (m !== '.') { const st = [0, 2, 3, 7, 8, 12, 14, 15][+m], f = 293.7 * Math.pow(2, st / 12); this.tone(t, .42, f, 0, live ? .07 : .06, 'triangle'); this.tone(t, .14, f * 2, 0, .03, 'square'); }
    }
  }
};
