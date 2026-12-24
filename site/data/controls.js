// Keyboard and mouse controls for playing on a computer. Touch controls are the on-screen buttons and need no list.
// Every action: keys: the physical keys that do it, named as browsers name them, so they sit in the same place on any keyboard layout.
//   mouse: a mouse button (0 left, 2 right). badge: what its on-screen button shows. say: how hints name it.
//   What an action does is in DO in pc.js. To move an action to another key, change it here and nowhere else.
'use strict';
const CONTROLS = {
  up: { keys: ['KeyW', 'ArrowUp'] },
  left: { keys: ['KeyA', 'ArrowLeft'] },
  down: { keys: ['KeyS', 'ArrowDown'] },
  right: { keys: ['KeyD', 'ArrowRight'] },
  armL: { mouse: 0, keys: ['KeyJ'], badge: 'Left click', say: 'the left mouse button' },
  armR: { mouse: 2, keys: ['KeyK'], badge: 'Right click', say: 'the right mouse button' },
  dodge: { keys: ['Space'], badge: 'Space', say: 'Space' }, // not Shift: tapping it five times makes Windows ask about Sticky Keys
  tear: { keys: ['KeyE'], badge: 'E', say: 'E' }, // also uses a workbench
  head: { keys: ['KeyF', 'KeyL'], badge: 'F', say: 'F' },
  finisher: { keys: ['KeyR'], badge: 'R', say: 'R' }, // the same as both arms at once, for touchpads that can't click both
  nextLimb: { keys: ['KeyT'], say: 'T' }, // the mouse wheel does this too
  nextRobot: { keys: ['KeyQ'], say: 'Q' },
  pause: { keys: ['Escape', 'KeyP'], badge: 'Esc', say: 'Esc' },
  confirm: { keys: ['Enter', 'NumpadEnter'] } // the big button of whichever screen is open
};

// The list on the pause screen
const CONTROLS_HELP = [
  ['W A S D', 'move'], ['Mouse', 'look around, and pick a limb to aim at in a fight'], ['Left and right button', 'left and right arm. Hold for more'],
  ['Space', 'dodge'], ['E', 'tear a loose limb, use a workbench'], ['F', 'a robotic head'], ['Both buttons, or R', 'finisher, when the yellow bar is full'], ['Wheel or T', 'next limb'], ['Q', 'next robot']
];

const MOUSE = {
  turn: .0028,          // how far the view turns for each step of the mouse, at the middle speed
  tilt: [-.24, .8],     // how far it can look up and down, around the usual height
  follow: 8,            // seconds before the view swings round behind him by itself again
  stick: .8,            // aiming: another limb has to be this much closer to the mouse to take over
  reach: .4,            // how far the mouse can stray from the limb he aims at, as a share of the screen's height
  settle: 3,            // how fast it comes back when the mouse is still
  wheel: 60, wheelWait: .11, // how much of a turn moves to the next limb, and the shortest time between two
  jump: 160,            // Windows sometimes reports one huge step: anything above this is cut off
  speeds: 9, speed: 5, perStep: 1.25 // the "Mouse speed" setting: how many steps, where it starts, how much each one changes
};

// Everything on screen is drawn larger on a big window: 1 up to this height and width, in pixels, and growing with it from there.
const SCREEN = { height: 700, width: 1000, most: 3 };
