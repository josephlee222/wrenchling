// how long fights take and how they end, for each set of arms (no drawing)
const run = require('./run'), bot = require('./bot'); (async () => {
  await run({ w: 400, h: 300 }, async (p, go) => {
    for (const [L, R, order, legs] of [['human', 'human', ['R', 'R', 'L']], ['swift', 'human', ['L']], ['human', 'breaker', ['R']], ['swift', 'breaker', ['L', 'R']], ['swift', 'human', ['L'], 'swiftLegs'], ['human', 'breaker', ['R'], 'breakerLegs'], ['human', 'volt', ['R']], ['swift', 'volt', ['L', 'R']]]) for (const round of (process.env.ROUNDS || '1,2,3,4,8').split(',').map(Number)) {
      const res = []; for (let k = 0; k < 4; k++) { await p.evaluate(([L, R, round, legs]) => { G.owned = { swift: true, breaker: true, volt: true }; G.cond = { swift: 100, breaker: 100, volt: 100 }; G.arms = { L, R }; G.legs = legs || 'humanLegs'; G.cond.swiftLegs = G.cond.breakerLegs = 100; G.round = round; G.hints = { move: 1 }; G.mode = 'x'; startFight(); G.noTear = true; }, [L, R, round, legs]); let t = 0; for (; t < 90; t += 1) { await go(1, bot(order, 1.2)); if (await p.evaluate(() => G.mode !== 'fight')) break; } res.push(await p.evaluate(t => (G.mode === 'won' ? 'W' : 'L') + t + '/' + (P.hp | 0), t)); }
      console.log(L, R, legs || 'human legs', 'fight', round, res.join('  '));
    }
  });
})();
