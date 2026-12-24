// Every attack the boy can make. This is the file to edit when tuning the feel.
// Poses are written for the RIGHT arm; mirror() flips them for the left.
// Angles are [pitch, yaw, roll]. An arm at pitch 0 hangs down, -1.57 points forward, -3 points up.
'use strict';
const mirrorKey = k => k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k;
const mirror = pose => {
  if (!pose) return null; const o = {};
  for (const k in pose) o[mirrorKey(k)] = Array.isArray(pose[k]) ? [pose[k][0], -(pose[k][1] || 0), -(pose[k][2] || 0)] : pose[k];
  return o;
};
const both = m => { m.keysR = m.keys; m.keysL = m.keys.map(([t, p]) => [t, mirror(p)]); return m; };

// d: length, hit: when it lands, go: when the next move may start, lunge: distance closed,
// stop: freeze on hit, shake: camera kick, poise: how much it staggers, gain: finisher meter
// zap: lightning from the hand instead of a swing, walk: he can walk this fast while doing it,
// pull: throws the magnet hand out on its cable and brings the two of you together,
// cut: how much closer it gets to laying the wires bare (see setups.js),
// stun: seconds the robot is frozen, chain: how far the shock jumps to the next robot, and pass: how much of the damage goes with it
const MOVES = {
  fist: [
    { d: .3, hit: .09, go: .19, dmg: 5, reach: 1.2, lunge: .7, stop: .03, shake: .04, poise: 5, gain: 5, word: 'パン', keys: [[.05, { torso: [.1, -.5, 0], armR: [-1.0, -.4, 0], foreR: [-1.8] }], [.1, { torso: [.2, .6, 0], armR: [-1.6, .1, 0], foreR: [0] }], [.16, { torso: [.2, .6, 0], armR: [-1.6, .1, 0], foreR: [0] }], [.3, null]] },
    { d: .34, hit: .11, go: .22, dmg: 7, reach: 1.2, lunge: .8, stop: .04, shake: .06, poise: 8, gain: 6, word: 'バン', keys: [[.06, { torso: [.35, -.8, 0], armR: [-.3, -.3, 0], foreR: [-1.7] }], [.12, { torso: [-.1, .7, 0], armR: [-2.0, .3, 0], foreR: [-.5] }], [.2, { torso: [-.1, .7, 0], armR: [-2.0, .3, 0], foreR: [-.5] }], [.34, null]] }
  ].map(both),
  wrench: [
    { d: .44, hit: .17, go: .3, dmg: 10, reach: 1.7, lunge: 1.1, stop: .055, shake: .1, poise: 9, gain: 8, word: 'ガン', arc: .7, keys: [[.1, { torso: [-.1, -.8, 0], armR: [-2.7, -.4, -.2], foreR: [-.9] }], [.18, { torso: [.4, .7, 0], armR: [-.8, .5, 0], foreR: [-.1] }], [.28, { torso: [.4, .75, 0], armR: [-.6, .6, 0], foreR: [-.1] }], [.44, null]] },
    { d: .42, hit: .15, go: .28, dmg: 10, reach: 1.7, lunge: 1.0, stop: .055, shake: .1, poise: 9, gain: 8, word: 'ガン', arc: -.2, keys: [[.08, { torso: [.1, .9, 0], armR: [-1.5, 1.3, 0], foreR: [-.6] }], [.16, { torso: [.1, -.8, 0], armR: [-1.5, -1.0, 0], foreR: [-.05] }], [.26, { torso: [.1, -.9, 0], armR: [-1.5, -1.1, 0], foreR: [-.05] }], [.42, null]] },
    { d: .66, hit: .31, go: .52, dmg: 19, reach: 1.8, lunge: 1.8, stop: .1, shake: .24, poise: 24, gain: 12, word: 'ガァン', arc: 1.5, big: true, keys: [[.2, { torso: [-.4, 0, 0], armR: [-3.0, 0, .1], armL: [-3.0, 0, -.1], foreR: [-.8], foreL: [-.8], hipY: .32, legL: [-.7], legR: [.2], shinL: [1.1], shinR: [.9] }], [.31, { torso: [.7, 0, 0], armR: [-.7, 0, .1], armL: [-.7, 0, -.1], foreR: [0], foreL: [0], hipY: -.12, legL: [-.7], shinL: [.7], legR: [.6], shinR: [.3] }], [.46, { torso: [.7, 0, 0], armR: [-.6, 0, .1], armL: [-.6, 0, -.1], foreR: [0], foreL: [0], hipY: -.12, legL: [-.7], shinL: [.7], legR: [.6], shinR: [.3] }], [.66, null]] }
  ].map(both),
  swift: [0, 1, 0, 1, 0, 2].map((s, i) => both(s === 2
    ? { d: .42, hit: .14, go: .34, dmg: 15, reach: 1.9, lunge: 1.4, stop: .07, shake: .14, poise: 14, gain: 8, cut: 1, word: 'ザンッ', arc: 0, spin: true, keys: [[.05, { torso: [.2, -.9, 0], armR: [-1.5, -1.3, 0], foreR: [-.4] }], [.16, { torso: [.2, .7, 0], armR: [-1.55, .7, 0], foreR: [0] }], [.27, { torso: [.2, .8, 0], armR: [-1.55, .9, 0], foreR: [0] }], [.42, null]] }
    : { d: .2 - i * .008, hit: .065, go: .125 - i * .008, dmg: 7, reach: 1.8, lunge: .8, stop: .022, shake: .045, poise: 3, gain: 4, cut: 1, word: i % 2 ? '' : 'シャッ', arc: s ? .6 : -.6, keys: s
      ? [[.03, { torso: [.2, .7, 0], armR: [-2.3, 1.0, 0], foreR: [-.5] }], [.08, { torso: [.25, -.6, 0], armR: [-1.0, -.8, 0], foreR: [0] }], [.2, null]]
      : [[.03, { torso: [.2, -.7, 0], armR: [-1.0, -1.1, 0], foreR: [-.5] }], [.08, { torso: [.25, .6, 0], armR: [-2.1, .6, 0], foreR: [0] }], [.2, null]] })),
  breaker: [both({ d: .62, hit: .09, go: .46, dmg: 24, reach: 1.9, lunge: 1.6, stop: .1, shake: .36, poise: 34, gain: 15, word: 'ドン', slam: true, keys: [[.09, { torso: [.75, .5, 0], armR: [-.75, .25, 0], foreR: [0], hipY: -.14, legL: [-.8], shinL: [.8], legR: [.6], shinR: [.3] }], [.38, { torso: [.75, .5, 0], armR: [-.65, .25, 0], foreR: [0], hipY: -.14, legL: [-.8], shinL: [.8], legR: [.6], shinR: [.3] }], [.62, null]] })],
  volt: [0, 1, 2].map(i => both({ d: .3, hit: .1, go: .235, dmg: 5, reach: 3.8, lunge: -.5, walk: 1.8, stop: .012, shake: .03, poise: 2, gain: 3, word: i ? '' : 'バチッ', zap: true, keys: [[.05, { torso: [.06, -.4, 0], armR: [-1.35, -.1, 0], foreR: [-.5] }], [.1, { torso: [.1, .2 + i * .08, 0], armR: [-1.62 + i * .06, .05, 0], foreR: [0] }], [.2, { torso: [.08, .2, 0], armR: [-1.5, .05, 0], foreR: [-.12] }], [.3, null]] }))
    .concat(both({ d: .7, hit: .27, go: .58, dmg: 16, reach: 4.2, lunge: -.5, walk: 1.2, stop: .08, shake: .22, poise: 12, gain: 10, word: 'ビリビリ', zap: true, big: true, stun: 1.4, chain: 6.5, pass: .6, keys: [[.2, { torso: [-.25, -.65, 0], armR: [-2.7, -.2, -.2], foreR: [-.5], hipY: -.03 }], [.27, { torso: [.4, .5, 0], armR: [-1.5, .15, 0], foreR: [0], hipY: -.1, legL: [-.7], shinL: [.6], legR: [.5], shinR: [.2] }], [.48, { torso: [.36, .5, 0], armR: [-1.42, .15, 0], foreR: [-.05], hipY: -.1, legL: [-.7], shinL: [.6], legR: [.5], shinR: [.2] }], [.7, null]] })),
  headbutt: [ // keysH: for a head there is no left or right
    { d: .66, hit: .2, go: .5, dmg: 20, reach: 1.25, lunge: 3.6, stop: .1, shake: .34, poise: 72, gain: 12, word: 'ゴツン', big: true, keysH: [[.08, { torso: [-.3, 0, 0], head: [-.4, 0, 0], armL: [.5, 0, .5], armR: [.5, 0, -.5], foreL: [-.9], foreR: [-.9], legL: [-.8], shinL: [1.0], legR: [.4], shinR: [.5], hipY: -.08 }], [.2, { torso: [1.15, 0, 0], head: [.15, 0, 0], armL: [1.0, 0, .5], armR: [1.0, 0, -.5], foreL: [-.3], foreR: [-.3], legL: [-1.0], shinL: [.5], legR: [.9], shinR: [.5], hipY: -.1 }], [.42, { torso: [1.0, 0, 0], head: [.1, 0, 0], armL: [.9, 0, .5], armR: [.9, 0, -.5], foreL: [-.4], foreR: [-.4], legL: [-.9], shinL: [.6], legR: [.8], shinR: [.4], hipY: -.1 }], [.66, null]] }
  ],
  magnet: [
    { d: .58, hit: .15, go: .42, dmg: 9, reach: 5.6, lunge: -.5, stop: .05, shake: .1, poise: 14, gain: 8, word: 'ガシッ', pull: true, keys: [[.08, { torso: [-.1, -.7, 0], armR: [-1.0, -.6, -.2], foreR: [-1.6] }], [.15, { torso: [.3, .6, 0], armR: [-1.55, .1, 0], foreR: [0] }], [.26, { torso: [.3, .6, 0], armR: [-1.55, .1, 0], foreR: [0] }], [.38, { torso: [-.15, -.5, 0], armR: [-1.1, -.3, 0], foreR: [-1.3] }], [.58, null]] },
    { d: .44, hit: .14, go: .3, dmg: 14, reach: 1.6, lunge: 1.3, stop: .06, shake: .12, poise: 13, gain: 8, word: 'ゴン', keys: [[.08, { torso: [.1, -.8, 0], armR: [-1.0, -.5, -.2], foreR: [-1.8] }], [.15, { torso: [.25, .7, 0], armR: [-1.6, .15, 0], foreR: [0] }], [.26, { torso: [.25, .7, 0], armR: [-1.55, .15, 0], foreR: [0] }], [.44, null]] },
    { d: .68, hit: .27, go: .54, dmg: 24, reach: 1.8, lunge: 1.7, stop: .1, shake: .26, poise: 28, gain: 13, word: 'ゴォン', arc: 1.5, big: true, keys: [[.18, { torso: [-.4, -.4, 0], armR: [-3.0, -.1, .1], foreR: [-.6], hipY: .2, legL: [-.6], shinL: [1.0], shinR: [.8] }], [.28, { torso: [.7, .4, 0], armR: [-.8, .1, .1], foreR: [0], hipY: -.12, legL: [-.7], shinL: [.7], legR: [.6], shinR: [.3] }], [.46, { torso: [.7, .4, 0], armR: [-.7, .1, .1], foreR: [0], hipY: -.12, legL: [-.7], shinL: [.7], legR: [.6], shinR: [.3] }], [.68, null]] }
  ].map(both),
  broken: [both({ d: .5, hit: .16, go: .4, dmg: 2, reach: 1.1, lunge: .4, stop: .02, shake: .02, poise: 1, gain: 1, word: 'スカッ', keys: [[.1, { armR: [-1.0, -.3, 0] }], [.2, { armR: [-.9, .4, 0], torso: [.2, .4, 0] }], [.5, null]] })]
};
const CHARGE = { R: { torso: [-.3, -.75, 0], armR: [-2.75, -.35, -.25], foreR: [-.75], armL: [-1.1, .3, .2], foreL: [-.9], legL: [-.55], shinL: [.5], legR: [.5], shinR: [.5], hipY: -.08 } };
CHARGE.L = mirror(CHARGE.R);
// how each set of moves looks and sounds
const STYLE = {
  fist: { hit: 'punch' }, wrench: { hit: 'clang' }, broken: { hit: 'clang' },
  swift: { trail: 0x8ffff0, trailSize: 2, star: 'cut', starSize: 1.5, sparks: [0xffffff, 0x8ffff0], word: '#8ffff0', swing: 'cutair', hit: 'cut' },
  breaker: { trail: 0xffb13d, word: '#ff9a3a', hit: 'boom', miss: 'スカッ' },
  volt: { star: 'volt', starSize: 1.2, sparks: [0xffffff, 0xffe14d], word: '#ffe14d', swing: 'buzz', hit: 'zap' },
  headbutt: { star: 'heavy', starSize: 1.5, word: '#ff9a3a', hit: 'boom', miss: 'スカッ' },
  magnet: { trail: 0xff8a7a, sparks: [0xffffff, 0xff8a7a, 0xffc928], word: '#ff8a7a', hit: 'clang' }
};
for (const k in STYLE) STYLE[k] = { trail: 0xffffff, trailSize: 1.7, sparks: [0xffc928, 0xff7f1f, 0xffffff], word: '#fff', swing: 'swing', ...STYLE[k] };
const POSE = {
  pull: { torso: [.35, 0, 0], armL: [-1.5, 0, -.1], armR: [-1.5, 0, .1], foreL: [-.2], foreR: [-.2], legL: [-.7], shinL: [.9], legR: [.5], shinR: [.4], hipY: -.1 },
  pullLow: { torso: [1.0, 0, 0], head: [-.5, 0, 0], armL: [-1.0, 0, -.1], armR: [-1.0, 0, .1], foreL: [-.2], foreR: [-.2], legL: [-1.0], shinL: [1.3], legR: [.3], shinR: [1.0], hipY: -.2 },
  pullHigh: { torso: [-.25, 0, 0], head: [-.3, 0, 0], armL: [-1.9, 0, -.12], armR: [-1.9, 0, .12], foreL: [-.3], foreR: [-.3], legL: [-1.5, 0, .2], shinL: [.9], legR: [-1.3, 0, -.2], shinR: [.8], hipY: 0 }, // both feet against its chest
  yank: { torso: [-.65, .3, 0], armL: [-2.2, 0, .2], armR: [-2.4, 0, -.2], foreL: [-1.1], foreR: [-.9], legL: [-.9], shinL: [.7], legR: [.5], shinR: [.2], hipY: -.06 },
  climb: { torso: [-.1, .2, 0], head: [-.5, 0, 0], armR: [-2.7, 0, -.1], foreR: [0], armL: [.5, 0, .4], foreL: [-.5], legL: [-.5], shinL: [1.0], legR: [.4], shinR: [.5], hipY: 0 },
  hurt: { torso: [-.6, .2, 0], head: [-.4, 0, 0], armL: [-1, 0, .9], armR: [-1, 0, -.9], legL: [-.6], shinL: [.5], legR: [.2], shinR: [.4] },
  tuck: { torso: [1.0, 0, 0], head: [.6, 0, 0], armL: [-1.2, 0, 0], armR: [-1.2, 0, 0], foreL: [-1.2], foreR: [-1.2], legL: [-1.7], legR: [-1.7], shinL: [1.9], shinR: [1.9], hipY: -.2 },
  down: { torso: [.5, 0, 0], head: [.5, 0, 0], armL: [-.3, 0, .2], armR: [-.3, 0, -.2], legL: [-1.4], shinL: [1.6], legR: [.2], shinR: [1.6], hipY: -.3 },
  show: { torso: [0, .1, 0], head: [0, -.05, 0], armL: [-.35, .1, .4], armR: [-.35, -.1, -.4], foreL: [-.5], foreR: [-.5], legL: [-.05, 0, .1], legR: [.05, 0, -.1] },
  hero: { torso: [0, -.25, 0], head: [-.05, .25, 0], armL: [-.15, 0, .3], foreL: [-1.1], armR: [-2.55, -.25, -.35], foreR: [-.9], legL: [-.15, 0, .16], shinL: [.1], legR: [.15, 0, -.16], shinR: [.1] }
};
// on the workbench, showing off the part you are choosing
POSE.showR = { ...POSE.show, head: [.12, -.5, 0], armR: [-.85, -.2, -.4], foreR: [-1.0] };
POSE.showL = mirror(POSE.showR);
POSE.showHead = { ...POSE.show, head: [-.08, .12, 0], armL: [-.2, 0, .3], armR: [-.2, 0, -.3], foreL: [-.4], foreR: [-.4] };
POSE.showEyes = { ...POSE.showHead, head: [.02, .1, -.05] };
POSE.showEars = { ...POSE.showHead, head: [0, -.35, .08] };
POSE.showLegs = { ...POSE.show, head: [.3, 0, 0], legL: [-.75, 0, .1], shinL: [.45], armL: [-.2, 0, .5], armR: [-.2, 0, -.5] };
