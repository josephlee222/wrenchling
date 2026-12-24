// The Foreman, boss of the scrapyard. Run by giant.js, which adds these to what robots.js explains:
//
// feet:    where each leg joins the deck (hip) and where it likes to stand (home). pair: feet that step together. limb: the leg you can break.
// bones:   length of the two halves of a leg. posture: height, pitch and roll of the deck in each state.
// limbs:   breaks: worn down and broken instead of torn off. last: hidden until the cab gives out, then tearing it off ends the fight.
// hook:    where the magnet hangs: [angle from straight ahead, distance, height]. Angles flip with the side it attacks from.
// downTime: seconds the cab stays down after the first leg breaks. guard: the share of the cab's health you can't get below until it is down for good.
// opens:   the first attack of each phase, so you always get to see it.
// attacks: phase: 1 = all legs, 2 = one broken, 3 = both broken. aim 'you': follows you, no further than `far` from the middle.
//          inner: safe distance close to its body. carry: it picks up a wreck and throws it, landing at time `at`.
//          foot: it stamps with its nearest leg. stuck: extra damage to that leg while it rests.
//          pull: drags you in, faster for every robotic part you wear. hook: magnet positions, 'over' is above the target.
'use strict';
ROBOTS.foreman = {
  name: 'Foreman', plural: 'Foremen', giant: true, grounded: true, build: makeForeman,
  intro: "The Foreman's cab is too high to reach. Break a front leg to bring it down.",
  outro: ' That was the last new fight for now. From here they repeat, and keep getting tougher.',
  guide: { up: 'Hit a front leg until it breaks.', down: 'The cab is down. Hit it!', rise: 'It is getting back up. Break the other leg!', fallen: "It can't get up any more. Go for the cab!", beaten: 'Get to the magnet and press [Tear|<tear>]!', high: 'The cab is too high. Break a front leg first.' },
  hp: { body: 620, legL: 215, legR: 215 }, radius: 2.2, block: 2, core: 'core', stand: 3.3, eye: 0xfff0b0, tearAt: [1.25, 4.2],
  panel: ['legR', 'body', 'legL'], bodyLabel: 'Cab', shutLabel: 'Too high', cam: { dist: 3.4, h: 1.0, look: 1.1, mid: .34, wide: { dist: 4.4, h: .6, look: 2.1, mid: .34 } },
  limbs: {
    legL: { label: 'Leg', leg: true, breaks: true, root: 'loFL', tip: 'loFL', mid: 'loFL', side: 1 },
    legR: { label: 'Leg', leg: true, breaks: true, root: 'loFR', tip: 'loFR', mid: 'loFR', side: -1 },
    magnet: { label: 'Magnet', last: true, drop: 'magnet', root: 'magnet', tip: 'magnet', mid: 'magnet', side: 1, shrink: .22 }
  },
  feet: [
    { n: 'FL', hip: [1.3, 1.1], home: [2.6, 2.3], pair: 0, limb: 'legL' }, { n: 'FR', hip: [-1.3, 1.1], home: [-2.6, 2.3], pair: 1, limb: 'legR' },
    { n: 'BL', hip: [1.3, -1.1], home: [2.5, -2.5], pair: 1 }, { n: 'BR', hip: [-1.3, -1.1], home: [-2.5, -2.5], pair: 0 }
  ],
  bones: [2.4, 2.6], ankle: .3,
  posture: { up: [3.3, 0, 0], limp: [3.1, .05, .1], kneel: [1.75, .3, .16], fallen: [1.65, .34, 0], beaten: [1.45, .4, .08] },
  hook: { idle: [0, 4.6, 3.1], down: [.5, 4.6, 1.0], beaten: [0, 4.2, .35], speed: 5 },
  downTime: 7, guard: .5, lame: 0, leash: 6.5, wreckScrap: 2,
  enter: { from: [-30, -22], near: [-15, -11], to: [0, -4], time: 5, quick: 2.4 },
  looseHp: 1, scrap: 40, tornScrap: 10, smashedScrap: 0,
  speed: 1.7, turn: 1.7, aimTurn: 2.4, stop: 3.6, engage: [99, 99], rest: [.5, .7], poise: Infinity, stagger: 1, spacing: 4,
  grow: { hp: .03, power: .01, speed: 0, haste: .008, fastest: .8 },
  gait: { walk: 0, run: 0, swing: 0, bend: 0, bob: 0, dust: 0, shake: 0 },
  joints: ['body', 'head'], debris: ['head', 'body', 'boom', 'cable', 'upFL', 'upFR', 'upBL', 'upBR', 'loFL', 'loFR', 'loBL', 'loBR', 'footFL', 'footFR', 'footBL', 'footBR'],
  poses: { idle: { body: [.06, 0, 0] }, stagger: { body: [.2, 0, .1], head: [.1, 0, 0] } },
  opens: { 1: 'toss', 2: 'barrage', 3: 'spin' },
  attacks: {
    toss: {
      when: [{ phase: [1, 2, 3] }], weight: 1.1, shape: 'circle', radius: 2.3, aim: 'you', far: 12, windup: 1.5, at: .55, dmg: 18, push: 1.1, rest: .9, word: 'ガッシャーン', carry: true,
      hook: { windup: [[.42, [2.5, 4.6, 1.0]], [1, [2.1, 4.4, 5.4]]], strike: [.1, 4.6, 5.2] }, poses: { windup: { body: [-.1, .35, 0] }, strike: { body: [.15, -.2, 0] } }
    },
    barrage: { // three in a row once it is angry
      when: [{ phase: [2, 3], min: 3 }], weight: 1.2, shape: 'circle', radius: 2.1, aim: 'you', far: 12, windup: 1.2, at: .5, dmg: 14, push: 1, rest: .2, word: 'ガシャン', carry: true, then: 'barrage2', thenWithin: 99,
      hook: { windup: [[.42, [2.5, 4.6, 1.0]], [1, [2.1, 4.4, 5.2]]], strike: [.1, 4.6, 5] }, poses: { windup: { body: [-.1, .35, 0] }, strike: { body: [.15, -.2, 0] } }
    },
    stomp: {
      when: [{ phase: [1, 2], max: 5.4 }], weight: 1.4, shape: 'circle', radius: 1.9, aim: 'you', far: 4.4, windup: 1.0, at: .1, dmg: 16, push: 1.2, rest: 1.5, word: 'ズシン', foot: true, stuck: 1.4,
      poses: { windup: { body: [.12, 0, 0] }, strike: { body: [.25, 0, 0] } }
    },
    sweep: {
      when: [{ phase: [1, 2, 3], max: 7.5 }], weight: .8, shape: 'fan', radius: 6.6, reach: 6.8, inner: 2.6, angle: 1.35, windup: 1.2, at: .16, dmg: 16, push: 1.9, rest: 1.2, word: 'ブォンッ', slash: { color: 0xffffff, size: 6.4, y: .9 },
      hook: { windup: [[1, [1.75, 5.5, 1.0]]], strike: [-1.75, 5.5, .8], swing: .34 }, poses: { windup: { body: [0, .5, 0] }, strike: { body: [.1, -.5, 0] } }
    },
    slam: { // the magnet pulls at anything robotic, then drops
      when: [{ phase: [2, 3], max: 11 }], weight: 1.5, shape: 'circle', radius: 2.7, aim: [4.6, 4.6], windup: 2.0, at: .13, dmg: 22, push: 1.4, rest: 1.7, word: 'ドゴォン', pull: 1.35,
      hook: { windup: [[1, ['over', 4.2]]], strike: ['over', .2], rest: ['over', .2] }, poses: { windup: { body: [-.05, 0, 0] }, strike: { body: [.2, 0, 0] } }
    },
    spin: { // on the ground it swings the magnet right round
      when: [{ phase: [3], max: 6 }], weight: 1.2, shape: 'circle', radius: 5.6, aim: 'self', windup: 1.35, at: .2, dmg: 17, push: 1.8, rest: 2.3, word: 'ブォォン', slash: { color: 0xffffff, size: 5.6, y: .9 },
      hook: { windup: [[1, [2.6, 4.4, 1.2]]], strike: [-3.6, 5.0, .8], swing: .45, rest: [-3.6, 4.6, .5] }, poses: { windup: { body: [0, .5, 0] }, strike: { body: [.1, -.5, 0] } }
    }
  }
};
for (const [n, then] of [['barrage2', 'barrage3'], ['barrage3', null]]) ROBOTS.foreman.attacks[n] = { ...ROBOTS.foreman.attacks.barrage, when: [], weight: 0, windup: 1.0, rest: then ? .2 : 1.6, then };
