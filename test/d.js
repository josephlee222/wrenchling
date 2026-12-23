const run = require('./run'), bot = require('./bot'); const bench = async (p, go) => { await p.evaluate(() => { G.owned = { swift: true, breaker: true }; G.cond.swift = 55; G.scrap = 21; G.round = 2; openBench('You tore off a Breaker arm in one piece. Try it on. There was a Swift arm on the bench too.'); }); await go(.5); await p.tap('#slotR'); await p.tap('#oRbreaker'); await go(1); await p.tap('#slotL'); await p.tap('#oLswift'); await go(1); await p.waitForTimeout(700); };
(async () => { await Promise.all([
  run({ w: 412, h: 720 }, async (p, go, shot) => { await bench(p, go); await shot('d-p'); }),
  run({ w: 360, h: 600 }, async (p, go, shot) => { await bench(p, go); await shot('d-s'); }),
  run({ w: 780, h: 340 }, async (p, go, shot) => { await bench(p, go); await shot('d-l'); await p.tap('#next'); await p.waitForTimeout(1800); await go(2.6, bot(['R'])); await shot('d-l2'); }),
  run({ w: 412, h: 720, dpr: 1 }, async (p, go, shot) => { // real clock: the actual loop, real taps, words at true speed
    await p.evaluate(() => { self.MANUAL = false; last = performance.now(); requestAnimationFrame(loop); }); await p.tap('#start'); await p.waitForTimeout(3500); const b = await p.locator('#padR').boundingBox();
    const t = await p.evaluate(() => G.time); await p.evaluate(() => { P.p.set(0, 0, .6); }); for (let i = 0; i < 6; i++) { await p.touchscreen.tap(b.x + 40, b.y + 40); await p.waitForTimeout(260); } await p.screenshot({ path: __dirname + '/shots/d-real.png' });
    console.log('real loop', await p.evaluate(t => JSON.stringify({ ran: (G.time - t).toFixed(1), hits: G.hits, hp: P.hp, pr: G.pr, music: Snd.step, ctx: Snd.ctx?.state }), t));
    // drag the stick
    await p.evaluate(() => { const v = document.getElementById('view'), f = (t, x, y) => v.dispatchEvent(new PointerEvent(t, { pointerId: 5, clientX: x, clientY: y, bubbles: true })); f('pointerdown', 90, 600); f('pointermove', 90, 540); f('pointermove', 90, 530); }); console.log('stick', await p.evaluate(() => [input.x.toFixed(2), input.y.toFixed(2)]));
    await p.tap('#pauseBtn'); await p.waitForTimeout(200); console.log('pause', await p.evaluate(() => G.mode)); await p.screenshot({ path: __dirname + '/shots/d-pause.png' }); await p.tap('#resume'); console.log('resume', await p.evaluate(() => G.mode));
    await p.evaluate(() => { G.round = 2; G.owned.breaker = true; save(); }); await p.reload(); await p.waitForFunction(() => self.WRENCH); console.log('reload', await p.textContent('#start'), await p.isVisible('#fresh')); })
]); })();
