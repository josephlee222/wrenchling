// The scrapyard you explore: where you can walk, what stands in the way, who lives there and what is hidden in it.
// Run by yard.js, drawn by art-yard.js. Positions are metres: +x is east, +z is south, and the sea is in the north.
//
// places:  round yards. look: which walls stand round it. roads: straight ways between them (from, to, half their width).
// things:  everything you can hit. kind names an entry in KINDS below. `road` puts it across a road, `t` of the way along it.
//          id is how the save remembers it. shutFor: closes again while that group is fighting.
// ledges:  metal containers to climb with the Magnet arm: middle, width, depth and height. They face the middle of their place.
// finds:   things to pick up. on: the ledge they lie on.
// groups:  robots that belong together. level: how tough, like the number of a fight. after: only appears once that group is beaten or that
//          thing is open. drop: they fall from the sky. gives: comes back until you own this part, so you can never get stuck.
// goals:   what to do next, in order. A goal is over once you own the part, opened the thing or beat the group in `until`.
'use strict';
const KINDS = { // arm: the only part that works on it. hint: shown when you stand near. say: when you use the wrong arm
  crate: { hp: 12, r: .55, block: .85, top: .6, scrap: 4, again: true },
  drinks: { hp: 26, r: .6, block: 1.0, top: 1.2, cans: 2, again: true, hint: 'This drinks machine still works. Give it a good thump.' },
  wall: { hp: 46, r: .7, width: 5.4, top: 1.0, arm: 'breaker', falls: 'burst', hint: 'Cracked concrete. A Breaker arm could smash it.', say: 'Too solid. This needs a Breaker arm.' },
  cables: { hp: 46, r: .5, width: 5.4, top: 1.2, arm: 'swift', falls: 'flat', hint: 'A gate tied up with thick cable. Swift blades could cut it.', say: 'The cable is too tough. This needs a Swift arm.' },
  fuse: { hp: 20, r: .4, width: 5.8, top: 1.3, side: 3.3, arm: 'volt', falls: 'slide', hint: 'The fuse box is dead. A Volt arm could wake it up.', say: 'It needs electricity. Try a Volt arm.' },
  plate: { hp: 1, r: .3, top: 1.9, arm: 'magnet', reach: 6.2, hint: 'A steel plate, high up. A magnet could pull you to it.', say: 'Out of reach. This needs a Magnet arm.' }
};
const YARD = {
  start: { x: -30, z: 98 }, notice: 9.5, perPart: 1.3, least: 4.5, // robots see you from this far, less for every robotic part you wear
  places: {
    home: { name: 'Home yard', jp: '作業場', x: -30, z: 92, r: 11, look: 'tin' },
    lanes: { name: 'Container yard', jp: '集積場', x: -24, z: 58, r: 12, look: 'boxes' },
    power: { name: 'Power yard', jp: '変電所', x: 4, z: 42, r: 11, look: 'fence' },
    quay: { name: 'The quay', jp: '埠頭', x: 0, z: 0, r: 12.6 },
    shed: { name: 'Old garage', jp: '車庫', x: -48, z: 94, r: 4.5, look: 'tin' },
    stacks: { name: 'Car stacks', jp: '廃車', x: -46, z: 60, r: 7.5, look: 'tin' },
    store: { name: 'Cable store', jp: '倉庫', x: 23, z: 45, r: 5, look: 'fence' }
  },
  roads: {
    north: [-28.5, 83, -25.5, 69, 2.5], east: [-13.5, 53.5, -5, 46.5, 2.5], sea: [3.4, 32.5, 2, 11, 2.7],
    toShed: [-40, 93, -45, 94, 1.9], toStacks: [-35, 59, -40, 59.6, 2.2], toStore: [14, 43.4, 19, 44.3, 1.9]
  },
  benches: { home: [-23, 86.5], lanes: [-17.5, 51, 'wall'], power: [8.4, 37, 'cables'], quay: [8.4, -8.2, 'boss'] }, // where you stand, and what has to be open or beaten first
  things: [
    { id: 'wall', kind: 'wall', road: 'north', t: .45 }, { id: 'cables', kind: 'cables', road: 'east', t: .5 }, { id: 'gate', kind: 'fuse', road: 'sea', t: .25, shutFor: 'boss' },
    { id: 'shedWall', kind: 'wall', road: 'toShed', t: .5, width: 4.2 }, { id: 'stackCables', kind: 'cables', road: 'toStacks', t: .5, width: 4.8 }, { id: 'storeGate', kind: 'fuse', road: 'toStore', t: .45, width: 4.2, side: 2.5 },
    { kind: 'drinks', at: [-39, 97.5], face: 'home' }, { kind: 'drinks', at: [-1.2, 51.2], face: 'power' },
    ...[[-34, 99.5], [-32.7, 100.4], [-21.5, 96], [-38.6, 90], [-31, 65.6], [-32.4, 64.8], [-13.6, 62], [-20, 47.6], [-3, 36.4], [-4.2, 37.6], [7.2, 51.2], [-48.6, 96.6], [-50.6, 92], [-50.5, 63], [-44, 65.6], [-49.6, 56.4], [25.6, 47.4], [24.4, 42]].map(at => ({ kind: 'crate', at }))
  ],
  ledges: {
    home: { at: [-36.6, 84.4], w: 6.1, d: 2.5, h: 2.5, place: 'home', color: 0x4f8f8b }, lanes: { at: [-14.4, 64.6], w: 6.1, d: 2.5, h: 2.5, place: 'lanes', color: 0xd9a13b },
    power: { at: [11.2, 50], w: 6.1, d: 2.5, h: 2.5, place: 'power', color: 0xb5532f }, quay: { at: [-11, 6.4], w: 6.1, d: 2.5, h: 2.5, place: 'quay', color: 0x4a6391, exit: true }
  },
  finds: [
    { id: 'toy1', kind: 'toy', on: 'home' }, { id: 'toy2', kind: 'toy', at: [-49.6, 94.4] }, { id: 'toy3', kind: 'toy', at: [-50, 60] }, { id: 'toy4', kind: 'toy', at: [25.6, 45] }, { id: 'toy5', kind: 'toy', on: 'power' },
    { id: 'battery', kind: 'battery', on: 'lanes' }
  ],
  groups: {
    loader: { at: 'home', robots: [['loader', -28, 84.6]], level: 1, gives: 'breaker' },
    courier: { at: 'lanes', robots: [['courier', -24, 56]], level: 2, gives: 'swift' },
    welder: { at: 'power', robots: [['welder', 5, 41]], level: 3, gives: 'volt' },
    pack: { at: 'stacks', robots: [['courier', -46.5, 58], ['loader', -47.5, 62]], level: 3 },
    ambush: { at: 'power', robots: [['loader', 1, 45], ['courier', 7, 45]], level: 3, after: 'gate', drop: true },
    boss: { at: 'quay', robots: [['foreman', 0, -4]], level: 8, gives: 'magnet', boss: true },
    patrol: { at: 'lanes', robots: [['welder', -27, 56], ['courier', -21, 59]], level: 4, after: 'boss' },
    visitors: { at: 'home', robots: [['courier', -33, 91], ['courier', -26, 93]], level: 4, after: 'boss' }
  },
  goals: [
    { until: 'breaker', text: 'Tear an arm off the Loader by the north wall.', at: [-28, 84.6] },
    { until: 'wall', text: 'Fit the Breaker arm at a workbench, then smash the cracked wall.', wear: 'breaker', at: [-27.2, 76.7] },
    { until: 'swift', text: 'Tear an arm off the Courier in the container yard.', at: [-24, 56] },
    { until: 'cables', text: 'Fit the Swift arm at a workbench, then cut the gate in the east.', wear: 'swift', at: [-9.2, 50] },
    { until: 'volt', text: 'Tear an arm off the Welder in the power yard.', at: [5, 41] },
    { until: 'gate', text: 'Fit the Volt arm at a workbench, then zap the fuse box by the big gate.', wear: 'volt', at: [3, 29] },
    { until: 'boss', text: 'Go through the gate to the quay.', at: [0, 0] },
    { until: 'done', text: 'Fit the Magnet arm at the workbench here, then climb the blue container to get out.', wear: 'magnet', at: [-9, 5] }
  ],
  after: 'You can leave any time. Steel plates and side gates may still hide something.'
};
