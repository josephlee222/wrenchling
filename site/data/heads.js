// Every head, pair of eyes and pair of ears the boy can wear. To add one: write its look in art-worn.js, then an entry here.
// pro, con: shown on the workbench. where: how to get it, if no robot carries it.
// closes: places this part leaves no room for. A robotic head is all in one piece, so it can't hold robotic eyes or ears.
// use:    a head with a button of its own. move: its attack in moves.js, wait: seconds until the next one, safe: seconds he can't be hit.
//
// What a part lets him notice. Any part in any place can have these, and senses.js runs them:
// sees:   robots and hidden things glow through walls, up to this many metres away. dark: he can see in unlit places.
// weak:   shows a weak spot on every robot. bonus: extra damage there, every: seconds until it moves, far: how close he has to be.
// hears:  how far away he can hear things that are buried. warns: an arrow shows where an attack comes from,
//         and time slows down just before it lands. slow: how slow, time: for how long.
'use strict';
const HEADS = {
  humanHead: {
    name: 'Human', power: 0, starter: true, build: humanHead, icon: 'face', color: '#fff7e6', pick: '#ffd9b3',
    pro: 'Free, and the only head that can hold robotic eyes and ears.', con: 'No power of its own.'
  },
  breakerHead: {
    name: 'Breaker', power: 1, build: breakerHead, icon: 'butt', color: '#ff7f1f', closes: ['eyes', 'ears'],
    pro: 'Adds a headbutt button. He charges in and knocks a robot off balance.', con: 'No room for robotic eyes or ears.',
    wear: .5, spare: 15, use: { move: 'headbutt', wait: 4.5, safe: .32 }, lesson: 'Press [the small orange button|<head>] to charge in head first.'
  }
};
const EYES = {
  humanEyes: {
    name: 'Human', power: 0, starter: true, icon: 'eye', color: '#fff7e6', pick: '#ffd9b3',
    pro: 'Free.', con: 'Can only see what is in front of him.'
  },
  voltEyes: {
    name: 'Volt', power: 1, build: voltEyes, icon: 'visor', color: '#ffe14d', snap: 'volt',
    pro: 'Robots and hidden things glow through walls, and he can see in the dark.', con: 'No extra damage.',
    wear: .5, spare: 15, sees: 32, dark: true
  },
  trackerEyes: {
    name: 'Tracker', power: 1, build: trackerEyes, icon: 'scope', color: '#5fc48e', where: 'Buried somewhere in the scrapyard',
    pro: "Shows a robot's weak spot. Hits there do half as much again.", con: 'The weak spot keeps moving, so you have to change your aim.',
    wear: .5, spare: 15, weak: { bonus: 1.5, every: 6, far: 13 }, lesson: 'The green mark is a weak spot. Aim there for more damage.'
  }
};
const EARS = {
  humanEars: {
    name: 'Human', power: 0, starter: true, icon: 'ear', color: '#fff7e6', pick: '#ffd9b3',
    pro: 'Free.', con: 'No warning when a robot attacks from behind.'
  },
  swiftEars: {
    name: 'Swift', power: 1, build: swiftEars, icon: 'fins', color: '#7fe6da', snap: 'cut',
    pro: 'Points at attacks before they land and slows time for a moment. Hears what is buried.', con: 'No help with doing damage.',
    wear: .5, spare: 15, hears: 17, warns: { slow: .4, time: .32 }
  }
};
