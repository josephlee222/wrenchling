// The places on the boy's body that take a part, and everything arms and legs have in common.
// To add a new place, such as the head: make its list of parts in its own file, then add a line to SLOTS.
'use strict';
const SLOTS = {
  L: { name: 'Left arm', list: ARMS, noun: 'arm', one: 'arm' },
  R: { name: 'Right arm', list: ARMS, noun: 'arm', one: 'arm' },
  legs: { name: 'Legs', list: LEGS, noun: 'legs', one: 'leg', pair: true } // pair: tear off one, and he builds its twin
};
const POWER = 3;    // what the human torso can supply
const REPAIR = 8;   // condition restored per scrap
const PARTS = {}, SLOT_OF = {}; for (const s in SLOTS) for (const k in SLOTS[s].list) { PARTS[k] = SLOTS[s].list[k]; SLOT_OF[k] = SLOTS[s]; }
const EXTRA = Object.keys(PARTS).filter(k => !PARTS[k].starter);  // every part that has to be earned
const starterFor = s => Object.keys(SLOTS[s].list).find(k => SLOTS[s].list[k].starter);
const sided = (v, s) => v && typeof v === 'object' && !Array.isArray(v) && ('L' in v) ? v[s] : v;
