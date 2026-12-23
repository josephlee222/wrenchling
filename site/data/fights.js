// The run of fights. After the last entry, the last one repeats and the robots keep getting tougher.
// robots: names from robots.js. find: an arm waiting on the workbench after you win.
'use strict';
const FIGHTS = [
  { robots: ['loader'] },
  { robots: ['courier'] },
  { robots: ['loader', 'courier'] },
  { robots: ['courier', 'courier'] },
  { robots: ['loader', 'loader'] },
  { robots: ['loader', 'courier', 'loader'] }
];
const TIPS = [
  'Red ground shows where the next hit lands. Dodge out of it.',
  "After a big smash, the Loader's fist sticks in the ground. That is your chance.",
  'Human arms help you heal if you keep out of trouble for a few seconds.',
  'The Courier leaves itself open right after a dash or a second cut.',
  'A robot that loses a leg falls over, then limps. It can no longer charge or dash.',
  'Dodge at the last moment to slow time down.'
];
