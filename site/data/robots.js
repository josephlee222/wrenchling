// Every robot. The engine in robot.js runs whatever is described here.
// To add one: write its model in art.js, then an entry here, then list it in fights.js.
//
// limbs:   parts that can be worn down and torn off. drop: the arm in arms.js you get, root: joint that comes off,
//          leg: true for a leg. Losing it knocks the robot down (fall: seconds) and leaves it limping at speed `lame`.
//          tip and mid: joints used for aiming, shrink: how much the arm shrinks to fit the boy as it flies to him.
// orbit:   leave out to walk straight at you. near and far: the distance it likes to keep, pace: its circling speed.
// hop:     how it jumps away after an attack that has hop: true.
// attacks: when: distance (and whether it still has limbs) at which it may be chosen, weight: how often.
//          shape 'circle' or 'fan' hits once at time `at`; shape 'line' runs at you.
//          needs: a limb it can't do this without.
//          then: an attack that follows at once with the other arm, if you are within thenWithin. light: a blade, not a thump.
// poses:   written for its left side and flipped for the right. arm/fore: the attacking arm, other: the other one.
'use strict';
const ROBOTS = {
  loader: {
    name: 'Loader', plural: 'Loaders', build: i => makeLoader('0' + (7 + i)),
    hp: { body: 320, armL: 72, armR: 72, leg: 90 }, radius: 1.5, block: 1.85, core: 'core', stand: 1.12, eye: 0xffe08a, tearAt: [2.35, 1],
    limbs: {
      armL: { label: 'Arm', drop: 'breaker', root: 'armL', tip: 'tipL', mid: 'foreL', side: 1, shrink: .38 },
      armR: { label: 'Arm', drop: 'breaker', root: 'armR', tip: 'tipR', mid: 'foreR', side: -1, shrink: .38 },
      leg: { label: 'Leg', leg: true, drop: 'breakerLegs', root: 'legR', tip: 'shinR', mid: 'legR', side: -1, shrink: .52, tearAt: [1.0, 1.7], fall: 1.9 }
    },
    lame: .55,
    looseHp: 26, scrap: 12, tornScrap: 5, smashedScrap: 6,
    speed: 1.9, turn: 3, stop: 3.3, engage: [4.6, 7.5], rest: [.55, .7], poise: 62, stagger: .95, spacing: 3.6,
    grow: { hp: .16, power: .07, speed: .08, haste: .05, fastest: .68 }, // added per fight
    landing: { word: 'ドーン', color: '#ff7f1f', shake: .5, dust: 14, sound: 'boom' }, gait: { walk: 6.2, run: 17, swing: .6, bend: 0, dust: 3, shake: .04 },
    joints: ['body', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'], debris: ['head', 'armL', 'armR', 'legL', 'legR', 'body'],
    poses: {
      drop: { armL: [-2.4, 0, .5], armR: [-2.4, 0, -.5] }, idle: { armL: [-.35, 0, .12], armR: [-.35, 0, -.12], foreL: [-.55], foreR: [-.55] },
      stagger: { body: [-.4, 0, .1], head: [-.3, 0, 0], armL: [-.6, 0, .5], armR: [-.6, 0, -.5] },
      fall: { body: [-.3, 0, .25], head: [.3, .3, 0], armL: [.3, 0, .5], armR: [.2, 0, -.7], foreL: [-.2], foreR: [-.3], legL: [-1.4, .2, 0], shinL: [.3], hipY: -.72 }
    },
    attacks: {
      charge: {
        when: [{ limbs: true, min: 6.5 }, { limbs: false, min: 3.1 }], weight: 1, needs: 'leg', shape: 'line', width: 2.6, length: 10, windup: .95, dmg: 22, push: 1.6, reach: 2.1,
        speed: 12.5, time: .78, rest: 1, wallRest: 1.9, wallWord: 'ドガッ', smoke: true, dizzy: true,
        poses: { windup: { body: [.45, 0, 0], armL: [.6, 0, .4], armR: [.6, 0, -.4] }, strike: { body: [.55, 0, 0], armL: [.7, 0, .4], armR: [.7, 0, -.4] } }
      },
      stomp: {
        when: [{ limbs: false, max: 3.1 }], weight: 1, shape: 'circle', radius: 3.6, aim: 'self', windup: .85, at: .24, dmg: 20, push: 1, rest: 1.05, word: 'ズシン',
        poses: { windup: { body: [.25, 0, 0], hipY: -.3, legL: [-.5], legR: [-.5], shinL: [.9], shinR: [.9] }, strike: [[.16, { hipY: .9 }], [9, { hipY: -.25 }]] }
      },
      sweep: {
        when: [{ limbs: true, max: 3.6 }], weight: .4, shape: 'fan', radius: 4.1, reach: 4.3, angle: 1.3, windup: .78, at: .1, dmg: 18, push: 1.5, rest: .85, word: 'ブンッ', slash: { color: 0xffffff, size: 4, y: 1.3 },
        poses: { windup: { body: [.1, .75, 0], arm: [-1.25, 1.1, 0], fore: [-.35] }, strike: { body: [.2, -.8, 0], arm: [-1.2, -1.0, 0], fore: [-.1] } }
      },
      smash: {
        when: [{ limbs: true, max: 6.5 }], weight: .6, shape: 'circle', radius: 1.75, aim: [2.2, 4], windup: .98, at: .1, dmg: 27, push: 1, rest: 1.35, word: 'ドゴォ',
        stuck: 1.35, // its fist sticks in the ground: extra damage to that arm while it rests
        poses: { windup: { body: [-.28, -.25, 0], arm: [-2.95, 0, .1], fore: [-.5], other: [-.5, 0, -.3] }, strike: { body: [.5, .15, 0], arm: [-.95, 0, -.12], fore: [0] }, rest: { body: [.5, .15, 0], arm: [-.95, 0, -.12], fore: [0] } }
      }
    }
  },
  courier: { // fast and light: circles you, darts in, cuts twice, hops away
    name: 'Courier', plural: 'Couriers', build: i => makeCourier('0' + (1 + i)),
    intro: 'The Courier is fast. Dodge its dash, then hit it while it catches its breath.',
    hp: { body: 230, armL: 58, armR: 58, leg: 64 }, radius: .75, block: 1.15, core: 'core', stand: 1.0, eye: 0x8ffff0, tearAt: [1.25, .85],
    limbs: {
      armL: { label: 'Arm', drop: 'swift', root: 'armL', tip: 'tipL', mid: 'foreL', side: 1, shrink: .77 },
      armR: { label: 'Arm', drop: 'swift', root: 'armR', tip: 'tipR', mid: 'foreR', side: -1, shrink: .77 },
      leg: { label: 'Leg', leg: true, drop: 'swiftLegs', root: 'legR', tip: 'shinR', mid: 'legR', side: -1, shrink: .6, tearAt: [.6, 1.25], fall: 1.6 }
    },
    lame: .5,
    looseHp: 24, scrap: 12, tornScrap: 5, smashedScrap: 6,
    speed: 3.6, turn: 7, stop: 3, engage: [99, 99], rest: [.6, .8], poise: 56, stagger: .85, spacing: 2.6,
    orbit: { near: 4.2, far: 6.2, pace: .75, swap: [1.1, 1.6] }, hop: { speed: 9, time: .4, height: .7, word: 'シュタッ' },
    grow: { hp: .16, power: .07, speed: .08, haste: .04, fastest: .76 },
    landing: { word: 'スタッ', color: '#8ffff0', shake: .15, dust: 8, sound: 'dodge' }, gait: { walk: 11, run: 24, swing: .9, bend: .25, dust: 1, shake: 0 },
    joints: ['body', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'], debris: ['head', 'armL', 'armR', 'legL', 'legR', 'box', 'body'],
    poses: {
      drop: { armL: [-.4, 0, 1.4], armR: [-.4, 0, -1.4], legL: [-1.1], shinL: [1.5], legR: [-.3], shinR: [1.2] },
      idle: { body: [.16, 0, 0], head: [-.1, 0, 0], armL: [-.55, .25, .4], armR: [-.55, -.25, -.4], foreL: [-1.0], foreR: [-1.0], legL: [-.5, 0, .1], shinL: [.6], legR: [.2, 0, -.1], shinR: [.4], hipY: -.08 },
      run: { body: [.45, 0, 0], head: [-.35, 0, 0], armL: [1.0, 0, .4], armR: [1.0, 0, -.4], foreL: [-.15], foreR: [-.15] },
      hop: { body: [-.1, 0, 0], armL: [.2, 0, 1.0], armR: [.2, 0, -1.0], foreL: [-.4], foreR: [-.4], legL: [-1.0], shinL: [1.4], legR: [-.5], shinR: [1.2] },
      fall: { body: [-.25, 0, .25], head: [.3, .4, .2], armL: [.5, 0, .7], armR: [.4, 0, -.8], foreL: [-.2], foreR: [-.2], legL: [-1.5, .3, 0], shinL: [.5], hipY: -.74 },
      stagger: { body: [-.35, 0, .2], head: [.2, .3, .2], armL: [.2, 0, .9], armR: [.2, 0, -.9], legL: [-.5], shinL: [.7], legR: [.3], shinR: [.5], hipY: -.12 }
    },
    attacks: {
      dash: { // runs past you with both blades out, then skids to a stop
        when: [{ min: 3.2 }], weight: 1, needs: 'leg', shape: 'line', width: 2, length: 7.6, windup: .8, dmg: 14, push: .9, reach: 1.45, speed: 15, time: .42, rest: 1.1, go: 'シュバッ', hop: true,
        slash: { color: 0x8ffff0, size: 2.2, y: 1.1 }, trail: [0x8ffff0, 0xffffff],
        poses: {
          windup: { body: [.8, 0, 0], head: [-.6, 0, 0], armL: [1.2, 0, .35], armR: [1.2, 0, -.35], foreL: [-.2], foreR: [-.2], legL: [-1.2], shinL: [1.5], legR: [.4], shinR: [.7], hipY: -.32 },
          strike: { body: [.6, 0, 0], head: [-.45, 0, 0], armL: [-.5, 0, 1.4], armR: [-.5, 0, -1.4], foreL: [-.1], foreR: [-.1] },
          rest: { body: [.35, .3, 0], head: [.2, 0, 0], armL: [.1, 0, .5], armR: [.1, 0, -.5], foreL: [-.3], foreR: [-.3], legL: [-.8, 0, .25], shinL: [.7], legR: [.5, 0, -.25], shinR: [.5], hipY: -.24 }
        }
      },
      slash: { // first cut
        when: [{ limbs: true, max: 3.4 }], weight: 2, shape: 'fan', radius: 2.9, reach: 2.9, angle: 1.0, windup: .6, at: .07, dmg: 9, push: .3, rest: .7, light: true, word: 'シュッ', then: 'cross', thenWithin: 4.4, hop: true,
        slash: { color: 0x8ffff0, size: 2.8, tilt: .15, y: 1.2 },
        poses: { windup: { body: [.05, .7, 0], arm: [-1.4, 1.2, 0], fore: [-.6], other: [-.3, 0, -.5], legL: [-.4], shinL: [.5], legR: [.4], shinR: [.3], hipY: -.08 }, strike: { body: [.25, -.8, 0], arm: [-1.35, -1.1, 0], fore: [-.1], other: [.4, 0, -.5], legL: [-.8], shinL: [.6], legR: [.5], shinR: [.3], hipY: -.14 } }
      },
      cross: { // second cut, only ever follows the first
        when: [], weight: 0, shape: 'fan', radius: 3.1, reach: 3.1, angle: .8, windup: .42, at: .07, dmg: 12, push: 1.1, rest: 1.1, light: true, word: 'ズバッ', hop: true,
        slash: { color: 0xffffff, size: 3.1, tilt: -.8, y: 1.3 },
        poses: { windup: { body: [.15, .6, 0], arm: [-.4, .9, .3], fore: [-.5], other: [.4, 0, -.5], legL: [-.6], shinL: [.9], legR: [.3], shinR: [.7], hipY: -.2 }, strike: { body: [-.1, -.6, 0], arm: [-2.4, -.7, 0], fore: [-.1], other: [.4, 0, -.6], hipY: .05 }, rest: { body: [.3, -.3, 0], head: [.2, 0, 0], arm: [-.5, -.3, .1], fore: [-.3], legL: [-.6], shinL: [.7], legR: [.4], shinR: [.5], hipY: -.18 } }
      },
      kick: { // what it does once both arms are gone
        when: [{ limbs: false, max: 3.2 }], weight: 2, shape: 'fan', radius: 2.4, reach: 2.4, angle: .7, windup: .65, at: .08, dmg: 11, push: 1.3, rest: 1, light: true, word: 'ドカッ', hop: true,
        poses: { windup: { body: [.3, 0, 0], legL: [.7], shinL: [1.3], legR: [-.3], shinR: [.5], hipY: -.12 }, strike: { body: [-.45, 0, 0], legL: [-1.7], shinL: [.05], legR: [.1], shinR: [.1] } }
      }
    }
  }
};
