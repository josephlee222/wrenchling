// Every pair of legs the boy can wear. To add one: write its look in art-parts.js, then an entry here.
// pro, con: shown on the workbench.
// run:    running speed. lean: how far he leans into a run. step: dust and shake of each footstep.
// dodge:  speed, time: how far and how long. safe: seconds he can't be hit. wait: seconds until the next one.
//         extra: more dodges allowed straight after. stomp: a shockwave when he lands.
// tough:  share of damage taken. steady: hits don't knock him back or interrupt him.
'use strict';
const LEGS = {
  humanLegs: {
    name: 'Human', power: 0, starter: true, heals: .4, build: humanLeg, icon: 'boot', color: '#c9d6f2', pick: '#ffd9b3',
    pro: 'Free, and heals you a little during fights.', con: 'Just a plain dodge.',
    run: 5.4, lean: 1, step: { dust: 1, shake: 0 }, dodge: { speed: 9.6, time: .34, safe: .36, wait: .5 }
  },
  swiftLegs: {
    name: 'Swift', power: 1, build: swiftLeg, icon: 'runner', color: '#7fe6da', snap: 'cut',
    pro: 'Faster running, and two dodges in a row.', con: 'Hits still knock you back.',
    wear: .5, spare: 15,
    run: 6.9, lean: 1.4, step: { dust: 1, shake: 0 }, dodge: { speed: 11.4, time: .34, safe: .38, wait: .55, extra: 1 },
    lesson: '[Tap dodge|Press <dodge>] twice in a row with your Swift legs.'
  },
  breakerLegs: {
    name: 'Breaker', power: 1, build: breakerLeg, icon: 'stomper', color: '#ff7f1f',
    pro: 'Hits never knock you back, and every dodge ends in a stomp.', con: 'Slower running.',
    wear: .5, spare: 15,
    run: 4.7, lean: .8, step: { dust: 2, shake: .03 }, tough: .85, steady: true,
    dodge: { speed: 8.4, time: .34, safe: .36, wait: .6, stomp: { radius: 2.5, dmg: 12, poise: 26, word: 'ズンッ' } },
    lesson: 'Dodge towards a robot. Your Breaker legs stomp when you land.'
  }
};
const BROKEN_LEGS = { run: 4.3, lean: 1, step: { dust: 1, shake: 0 }, dodge: { speed: 8, time: .34, safe: .34, wait: .6 } }; // robotic legs that need repair
