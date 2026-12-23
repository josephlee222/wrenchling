// how long fights take and how they end, for each set of arms (no drawing)
const run = require('./run'), bot = require('./bot'); (async () => {
  await run({ w: 400, h: 300 }, async (p, go) => {
    for (const [L, R, order] of [['human', 'human', ['R', 'R', 'L']], ['swift', 'human', ['L']], ['human', 'breaker', ['R']], ['swift', 'breaker', ['L', 'R']]]) for (const round of [1, 2, 4, 7]) {
      const res = []; for (let k = 0; k < 4; k++) { await p.evaluate(([L, R, round]) => { G.owned = { swift: true, breaker: true }; G.cond = { swift: 100, breaker: 100 }; G.arms = { L, R }; G.round = round; G.hints = { move: 1 }; G.mode = 'x'; startFight(); G.noTear = true; }, [L, R, round]); let t = 0; for (; t < 90; t += 1) { await go(1, bot(order, 1.2)); if (await p.evaluate(() => G.mode !== 'fight')) break; } res.push(await p.evaluate(t => (G.mode === 'won' ? 'W' : 'L') + t + '/' + (P.hp | 0), t)); }
      console.log(L, R, 'fight', round, res.join('  '));
    }
  });
})();
