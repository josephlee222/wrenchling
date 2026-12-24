// Draws the app icons from the boy's own model: node deploy/icons.js (needs test/node_modules)
'use strict';
const run = require('../test/run.js'), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../site/icons');
const ICONS = [['icon-512', 512, 1, .22], ['icon-192', 192, 1, .22], ['maskable-512', 512, .8, 0], ['apple-180', 180, 1, 0]]; // name, pixels, how much of the square he fills, corner radius
run({ w: 1024, h: 1024 }, async p => {
  await p.evaluate(() => {
    for (const o of scene.children) if (!o.isLight) o.visible = false; scene.fog = null; scene.background = null; R3.setClearColor(0, 0); sun.castShadow = false;
    const b = makeBoy(); self.KID = b; b.root.position.set(0, 0, 0); b.root.rotation.y = .42; const pose = { torso: [0, -.12, 0], head: [0, -.1, .06], armR: [-2.2, .1, -.62], foreR: [-.8], armL: [-.2, 0, .5], foreL: [-1.3] };
    for (const [j, v] of Object.entries(pose)) b.J[j].rotation.set(v[0] || 0, v[1] || 0, v[2] || 0); b.look?.('glad'); scene.add(b.root);
    camera.clearViewOffset(); camera.fov = 22.5; camera.aspect = 1; camera.updateProjectionMatrix(); camera.position.set(-.06, 1.55, 4.3); camera.lookAt(-.06, 1.5, 0);
  });
  for (const [name, size, fill, round] of ICONS) {
    const url = await p.evaluate(([size, fill, round]) => {
      R3.setPixelRatio(1); R3.setSize(1024, 1024, false); R3.render(scene, camera);
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 1024; if (round) { x.beginPath(); x.roundRect(0, 0, 1024, 1024, 1024 * round); x.clip(); }
      x.fillStyle = '#ff7f1f'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#ffc928'; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; x.beginPath(); x.moveTo(512, 560); x.arc(512, 560, 1100, a, a + Math.PI / 14); x.fill(); }
      const s = 1024 * fill; x.drawImage(R3.domElement, (1024 - s) / 2, 1024 - s, s, s);
      const d = document.createElement('canvas'), y = d.getContext('2d'); d.width = d.height = size; y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, size, size); return d.toDataURL('image/png');
    }, [size, fill, round]);
    fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
});
