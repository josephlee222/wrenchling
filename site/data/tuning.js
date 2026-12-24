// Upgrades. Two kinds share one way of writing down what they change:
//   TUNING: bought with scrap at the workbench. Every part has two steps, and each step is a choice between two.
//   TRAITS: what a part can come with when it is torn off cleanly. No two copies have to be the same.
//
// change: a list of [what, how, amount]. what: a path into the part's own entry in arms.js, legs.js or heads.js. A path that starts
//         with hits goes into its attacks in moves.js: hits.0 is the first step, hits.last the last one, hits.* all of them.
//         how: '*' times, '+' plus, '=' becomes, 'drop' takes that step out. Something the part doesn't have is left alone.
// To add an upgrade: write an entry. The workbench, saves and fights read these lists.
'use strict';
const TUNE_COST = [20, 35]; // scrap for the first and the second step. All of it comes back when you undo a choice
const TUNING = {
  breaker: [
    { quick: { name: 'Fast charge', text: 'Charges in two thirds of the time.', change: [['charge.full', '*', .67]] }, wide: { name: 'Wide slam', text: 'The slam reaches further around you.', change: [['hits.0.wide', '+', 1.3]] } },
    { crush: { name: 'Crusher', text: 'A full charge hits a quarter harder.', change: [['charge.power', '*', 1.4]] }, topple: { name: 'Toppler', text: 'Knocks robots off balance sooner.', change: [['hits.0.poise', '*', 1.6]] } }
  ],
  swift: [
    { long: { name: 'Longer blades', text: 'Cuts reach further.', change: [['hits.*.reach', '*', 1.25]] }, bare: { name: 'Wire cutter', text: 'Two cuts lay the wires bare, not four.', change: [['hits.*.cut', '*', 2]] } },
    { saw: { name: 'Limb saw', text: 'Limbs come loose sooner.', change: [['bonus.limb', '*', 1.2]] }, spin: { name: 'Big finish', text: 'The last spin does nearly double damage.', change: [['hits.last.dmg', '*', 1.8]] } }
  ],
  volt: [
    { third: { name: 'Quick freeze', text: 'Every third zap freezes, not every fourth.', change: [['hits.0', 'drop'], ['finisher', '=', [[0, 2.5], [1, 2.5], [2, 3]]], ['lesson.step', '=', 2], ['lesson.text', '=', 'Hold [the yellow button|<arm>]. The third zap freezes them.'], ['pro', '=', 'Hold to zap from a distance. Every third zap freezes a robot and jumps to the others.']] }, arc: { name: 'Long arc', text: 'Zaps from further away.', change: [['hits.*.reach', '*', 1.35]] } },
    { deep: { name: 'Deep freeze', text: 'Robots stay frozen for longer.', change: [['hits.last.stun', '+', .7]] }, leap: { name: 'Far jump', text: 'The shock jumps further and stays strong.', change: [['hits.last.chain', '*', 1.6], ['hits.last.pass', '=', .9]] } }
  ],
  magnet: [
    { cable: { name: 'Long cable', text: 'Pulls from further away.', change: [['hits.0.reach', '*', 1.4]] }, yank: { name: 'Hard yank', text: 'Pulled robots stay off balance longer.', change: [['hits.0.hold', '+', .7]] } },
    { fists: { name: 'Iron fist', text: 'Both punches hit a quarter harder.', change: [['hits.1.dmg', '*', 1.25], ['hits.2.dmg', '*', 1.25]] }, claw: { name: 'Long claw', text: 'Tears loose limbs from even further.', change: [['tear', '*', 1.5]] } }
  ],
  swiftLegs: [
    { dash: { name: 'Long dodge', text: 'Each dodge goes further.', change: [['dodge.speed', '*', 1.18]] }, run: { name: 'Fast run', text: 'Runs a little faster.', change: [['run', '*', 1.1]] } },
    { third: { name: 'Third dodge', text: 'Three dodges in a row.', change: [['dodge.extra', '+', 1], ['pro', '=', 'Faster running, and three dodges in a row.']] }, breath: { name: 'Quick breath', text: 'Ready to dodge again sooner.', change: [['dodge.wait', '*', .65]] } }
  ],
  breakerLegs: [
    { wide: { name: 'Wide stomp', text: 'The stomp reaches further.', change: [['dodge.stomp.radius', '*', 1.35]] }, hard: { name: 'Hard stomp', text: 'The stomp does nearly double damage.', change: [['dodge.stomp.dmg', '*', 1.8]] } },
    { plate: { name: 'Thick plates', text: 'Hits hurt you less.', change: [['tough', '*', .85]] }, spring: { name: 'Springs', text: 'Runs nearly as fast as human legs.', change: [['run', '*', 1.12], ['con', '=', 'A little slower than human legs.']] } }
  ],
  breakerHead: [
    { soon: { name: 'Quick neck', text: 'The headbutt is ready sooner.', change: [['use.wait', '*', .67]] }, far: { name: 'Long charge', text: 'Charges in from further away.', change: [['hits.0.lunge', '*', 1.5]] } },
    { skull: { name: 'Thick skull', text: 'The headbutt hits half as hard again.', change: [['hits.0.dmg', '*', 1.5]] }, brave: { name: 'Hard hat', text: 'Nothing can hurt you during the charge.', change: [['use.safe', '*', 2]] } }
  ],
  voltEyes: [
    { far: { name: 'Far sight', text: 'Sees through walls from further away.', change: [['sees', '*', 1.5]] }, sneak: { name: 'Ambusher', text: "Robots that haven't seen you take triple damage.", change: [['sneak', '+', 1]] } },
    { tough: { name: 'Thick glass', text: 'Wears out half as fast.', change: [['wear', '*', .5]] }, warm: { name: 'Warm lenses', text: 'Heals you a little during fights.', change: [['heals', '+', .8]] } }
  ],
  trackerEyes: [
    { sharp: { name: 'Sharp mark', text: 'Hits on the mark do even more.', change: [['weak.bonus', '+', .25], ['pro', '=', "Shows a robot's weak spot. Hits there do three quarters more."]] }, calm: { name: 'Calm mark', text: 'The mark moves less often.', change: [['weak.every', '*', 1.6]] } },
    { far: { name: 'Far mark', text: 'Finds weak spots from further away.', change: [['weak.far', '*', 1.5]] }, tough: { name: 'Thick glass', text: 'Wears out half as fast.', change: [['wear', '*', .5]] } }
  ],
  swiftEars: [
    { long: { name: 'Long warning', text: 'Time stays slow for longer.', change: [['warns.time', '*', 1.6]] }, far: { name: 'Far hearing', text: 'Hears buried things from further away.', change: [['hears', '*', 1.5]] } },
    { deep: { name: 'Deep calm', text: 'Time slows down even more.', change: [['warns.slow', '*', .65]] }, tough: { name: 'Thick fins', text: 'Wears out half as fast.', change: [['wear', '*', .5]] } }
  ]
};
// on: the kinds of part it can turn up on. power: only on parts that cost at least this much.
const TRAITS = {
  light: { name: 'Light', text: 'Costs one power less.', on: ['arm'], power: 2, change: [['power', '+', -1]] },
  sturdy: { name: 'Sturdy', text: 'Wears out half as fast.', on: ['arm', 'legs', 'head', 'eyes', 'ears'], change: [['wear', '*', .5]] },
  warm: { name: 'Warm', text: 'Heals you a little during fights.', on: ['arm', 'legs', 'head', 'eyes', 'ears'], change: [['heals', '+', .8]] },
  sharp: { name: 'Sharp', text: 'Does 15% more damage.', on: ['arm', 'head'], change: [['hits.*.dmg', '*', 1.15]] },
  heavy: { name: 'Heavy', text: 'Knocks robots off balance sooner.', on: ['arm'], change: [['hits.*.poise', '*', 1.4]] },
  eager: { name: 'Eager', text: 'Fills the finisher bar faster.', on: ['arm', 'head'], change: [['hits.*.gain', '*', 1.4]] },
  springy: { name: 'Springy', text: 'Runs faster, and dodges again sooner.', on: ['legs'], change: [['run', '*', 1.06], ['dodge.wait', '*', .85]] },
  keen: { name: 'Keen', text: 'Notices things from further away.', on: ['eyes', 'ears'], change: [['sees', '*', 1.3], ['hears', '*', 1.3], ['weak.far', '*', 1.3], ['warns.time', '*', 1.3]] }
};
const CLEAN = { dodge: 3, frozen: 1.2, shatter: 3.5 }; // a tear is clean for this many seconds after a last-moment dodge, after a robot thaws, and after a limb was shattered loose. Tearing the last part off a boss is always clean
