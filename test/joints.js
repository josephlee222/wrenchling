// are all the joints still where they were? Compares every robot and every part the boy can wear in two copies of the game: node joints.js <old site> <new site>
const run = require('./run'), path = require('path');
const list = site => new Promise(done => run({ w: 400, h: 300, site }, async p => done(await p.evaluate(() => {
  const out = {}, put = (name, J) => { for (const [n, j] of Object.entries(J)) { j.updateWorldMatrix(true, false); out[name + ' ' + n] = j.matrixWorld.elements.map(v => +v.toFixed(3) || 0).join(' '); } };
  for (const t in ROBOTS) put(t, ROBOTS[t].build(0).J);
  startFight(); JOINTS.forEach(n => boy.J[n].rotation.set(0, 0, 0)); G.eyes = 'humanEyes'; G.ears = 'humanEars';
  for (const [k, set] of [...Object.keys(ARMS).map(k => [k, () => { G.arms = { L: k, R: k }; }]), ...Object.keys(LEGS).map(k => [k, () => { G.legs = k; }]), ...Object.keys(HEADS).map(k => [k, () => { G.head = k; }])]) { set(); wearAll(); boy.root.updateMatrixWorld(true); put('boy with ' + k, boy.J); }
  return out;
}))));
(async () => { const [a, b] = await Promise.all(process.argv.slice(2).map(s => list(path.resolve(s)))); let bad = 0; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k]) { bad++; console.log(k, '\n  old', a[k], '\n  new', b[k]); } console.log(bad ? bad + ' joints moved' : 'all ' + Object.keys(a).length + ' joints are where they were'); })();
