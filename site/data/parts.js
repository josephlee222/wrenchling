// The places on the boy's body that take a part, and everything arms and legs have in common.
// To add a new place, such as the head: make its list of parts in its own file, then add a line to SLOTS.
// On the workbench each place gets a tag. side: which edge of the screen (his right arm is on your left), at: the joint its
// line points to, look: the pose from moves.js that shows it off, turn: how far he turns. There is room for four tags a side.
'use strict';
const SLOTS = {
  L: { name: 'Left arm', list: ARMS, noun: 'arm', one: 'arm', side: 'right', at: 'foreL', look: 'showL', turn: -.35 },
  R: { name: 'Right arm', list: ARMS, noun: 'arm', one: 'arm', side: 'left', at: 'foreR', look: 'showR', turn: .5 },
  legs: { name: 'Legs', list: LEGS, noun: 'legs', one: 'leg', pair: true, side: 'right', at: 'shinL', look: 'showLegs', turn: 0 } // pair: tear off one, and he builds its twin
};
const POWER = 3;    // what the human torso can supply
const REPAIR = 8;   // condition restored per scrap
const PARTS = {}, SLOT_OF = {}; for (const s in SLOTS) for (const k in SLOTS[s].list) { PARTS[k] = SLOTS[s].list[k]; SLOT_OF[k] = SLOTS[s]; }
const EXTRA = Object.keys(PARTS).filter(k => !PARTS[k].starter);  // every part that has to be earned
const starterFor = s => Object.keys(SLOTS[s].list).find(k => SLOTS[s].list[k].starter);
const sided = (v, s) => v && typeof v === 'object' && !Array.isArray(v) && ('L' in v) ? v[s] : v;
