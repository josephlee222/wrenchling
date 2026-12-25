'use strict';
// Makes the sounds that only the Godot version has, for the story. Everything else comes from the browser game through export.js.
//   node godot/tools/sounds.js
//     sounds/chime.wav   the five o'clock chime, from loudspeakers all over town. Our own tune: two lines of five notes, in the rhythm of the order hidden in it, "bring the people in"
//     sounds/talk.wav    one small tick of a voice while a line is being written
//     sounds/train.wav   the horn of the train, and its wheels as it pulls out
const fs = require('fs'), path = require('path'), RATE = 22050, TAU = Math.PI * 2;
let seed = 5; const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1; // always the same noise, so the files only change when this script does

function wav(name, seconds, at, most = .8) { // at: t -> -1 to 1
  const n = Math.round(seconds * RATE), s = Float64Array.from({ length: n }, (_, i) => at(i / RATE)), top = s.reduce((m, v) => Math.max(m, Math.abs(v)), 0), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  s.forEach((v, i) => b.writeInt16LE(Math.round(v / top * most * 32767), 44 + i * 2)); fs.writeFileSync(path.join(__dirname, '..', 'sounds', name + '.wav'), b); console.log(name, seconds.toFixed(1), 's');
}

{ // ---------- the chime ----------
  const hz = n => 440 * 2 ** ((n - 69) / 12), TUNE = [[0, 74], [.62, 71], [.93, 76], [1.55, 74], [1.86, 69], [3.0, 67], [3.62, 69], [3.93, 74], [4.55, 71], [4.86, 67]]; // when, and which note
  const bell = (t, f) => t < 0 ? 0 : Math.min(1, t / .006) * (Math.exp(-t * 1.9) * Math.sin(TAU * f * t) + .42 * Math.exp(-t * 3.2) * Math.sin(TAU * f * 2 * t) + .2 * Math.exp(-t * 5) * Math.sin(TAU * f * 3.01 * t) + .1 * Math.exp(-t * 9) * Math.sin(TAU * f * 5.4 * t));
  const dry = t => TUNE.reduce((sum, [at, n]) => sum + bell(t - at, hz(n)), 0);
  wav('chime', 7.2, t => { const wow = t + .0011 * Math.sin(TAU * .7 * t); return Math.tanh(1.3 * (dry(wow) + .42 * dry(wow - .31) + .2 * dry(wow - .67))) * Math.min(1, (7.2 - t) / .8) + .003 * noise(); }, .7); // it echoes over the yards, and the old tape wavers
}
wav('talk', .05, t => Math.sin(TAU * 420 * t) * Math.sin(Math.PI * Math.min(1, t / .05)) ** 2 + .3 * Math.sin(TAU * 840 * t) * Math.exp(-t * 90), .35);
{ // ---------- the train ----------
  let low = 0; const clack = [0, .16, 1.0, 1.16, 1.8, 1.95, 2.45, 2.58, 3.0, 3.12, 3.45, 3.56, 3.85, 3.95].map(t => t + 1.1);
  wav('train', 5.4, t => {
    const horn = t < 1.3 ? Math.min(1, t / .05) * Math.min(1, (1.3 - t) / .2) * [349, 440, 523].reduce((s, f) => s + Math.sin(TAU * f * t) + .4 * Math.sin(TAU * f * 2 * t) + .2 * Math.sin(TAU * f * 3 * t), 0) * .3 : 0;
    const n = noise(); low += (n - low) * .06; const wheels = clack.reduce((s, c) => t < c ? s : s + Math.exp(-(t - c) * 34) * (n * .55 + Math.sin(TAU * 95 * (t - c))), 0), away = t < 3.4 ? 1 : Math.max(0, 1 - (t - 3.4) / 2);
    return horn + (wheels * .8 + low * Math.min(1, t / 2) * 1.6) * away;
  }, .75);
}
console.log('done');
