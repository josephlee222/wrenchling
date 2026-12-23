// Every arm the boy can wear. To add one: write its look in art.js, its moves in moves.js, then an entry here.
// Nothing else needs to change: the buttons, workbench, repairs, finishers and saves all read this list.
'use strict';
const ARMS = {
  human: {
    name: 'Human', power: 0, starter: true, heals: 2.2,            // heals: health per second when out of trouble
    build: humanArm, holdsTool: true,                              // carries the wrench in the right hand
    moves: { L: 'fist', R: 'wrench' }, icon: { L: 'fist', R: 'wrench' }, label: { L: 'Human', R: 'Wrench' }, color: '#fff7e6', pick: '#ffd9b3',
    about: { L: 'Costs no power, and helps you heal during a fight.', R: 'Human, with your wrench. Three swings, the last one is heavy.' },
    finisher: { L: [[0, 2.2], [1, 2.2]], R: [[0, 1.7], [2, 2]] }   // [step in moves.js, damage multiplier]
  },
  swift: {
    name: 'Swift', power: 1, build: swiftArm, moves: 'swift', icon: 'swift', color: '#7fe6da', snap: 'cut',
    about: 'Swift: hold the button for a fast run of cuts. Best at cutting arms loose.',
    bonus: { limb: 1.5 }, wear: .6, spare: 15,                     // wear: condition lost per point of damage taken
    finisher: [[0, 1.3], [1, 1.3], [2, 1.3], [3, 1.3], [4, 1.3], [5, 1.3]],
    idle: { arm: [.25, .2, .42], fore: [-.75] }, run: { arm: [.9, 0, .35], fore: [-.2] },
    lesson: { text: 'Hold the teal button for a run of cuts.', step: 4 } // shown until you reach this step of the combo
  },
  breaker: {
    name: 'Breaker', power: 2, build: (mat, side) => breakerArm(mat, side, .5), moves: 'breaker', icon: 'breaker', color: '#ff7f1f',
    about: 'Breaker: hold the button to charge, let go to slam. Slow, but hits everything near you.',
    bonus: { body: 1.25 }, wear: .6, spare: 15,
    charge: { min: .24, full: .8, max: 2.4, power: 1.7, walk: 1.9 }, // seconds to start, to fill, to give up; extra damage at full
    finisher: [[0, 3.4]], last: true,                              // last: this arm ends the finisher
    swing: .55, idle: { arm: [-.3, 0, .32], fore: [-.45], breathes: true },
    lesson: { text: 'Hold the orange button to charge, let go to slam.', charge: .6 }
  }
};
const POWER = 3;    // what the human torso can supply
const REPAIR = 8;   // condition restored per scrap
const FINISHERS = { 'breaker,swift': 'Cyclone Crusher', 'swift': 'Thousand Cuts', 'breaker': 'Yard Breaker', '': 'Wrench Rush' }; // by the robotic arms worn, in alphabetical order
const EXTRA = Object.keys(ARMS).filter(k => !ARMS[k].starter);  // every arm that has to be earned
const sided = (v, s) => v && typeof v === 'object' && !Array.isArray(v) && ('L' in v) ? v[s] : v;
