// The run of fights. After the last one they repeat from fight number REPEAT_FROM, and the robots keep getting tougher.
// robots: names from robots.js. find: an arm waiting on the workbench after you win.
// A robot that has a fight of its own here is always met alone first, even in a saved game that was already past that fight.
'use strict';
const FIGHTS = [
  { robots: ['loader'] },
  { robots: ['courier'] },
  { robots: ['welder'] },
  { robots: ['loader', 'courier'] },
  { robots: ['welder', 'courier'], find: 'trackerEyes' },
  { robots: ['loader', 'welder'] },
  { robots: ['loader', 'courier', 'welder'] },
  { robots: ['foreman'] }
];
const REPEAT_FROM = 4;
const TIPS = [
  'Red ground shows where the next hit lands. Dodge out of it.',
  "After a big smash, the Loader's fist sticks in the ground. That is your chance.",
  'Human arms help you heal if you keep out of trouble for a few seconds.',
  'The Courier leaves itself open right after a dash or a second cut.',
  'A robot that loses a leg falls over, then limps. It can no longer charge or dash.',
  'The Welder overheats after a big shock. Hit it while it steams.',
  'The Volt arm freezes robots, but not the Welder. It is made for electricity.',
  'Dodge at the last moment to slow time down.',
  "A robot without its head can't see you. It swings at where it last heard you.",
  'A robotic head has a power of its own, but no room for robotic eyes and ears.',
  "The Foreman's magnet only pulls on robotic parts. A human body doesn't feel it.",
  "When the Foreman stamps, its foot sticks for a moment. Hit that leg.",
  "Stay close to the Foreman's body and its big swing goes over you."
];
