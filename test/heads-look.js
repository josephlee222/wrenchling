// Stills of every head, pair of eyes and pair of ears, close up on the boy and at the workbench. node heads-look.js [close,bench,yard]
const run = require('./run.js'); const want = (process.argv[2] || 'close,bench').split(',');
(async () => {
  const all = f => f(() => { for (const k of EXTRA) { G.owned[k] = true; G.cond[k] = 100; } });
  if (want.includes('close')) await run({ w: 1200, h: 640 }, async (p, go, shot) => {
    await all(f => p.evaluate(f)); await p.evaluate(() => { const c = document.createElement('style'); c.textContent = '#title,#hud{display:none!important}'; document.head.append(c); });
    const pics = [['humanHead', 'humanEyes', 'humanEars'], ['breakerHead', 'humanEyes', 'humanEars'], ['humanHead', 'voltEyes', 'humanEars'], ['humanHead', 'trackerEyes', 'humanEars'], ['humanHead', 'humanEyes', 'swiftEars'], ['humanHead', 'voltEyes', 'swiftEars']];
    await p.evaluate(pics => { // six copies side by side, front and turned
      updateCamera = () => { camera.clearViewOffset(); camera.fov = 26; camera.updateProjectionMatrix(); camera.position.set(3, 1.6, 9.2); camera.lookAt(3, 1.12, 4.6); }; for (const r of G.robots) r.root.visible = false; boy.root.visible = false; scarves.forEach(s => s.mesh.visible = false);
      self.kids = pics.map((w, i) => { const b = makeBoy(); w.forEach(k => b.wear(Object.keys(SLOTS).find(s => k in SLOTS[s].list), k)); b.root.position.set(3 + (i - 2.5) * .78, .1, 4.6); b.root.scale.setScalar(1); scene.add(b.root); return b; });
    }, pics);
    for (const [n, a] of [['front', .15], ['side', 1.1], ['back', 2.6]]) { await p.evaluate(a => { for (const b of kids) b.root.rotation.y = a; }, a); await go(.05); await shot('head-' + n); }
  });
  if (want.includes('bench')) for (const [w, h, n] of [[412, 780, 'p'], [360, 600, 's'], [780, 340, 'l']]) await run({ w, h }, async (p, go, shot) => {
    await all(f => p.evaluate(f)); await p.evaluate(() => { G.scrap = 22; G.cond.voltEyes = 61; openBench('You got the Volt eyes. Try them on.'); }); for (const [s, k] of [['eyes', 'voltEyes'], ['ears', 'swiftEars'], ['head', 'breakerHead'], ['eyes', null], ['L', null]]) { await p.evaluate(([s, k]) => { $('slot' + s).click(); if (k) $('o' + s + k).click(); }, [s, k]); await go(1.2); await shot(`hb-${n}-${s}-${k ? 'on' : 'off'}`); console.log(n, s, await p.evaluate(() => $('loot').textContent + ' | ' + $('power').getAttribute('aria-label') + ' | ' + (document.querySelector('#bench').classList.contains('tight') ? 'small tags' : 'big tags'))); }
  });
})();
