// Start-up and the main loop.
'use strict';
// ---------- loop ----------
function resize() { const e = $('game'); ui = screenScale(); e.style.cssText = ui > 1 ? `right:auto;bottom:auto;width:${innerWidth / ui}px;height:${innerHeight / ui}px;transform:scale(${ui});transform-origin:0 0` : ''; W = e.clientWidth || 1; H = e.clientHeight || 1; R3.setPixelRatio(G.pr * ui); R3.setSize(W, H, false); camera.aspect = W / H; G.view = null; camera.updateProjectionMatrix(); if (G.mode === 'bench') measureStage(); if (G.mode === 'title' || G.mode === 'bench') updateCamera(0, true); }
const neck = out => { boy.J.head.getWorldPosition(out); out.x -= Math.sin(P.yaw) * .17; out.z -= Math.cos(P.yaw) * .17; out.y -= .02; return out; };
function step(real) {
  mouseUpdate(Math.min(real, .05)); let dt = Math.min(real, .05); if (G.mode === 'pause') return;
  if (G.stop > 0) { G.stop -= dt; dt = 0; } else if (G.slowT > 0) { G.slowT -= dt; dt *= G.slow; }
  G.time += dt;
  if (dt > 0) {
    if (G.mode === 'title') { applyPose(POSE.hero, 8, dt); boy.root.position.copy(P.p); boy.root.rotation.y = P.yaw; const r = G.robots[0]; if (r) { r.J.body.rotation.x = Math.sin(G.time * 1.5) * .02; r.J.head.rotation.y = Math.sin(G.time * .6) * .25; } }
    else if (G.mode === 'bench') { boy.root.position.copy(P.p); const S = SLOTS[G.slot]; G.turn = damp(G.turn, S.turn, 6, dt); boy.root.rotation.y = P.yaw + G.turn + Math.sin(G.time * .6) * .06; boy.spinner.rotation.set(0, 0, 0); applyPose(POSE[S.look], 8, dt); }
    else if (G.mode !== 'done') { if (G.yard) yardUpdate(dt); for (const r of G.robots) r.update(dt); updateBoy(dt); updateFly(dt); }
    world.sea.offset.y += dt * .012; world.life.update(G.time); if (G.yard) Y.built.life.update(G.time); fx.update(dt, t1.set(P.p.x, .9, P.p.z), () => { G.scrap++; Snd.play('pick'); });
    boy.root.updateMatrixWorld(true); neck(t1); t2.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); if (G.mode === 'title' || G.mode === 'bench') t2.set(.75, 0, -.3); scarves.forEach(s => s.update(dt, t1, t2));
  }
  if (G.mode === 'won') { G.endT += real; if (G.endT > .5 && !G.cheer) { G.cheer = true; banner(new Set(G.robots.map(r => r.type)).size > 1 ? 'Robots down' : G.robots.length > 1 ? G.robots[0].d.plural + ' down' : G.robots[0].d.name + ' down'); } if (G.endT > 2.7) { G.cheer = false; win(); } }
  if (G.mode === 'ko') { G.endT += real; if (G.endT > 1.5) { G.mode = 'down'; $('tip').textContent = TIPS[(G.tipN = (G.tipN || 0) + 1) % TIPS.length]; only('down'); } }
  updateCamera(Math.min(real, .05)); if (dt > 0 && ['fight', 'won', 'ko'].includes(G.mode)) updateSenses(dt); if (G.yard) seeThrough(Math.min(real, .05)); if (G.mode === 'bench') updateWires(); if (!$('hud').hidden) updateHud(Math.min(real, .05)); if (G.yard) Snd.music(G.mode === 'fight' && Y.hot, !!Y.live.boss); else Snd.music(G.mode === 'fight', !!G.robots[0]?.d.giant);
}
let last = 0, slowN = 0, frames = 0;
function loop(now) {
  if (G.auto) requestAnimationFrame(loop); const ms = now - last; last = now; step(ms / 1000 || 0); R3.render(scene, camera);
  if (ms > 0 && ms < 200 && G.mode === 'fight') { frames++; slowN += ms; if (frames === 80) { const avg = slowN / frames; frames = slowN = 0; if (avg > 25) { const least = touch ? 1 : .6; if (G.pr > least + .01) { G.pr = Math.max(least, G.pr * .78); resize(); } /* a big monitor can have more dots than a small laptop can fill */ else if (R3.shadowMap.enabled && avg > 30) { R3.shadowMap.enabled = false; sun.castShadow = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } } } }
}
async function boot(saved) {
  try { await Promise.race([Promise.all([document.fonts.load('40px "Dela Gothic One"', '安全第一廃材置場注意修理工07ドン速達高電圧現場監督解体作業場集積変電所埠頭車庫倉駅→暗所'), document.fonts.load('40px "Dela Gothic One"', 'Wrenchling')]), new Promise(r => setTimeout(r, 2500))]); } catch (_) { }
  try { R3 = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('start').textContent = 'This browser cannot show 3D'; self.WRENCH = 1; return; }
  G.pr = Math.min(devicePixelRatio || 1, 2); R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xf3b088, 34, 135); camera = new THREE.PerspectiveCamera(50, 1, .1, 400);
  scene.add(new THREE.HemisphereLight(0xffe9d6, 0x8a74a8, 2.0)); sun = new THREE.DirectionalLight(0xfff0cf, 2.5); sun.position.set(-13, 15, 4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = sc.bottom = -17; sc.right = sc.top = 17; sc.near = 1; sc.far = 50; sun.shadow.bias = -.002; sun.shadow.normalBias = .03; scene.add(sun);
  world = buildWorld(scene); fx = new FX(scene, $('words')); boy = makeBoy(); scene.add(boy.root); scarves = [new Scarf(scene, 1, 1.05), new Scarf(scene, -1, .85)];
  if (BOSS) { const c = makeRobot(BOSS_TYPE, 0), at = c.d.enter; G.pool.push(c); c.reset(1, 0, 0, 0); c.yaw = Math.atan2(-at.from[0], -at.from[1]); for (const f of c.feet) { c.spot(f.home[0], f.home[1], f.p); f.p.y = c.floor(f.p); } c.place(); c.rig(0); world.crane = bake(c.root); world.quay.add(world.crane); c.root.visible = false; }
  const back = load(saved && !saved.yard ? saved : readSave(KEY)); showTitle(back); bind(); resize(); updateCamera(0, true); R3.render(scene, camera);
  const b = $('start'); b.disabled = false; $('explore').hidden = false; self.WRENCH = 1; self.claude?.hot?.snapshot?.(saveState);
  if (G.auto) requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
}
function toFights() { if (!G.yard) return; G.yard = false; G.bench.copy(BENCH); newGame(); G.hints = {}; load(readSave(KEY)); showYard(false); G.robots = []; Y.live = {}; } // from the scrapyard to the practice fights
function showTitle(back) { // the boy and a Loader, face to face
  toFights(); restSenses(); only('title'); $('hud').hidden = true; G.mode = 'title'; G.tgt = null; G.fly = []; for (const q of G.pool) { q.root.visible = false; q.hide(); } if (world.crane) world.crane.visible = true; const y = readSave(YARD_KEY); $('explore').textContent = y ? 'Back to the scrapyard' : 'Enter the scrapyard'; $('again').hidden = !y; const n = readSave(KEY)?.round > 1 || back === true; $('start').textContent = n ? 'Go to workbench' : 'Practice fights'; $('fresh').hidden = !n;
  const type = FIGHTS[0].robots[0]; let r = G.pool.find(q => q.type === type); if (!r) G.pool.push(r = makeRobot(type, 0)); P.act = null; P.p.set(.55, 0, 4.6); r.reset(1, -1.9, -1.4, 0); r.y = 0; r.yaw = .35; r.place(); r.J.armL.rotation.set(-.5, 0, .25); r.J.armR.rotation.set(-1.1, 0, -.3); r.J.foreR.rotation.x = -.7; G.robots = [r];
  P.yaw = .15; wearAll(); for (let i = 0; i < 40; i++) applyPose(POSE.hero, 20, .05); boy.root.position.copy(P.p); boy.root.rotation.y = P.yaw; boy.root.updateMatrixWorld(true); neck(t1); scarves.forEach(s => s.reset(t1)); G.view = null; if (W > 1) updateCamera(0, true);
}
if (self.claude?.hot?.ready) self.claude.hot.ready(boot); else boot(self.claude?.hot?.data);
