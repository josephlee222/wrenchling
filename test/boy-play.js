// The boy in the game itself: title, running, fighting, tearing, on the workbench, and every look on his face. node boy-play.js [name]
const run = require('./run.js'), name = process.argv[2] || 'now', site = process.argv[3];
run({ w: 412, h: 780, dpr: 1.5, site }, async (p, go, shot) => {
  await go(.5); await shot(`play-${name}-title`); await p.evaluate(() => { const c = document.createElement('style'); c.textContent = '#banner,#words,#hint{display:none!important}'; document.head.append(c); $('start').click(); }); await go(1.2);
  await p.evaluate(() => { P.p.set(0, 0, 6); input.y = -1; input.x = .3; for (const r of G.robots) r.set('idle'); }); await go(.45, 'P.inv=9'); await shot(`play-${name}-run`); await p.evaluate(() => { input.x = input.y = 0; }); await go(.4, 'P.inv=9');
  await p.evaluate(() => { press('R'); release('R'); }); await go(.2, 'P.inv=9'); await shot(`play-${name}-swing`); await go(.8, 'P.inv=9'); await p.evaluate(() => { press('L'); release('L'); }); await go(.12, 'P.inv=9'); await shot(`play-${name}-punch`);
  await p.evaluate(() => { Object.keys(PARTS).forEach(k => { G.owned[k] = true; }); G.scrap = 40; G.slot = 'legs'; openBench(''); }); await go(2); await shot(`play-${name}-bench`);
});
