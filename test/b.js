// plays a real first fight with a simple bot, taking stills of the key moments
const tapEl = async (p, s) => { const b = await p.locator(s).boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }; const run = require('./run'); (async () => {
  await run({ w: 412, h: 780 }, async (p, go, shot) => {
    await go(.3); await p.click('#start'); await go(3);
    const log = async t => console.log(t, await p.evaluate(() => JSON.stringify({ m: G.mode, hp: P.hp | 0, combo: P.combo | 0, tgt: G.tgt?.part, act: P.act?.kind, r: G.robots.map(r => [r.st, r.hp, r.loose, Object.keys(r.gone)]), scrap: G.scrap, hint: document.getElementById('hint').textContent, t: G.time.toFixed(1) })));
    await log('start');
    // tap the arm on screen through a real tap
    const q = await p.evaluate(() => { const v = new THREE.Vector3(); G.robots[0].J.foreR.getWorldPosition(v); project(v, v); return [v.x, v.y]; }); await p.touchscreen.tap(...q); await log('tapped arm');
    const bot = `const r=G.robots.find(r=>r.alive); if(!r||P.hp<=0){release('L');release('R');return;} const d=r.dist(); const dx=r.x-P.p.x,dz=r.z-P.p.z;
      if(r.st==='windup'&&r.t>.72*r.fast&&d<5&&P.dodgeCd<=0){release('R');const c=Math.cos(G.cam.yaw),s=Math.sin(G.cam.yaw);const wx=dz/d,wz=-dx/d;input.x=wx*c-wz*s;input.y=wx*s+wz*c;dodge();return;}
      if(d>3){const c=Math.cos(G.cam.yaw),s=Math.sin(G.cam.yaw);const wx=dx/d,wz=dz/d;input.x=wx*c-wz*s;input.y=wx*s+wz*c;}else{input.x=input.y=0;} if(d<3.6&&!P.held.R)press('R');`;
    let i = 0, shotSwing = 0; for (; i < 60; i++) { await go(.5, bot); const s = await p.evaluate(() => ({ st: G.robots[0].st, loose: G.robots[0].loose.armR > 0 || G.robots[0].loose.armL > 0, act: P.act?.kind, atk: G.robots[0].atk, mode: G.mode })); if (s.st === 'windup' && !shotSwing) { shotSwing = 1; await shot('f-windup'); } if (s.loose) break; if (s.mode !== 'fight') break; }
    await log('loose at ' + i * .5); await shot('f-loose');
    for (let k = 0; k < 20; k++) { if (await p.isVisible('#tear')) break; await go(.2, bot); }
    await p.evaluate(() => { release('R'); input.x = input.y = 0; }); await tapEl(p,'#tear'); await go(.6); await shot('f-pull'); await go(.42); await shot('f-snap'); await go(.5); await shot('f-arm'); await log('torn');
    for (i = 0; i < 80; i++) { await go(.4, bot); const m = await p.evaluate(() => G.mode); if (m === 'won') { await go(.35); await shot('f-boom'); } if (m !== 'fight') break; }
    await log('end'); await go(4); await log('after'); await shot('f-bench');
  });
})();
