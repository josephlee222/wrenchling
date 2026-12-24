// Every arm the boy can wear. To add one: write its look in art-worn.js, its moves in moves.js, then an entry here.
// Nothing else needs to change: the buttons, workbench, repairs, finishers and saves all read this list.
'use strict';
const ARMS = {
  human: {
    name: 'Human', power: 0, starter: true, heals: 2.2,            // heals: health per second when out of trouble
    build: humanArm, holdsTool: true,                              // carries the wrench in the right hand
    moves: { L: 'fist', R: 'wrench' }, icon: { L: 'fist', R: 'wrench' }, label: { L: 'Human', R: 'Wrench' }, color: '#fff7e6', pick: '#ffd9b3',
    pro: { L: 'Free, and heals you a little during fights.', R: 'Free, heals you a little, and every third swing is heavy.' }, con: { L: 'Light punches.', R: 'Slower than Swift, lighter than Breaker.' },
    finisher: { L: [[0, 2.2], [1, 2.2]], R: [[0, 1.7], [2, 2]] }   // [step in moves.js, damage multiplier]
  },
  swift: {
    name: 'Swift', power: 1, build: swiftWorn, moves: 'swift', icon: 'swift', color: '#7fe6da', snap: 'cut',
    pro: 'Hold for a run of fast cuts. Best at cutting limbs loose.', con: 'Each cut is weak against the body.',
    bonus: { limb: 1.5 }, wear: .6, spare: 15,                     // wear: condition lost per point of damage taken
    finisher: [[0, 1.3], [1, 1.3], [2, 1.3], [3, 1.3], [4, 1.3], [5, 1.3]],
    idle: { arm: [-.1, .1, .3], fore: [-.7] }, run: { arm: [.9, 0, .35], fore: [-.2] },
    lesson: { text: 'Hold [the teal button|<arm>] for a run of cuts.', step: 4 } // shown until you reach this step of the combo
  },
  breaker: {
    name: 'Breaker', power: 2, build: breakerWorn, moves: 'breaker', icon: 'breaker', color: '#ff7f1f',
    pro: 'Hold to charge, let go to slam everything near you.', con: 'Slow, and takes 2 power.',
    bonus: { body: 1.25 }, wear: .6, spare: 15,
    charge: { min: .24, full: .8, max: 2.4, power: 1.7, walk: 1.9 }, // seconds to start, to fill, to give up; extra damage at full
    finisher: [[0, 3.4]], last: true,                              // last: this arm ends the finisher
    swing: .8, idle: { arm: [-.45, .1, .22], fore: [-.8], breathes: true },
    lesson: { text: 'Hold [the orange button|<arm>] to charge, let go to slam.', charge: .6 }
  },
  volt: {
    name: 'Volt', power: 2, build: voltWorn, moves: 'volt', icon: 'volt', color: '#ffe14d', snap: 'volt', crackle: true, // crackle: small sparks at the hand
    pro: 'Hold to zap from a distance. Every fourth zap freezes a robot and jumps to the others.', con: 'Weak hits, and takes 2 power.',
    wear: .6, spare: 15,
    finisher: [[0, 2], [1, 2], [2, 2], [3, 3]], last: true,
    idle: { arm: [-.5, .1, .2], fore: [-.95], breathes: true }, run: { arm: [.35, 0, .3], fore: [-.75] },
    lesson: { text: 'Hold [the yellow button|<arm>]. The fourth zap freezes them.', step: 3 }
  },
  magnet: {
    name: 'Magnet', power: 2, build: magnetWorn, moves: 'magnet', icon: 'magnet', color: '#ff7d6e',
    pro: 'Pulls light robots to you, and you to heavy ones. You can tear loose limbs from far away.', con: 'Slow between pulls, and takes 2 power.',
    wear: .6, spare: 15, tear: 7.5,                                // tear: how far away a loose limb can be
    finisher: [[0, 1.5], [1, 2], [2, 2.6]], last: true,
    idle: { arm: [-.4, .1, .2], fore: [-.8], breathes: true }, run: { arm: [.3, 0, .3], fore: [-.8] },
    lesson: { text: 'Hold [the red button|<arm>]: a pull, then two heavy punches.', step: 2 }
  }
};
const FINISHERS = { 'breaker,swift': 'Cyclone Crusher', 'swift': 'Thousand Cuts', 'breaker': 'Yard Breaker', 'volt': 'Thunder Rush', 'swift,volt': 'Storm Blades', 'breaker,volt': 'Thunder Breaker', 'magnet': 'Scrap Magnet', 'magnet,swift': 'Blade Magnet', 'magnet,volt': 'Electromagnet', 'breaker,magnet': 'Wrecking Yard', '': 'Wrench Rush' }; // by the robotic arms worn, in alphabetical order
