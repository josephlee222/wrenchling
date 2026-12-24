// The places on the boy's body that take a part, and everything all parts have in common.
// To add a new place: make its list of parts in its own file, then add a line to SLOTS.
// On the workbench each place gets a tag, from top to bottom in this order. side: which edge of the screen (his right arm is on your
// left), at: the joint its line points to, dot: how far from that joint, look: the pose from moves.js that shows it off, turn: how far
// he turns, zoom and high: how close the camera comes, and the height it looks at.
// pair: tear off one, and he builds its twin. many: say "them" instead of "it". from: where a new part flies in from when he puts it on.
'use strict';
const SLOTS = {
  head: { name: 'Head', list: HEADS, noun: 'head', one: 'head', side: 'left', at: 'head', dot: [-.05, .52, .05], look: 'showHead', turn: .1, zoom: .66, high: 1.14, from: [0, .7, 0] },
  eyes: { name: 'Eyes', list: EYES, noun: 'eyes', one: 'eyes', many: true, side: 'left', at: 'head', dot: [-.1, .21, .27], look: 'showEyes', turn: .22, zoom: .66, high: 1.14, from: [0, 0, .7] },
  ears: { name: 'Ears', list: EARS, noun: 'ears', one: 'ears', many: true, side: 'right', at: 'head', dot: [.3, .24, 0], look: 'showEars', turn: -.3, zoom: .66, high: 1.14, from: [0, .5, -.3] },
  R: { name: 'Right arm', list: ARMS, noun: 'arm', one: 'arm', side: 'left', at: 'foreR', look: 'showR', turn: .5 },
  L: { name: 'Left arm', list: ARMS, noun: 'arm', one: 'arm', side: 'right', at: 'foreL', look: 'showL', turn: -.35 },
  legs: { name: 'Legs', list: LEGS, noun: 'legs', one: 'leg', pair: true, side: 'right', at: 'shinL', look: 'showLegs', turn: 0 }
};
const POWER = 3;    // what the human torso can supply
const REPAIR = 8;   // condition restored per scrap
const PARTS = {}, SLOT_OF = {}; for (const s in SLOTS) for (const k in SLOTS[s].list) { PARTS[k] = SLOTS[s].list[k]; SLOT_OF[k] = SLOTS[s]; }
const EXTRA = Object.keys(PARTS).filter(k => !PARTS[k].starter);  // every part that has to be earned
const starterFor = s => Object.keys(SLOTS[s].list).find(k => SLOTS[s].list[k].starter);
const itOf = k => SLOT_OF[k].pair || SLOT_OF[k].many ? 'them' : 'it';
const oneOf = k => `${SLOT_OF[k].many ? '' : 'a '}${PARTS[k].name} ${SLOT_OF[k].one}`; // "a Breaker arm", "Volt eyes"
const sided = (v, s) => v && typeof v === 'object' && !Array.isArray(v) && ('L' in v) ? v[s] : v;
