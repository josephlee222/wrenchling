// Every robot. The engine in robot.js runs whatever is described here.
// To add one: write its model in art.js, then an entry here, then list it in fights.js.
//
// limbs:   parts that can be worn down and torn off. drop: the arm in arms.js you get, root: joint that comes off,
//          tip and mid: joints used for aiming.
// attacks: when: distance (and whether it still has limbs) at which it may be chosen, weight: how often.
//          shape 'circle' or 'fan' hits once at time `at`; shape 'line' runs at you.
// poses:   written for its left side and flipped for the right. arm/fore: the attacking arm, other: the other one.
'use strict';
const ROBOTS = {
  loader: {
    name: 'Loader', plural: 'Loaders', build: i => makeLoader('0' + (7 + i)),
    hp: { body: 320, armL: 72, armR: 72 }, radius: 1.5, core: 'core', stand: 1.12,
    limbs: {
      armL: { label: 'Arm', drop: 'breaker', root: 'armL', tip: 'tipL', mid: 'foreL', side: 1 },
      armR: { label: 'Arm', drop: 'breaker', root: 'armR', tip: 'tipR', mid: 'foreR', side: -1 }
    },
    looseHp: 26, scrap: 12, tornScrap: 5, smashedScrap: 6,
    speed: 1.9, turn: 3, stop: 3.3, engage: [4.6, 7.5], rest: [.55, .7], poise: 62, stagger: .95, spacing: 3.6,
    grow: { hp: .16, power: .07, speed: .08, haste: .05, fastest: .68 }, // added per fight
    joints: ['body', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'], debris: ['head', 'armL', 'armR', 'legL', 'legR', 'body'],
    poses: {
      drop: { armL: [-2.4, 0, .5], armR: [-2.4, 0, -.5] }, idle: { armL: [-.35, 0, .12], armR: [-.35, 0, -.12], foreL: [-.55], foreR: [-.55] },
      stagger: { body: [-.4, 0, .1], head: [-.3, 0, 0], armL: [-.6, 0, .5], armR: [-.6, 0, -.5] }
    },
    attacks: {
      charge: {
        when: [{ limbs: true, min: 6.5 }, { limbs: false, min: 3.1 }], weight: 1, shape: 'line', width: 2.6, length: 10, windup: .95, dmg: 22, push: 1.6, reach: 2.1,
        speed: 12.5, time: .78, rest: 1, wallRest: 1.9, wallWord: 'ドガッ', smoke: true, dizzy: true,
        poses: { windup: { body: [.45, 0, 0], armL: [.6, 0, .4], armR: [.6, 0, -.4] }, strike: { body: [.55, 0, 0], armL: [.7, 0, .4], armR: [.7, 0, -.4] } }
      },
      stomp: {
        when: [{ limbs: false, max: 3.1 }], weight: 1, shape: 'circle', radius: 3.6, aim: 'self', windup: .85, at: .24, dmg: 20, push: 1, rest: 1.05, word: 'ズシン',
        poses: { windup: { body: [.25, 0, 0], hipY: -.3, legL: [-.5], legR: [-.5], shinL: [.9], shinR: [.9] }, strike: [[.16, { hipY: .9 }], [9, { hipY: -.25 }]] }
      },
      sweep: {
        when: [{ limbs: true, max: 3.6 }], weight: .4, shape: 'fan', radius: 4.1, reach: 4.3, angle: 1.3, windup: .78, at: .1, dmg: 18, push: 1.5, rest: .85, word: 'ブンッ',
        poses: { windup: { body: [.1, .75, 0], arm: [-1.25, 1.1, 0], fore: [-.35] }, strike: { body: [.2, -.8, 0], arm: [-1.2, -1.0, 0], fore: [-.1] } }
      },
      smash: {
        when: [{ limbs: true, max: 6.5 }], weight: .6, shape: 'circle', radius: 1.75, aim: [2.2, 4], windup: .98, at: .1, dmg: 27, push: 1, rest: 1.35, word: 'ドゴォ',
        stuck: 1.35, // its fist sticks in the ground: extra damage to that arm while it rests
        poses: { windup: { body: [-.28, -.25, 0], arm: [-2.95, 0, .1], fore: [-.5], other: [-.5, 0, -.3] }, strike: { body: [.5, .15, 0], arm: [-.95, 0, -.12], fore: [0] }, rest: { body: [.5, .15, 0], arm: [-.95, 0, -.12], fore: [0] } }
      }
    }
  }
};
