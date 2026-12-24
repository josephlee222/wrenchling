// Set-ups: one part puts a robot in a bad spot, and another part makes the most of it. setups.js runs whatever is listed here.
// To add one: write an entry. Nothing else needs to change: the hints, the glowing button and the workbench all read this list.
//
// when:   the state the robot has to be in. The states are at the bottom of this file.
// from:   parts that can put a robot in that state, and by: parts that make the most of it. Any part in any place counts.
// step:   only this step of the attack does it (leave out for every step).
// damage: extra damage for the hit. body: the same, but for hits on the body, when that differs.
// loosen: the limb he aims at comes loose at once.
// fling:  the robot is thrown at the nearest other robot, or into the ground if it is alone.
//         damage: to the one that is thrown, others: to each one it lands on, radius: how close they have to be, time: seconds in the air.
// ends:   the state is used up by the hit. gain: finisher meter.
// name:   shown when it works. tip: the workbench and pause screens explain it. cue: the first time a robot is ready for it.
'use strict';
const SETUPS = {
  shatter: {
    name: 'Shatter!', when: 'frozen', from: ['volt'], by: ['breaker', 'breakerHead'], loosen: true, body: 1.6, gain: 14, sparks: [0xffe14d, 0xffffff],
    tip: 'Freeze a robot, then slam or headbutt a limb. It comes loose at once.', cue: 'Frozen! Hit a limb hard and it comes loose at once.'
  },
  shred: {
    name: 'Shred!', when: 'pulled', from: ['magnet'], by: ['swift'], damage: 2, gain: 0, sparks: [0x8ffff0, 0xff8a7a],
    tip: 'Pull a robot in, then cut it at once. Swift cuts do double damage.', cue: 'Off balance! Swift cuts do double damage now.'
  },
  fling: {
    name: 'Throw!', when: 'dazed', from: ['breaker', 'breakerHead', 'breakerLegs'], by: ['magnet'], step: 0, fling: { damage: 34, others: 40, radius: 2.4, time: .5 }, ends: true, gain: 14, sparks: [0xff8a7a, 0xffc928],
    tip: 'Knock a robot off balance, then pull it. It flies into the others.', cue: 'It is off balance! Pull it with the magnet to throw it.'
  },
  shortCircuit: {
    name: 'Short circuit!', when: 'cut', from: ['swift'], by: ['volt'], damage: 2, gain: 0, sparks: [0xffe14d, 0x8ffff0],
    tip: 'Cut the same spot four times, then zap it. Bare wires take double damage.', cue: 'The wires are bare! Zap that spot for double damage.'
  }
};
// What a robot can be in. on: is robot r in that state, looking at one part of it. clear: how to end it early.
const CUT = { cuts: 4, time: 5 };  // how many blade hits on one spot lay the wires bare, and for how many seconds
const PULLED = 1.1;                // seconds a robot stays off balance after the magnet brings you together
const STATES = {
  frozen: { on: r => r.st === 'frozen' },
  pulled: { on: r => r.pulled > G.time },
  dazed: { on: r => r.st === 'stagger' && !r.stun && !r.brief && !(r.flung > G.time), clear: r => { r.flung = G.time + 4; } },
  cut: { on: (r, part) => r.open?.[part] > G.time }
};
