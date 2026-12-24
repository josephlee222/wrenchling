// Stills of the scrapyard. node yard-look.js [names]
const run = require('./run.js'); const want = process.argv.slice(2);
const V = { // name: [x, z, camera yaw, height or 0]
  home: [-30, 97, 0], wall: [-28.6, 81, 0], lanes: [-25.5, 67, 0], east: [-16, 55, -1.2], power: [-3, 45, -1.3], gate: [3.2, 34, 0], quay: [1.5, 9, 0], shed: [-45, 94, 1.6], stacks: [-41, 60, 1.6], store: [19, 44.3, -1.5], ledge: [-33, 89, .7], ledge2: [-8, 5, 1.2], shutter: [-20.6, 91, 1.4], depot: [-7, 89, -1.6]
};
(async () => {
  const top = !want.length || want.includes('top');
  await run({ w: 412, h: 780 }, async (p, go, shot) => {
    await p.evaluate(() => { const c = document.createElement('style'); c.textContent = '#banner,#words{display:none}'; document.head.append(c); $('explore').click(); }); await go(.5);
    console.log(await p.evaluate(() => { R3.render(scene, camera); return JSON.stringify({ mode: G.mode, robots: G.robots.length, calls: R3.info.render.calls, tris: R3.info.render.triangles }); }));
    if (!want.length || want.includes('start')) await shot('y-start');
    for (const [n, [x, z, yaw]] of Object.entries(V)) { if (want.length && !want.includes(n)) continue; const o = await p.evaluate(([x, z, yaw]) => { P.p.set(x, 0, z); P.yaw = yaw + Math.PI; G.cam.yaw = yaw; G.cam.look = 9; Y.k = undefined; for (let i = 0; i < 3; i++) step(1 / 60); for (const L of Object.values(Y.live)) for (const r of L.robots) r.awake = L.awake = false; G.tgt = null; G.cam.yaw = yaw; updateCamera(0, true); camP.copy(t1); R3.render(scene, camera); return `${R3.info.render.calls} calls, ${Math.round(R3.info.render.triangles / 1000)}k triangles`; }, [x, z, yaw]); console.log(n, o); await shot('y-' + n); }
    if (top) { await p.setViewportSize({ width: 1000, height: 1250 }); await p.evaluate(() => { resize(); scene.fog.far = 1e4; scene.fog.near = 9e3; for (const c of Y.built.chunks) c.g.visible = true; world.sky.visible = false; camera.clearViewOffset(); camera.position.set(-12, 130, 50.01); camera.fov = 52; camera.updateProjectionMatrix(); camera.lookAt(-12, 0, 50); document.body.className = 'x'; const c = document.createElement('style'); c.textContent = '#hud{display:none!important}'; document.head.append(c); }); await p.evaluate(() => R3.render(scene, camera)); await shot('y-top'); }
  });
})();
