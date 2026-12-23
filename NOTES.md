# Wrenchling: working notes

A boy with a wrench tears parts off robots and wears them. Phone first, 3D, anime look, single player.
Concept doc: https://claude.ai/artifact/CHoZFHDnSCvFb7GHRAhwqf

## Step 1: first fight (24 December 2026)

What works:
- One scrapyard arena, one enemy type (the Loader) and a workbench between fights. (More robots came in later steps.)
- Wear an arm down, press Tear, and the Breaker arm is yours. Smash it instead and you only get scrap.
- Arms: human fist, wrench, Swift (hold for fast cuts), Breaker (hold to charge, let go to slam).
- Dodge, slow motion on a last-moment dodge, a finisher on both arm buttons, repairs, scrap, saved progress.
- The run of fights is in `site/data/fights.js`.

Not in yet: head, eyes, ears, the Foreman boss, other robots, survivors, story.

Seen running on a real Android phone (portrait). Frame rate, thumb comfort and difficulty for a person are still unknown.

## Step 1.1: human-sized arms, data-driven game (24 December 2026)

- Direction: robotic parts the boy wears are human-scaled. Same length as his human arm, elbow and hand in the same places. Robots keep their own big arms; a torn arm shrinks as it flies to him.
- Only the look and poses changed. Damage, speed, reach and power cost are the same as step 1.
- Arms, attacks, robots and fights moved into `site/data/`. `test/same.js` compared old and new step by step before the look changed: identical over 224 checkpoints.

## Step 2: the Courier (24 December 2026)

- Second robot. It circles you, dashes past, cuts twice and hops away. It is open right after a dash or the second cut. With no arms left it kicks.
- Its arms drop Swift, so Swift is now torn off a robot instead of waiting on the bench after fight 1.
- Fights: 1 Loader, 2 Courier, 3 one of each, 4 two Couriers, 5 two Loaders, 6 onwards two Loaders and a Courier.
- Robot engine gained data for circling (`orbit`), hopping away (`hop`), follow-up attacks (`then`) and light blade hits (`light`, `slash`). Loader fights are unchanged: identical to step 1.1 over 224 checkpoints.
- The buttons for a robot's arms take the colour of the arm you would get. Each arm's condition now sits on its own button.
- Pause has "Skip this fight" for testing.

## Step 3: robotic legs (24 December 2026)

- Every robot has a leg to aim at, wear down and tear off. It falls over, then limps, and can't charge or dash any more.
- The Loader drops Breaker legs, the Courier drops Swift legs. He tears off one and builds its twin, so legs are worn as a pair.
- Swift legs: run 6.9 instead of 5.4, longer dodge, two dodges in a row. Breaker legs: run 4.7, 15% less damage, never knocked back, each dodge ends in a stomp. Each pair costs 1 power, out of the same 3 as the arms.
- Legs wear out and need repair like arms. Broken legs are slow and lose their extras.
- The dodge button takes the colour of his legs and shows their condition.
- With human legs, nothing about earlier fights changed: identical over 224 checkpoints.

## Step 3.1: new workbench (24 December 2026)

- The workbench is built around the boy. Each place on his body has a tag with a line to the limb. Tap the tag or the limb to see the parts for that place only.
- He turns and shows off the chosen limb. The bench opens on the part he just tore off.
- Each part is a card with its power cost and condition. Below the cards: one good point and one bad point about the part he has on.
- A card warns you before you tap it when another part would come off or move over. Parts he doesn't have yet name the robot that drops them.
- Fights are unchanged: identical to step 3 over 224 checkpoints.

## Step 4: the Welder and the Volt arm (24 December 2026)

- The Welder rolls on tracks, so it has no legs to tear. It shocks the floor all round it, sends lightning along the ground from a distance, and jabs up close. After a big shock it overheats: it steams, and takes 30% more damage. With no arms left it rams you or lets go of all its power at once.
- Being hit by electricity leaves you unable to act a little longer. Breaker legs shrug that off, as they do every knock.
- Its arms drop the Volt arm (2 power, human-sized). Hold to zap from a distance and keep walking. Every fourth zap freezes a robot for 1.4 seconds and jumps to the others. The same robot can't be frozen again for 4 seconds, and the Welder can't be frozen at all.
- Fights are now: Loader, Courier, Welder, then mixed pairs, then all three.
- A saved game that is already past fight 3 meets the Welder alone first. This works for any robot added later: give it a fight of its own in `data/fights.js`.
- Fixed: the red strip that warns of the Loader's charge and the Courier's dash was drawn behind them. It now points at you.
- Loader and Courier fights are otherwise unchanged: identical over 224 checkpoints, apart from a rounding fix of half a centimetre in how far a hit pushes you.

## Files

- `site/index.html`: page, on-screen buttons and panels
- `site/data/arms.js`: every arm: power cost, icon, colours, poses, which attacks it uses, which model it builds
- `site/data/legs.js`: every pair of legs: speed, dodge, extras, model
- `site/data/parts.js`: the places on his body that take a part, the power limit and repairs
- `site/data/moves.js`: every attack: damage, timing, reach, poses
- `site/data/robots.js`: every robot: health, limbs, what each limb drops, its attacks
- `site/data/fights.js`: which robots are in each fight, and tips
- `site/art.js`: models, colours and the scrapyard, all built in code
- `site/fx.js`: sparks, sound words, sound and music
- `site/core.js`, `robot.js`, `boy.js`, `view.js`, `screens.js`, `game.js`: shared state, robot engine, player, camera, panels, main loop
- `test/`: scripts that play the game in a headless browser

## Adding things

- New arm: write a model builder in `art.js` that returns `{ arm, fore, tip }` with the elbow at `ELBOW` and the hand near `HAND`, then add an entry in `data/arms.js` and its attacks in `data/moves.js`. The workbench, buttons and power limit pick it up.
- New legs: a model builder in `art.js` that returns `{ leg, shin }`, then an entry in `data/legs.js`.
- New place on the body, such as the head: its own list of parts, then a line in `SLOTS` in `data/parts.js`, which also says where its tag goes on the workbench (up to four a side) and how he poses for it. The workbench, saves, repairs and power limit follow. What the part does still needs code.
- New robot: write its model in `art.js`, then add an entry in `data/robots.js`. A limb's `drop` names the arm the player gets.
- New fight: add a line in `data/fights.js`.
- `test/ext.js` adds a robot and an arm from data only, as a working example.

## Run it

Playable link: https://claude.ai/artifact/DHFh46ssZqpQSCdGgDKQMn
On a computer: `cd site && python3 -m http.server`, then open http://localhost:8000.
Tests: `cd test && npm install && node b.js` (full first fight), `node c.js` (arms, bench, losing), `node d.js` (layouts and the live loop), `node bal.js` (fight length by arm), `node ext.js` (new robot and arm from data only), `node e.js` (stills of the worn arms), `node cour.js` (the Courier fight), `node k.js` (stills of the Courier), `node legs.js` (tearing and wearing legs), `node legs-look.js` (stills of the legs), `node stumps.js` (a robot with nothing left), `node bench.js` (the workbench in four screen shapes), `node welder.js` (stills of the Welder and who each attack hits), `node volt.js` (tearing, wearing and using the Volt arm, and old saves), `node volt-look.js` (stills of the Volt arm), `node skip.js` (pause, skip and a mixed fight), `node same.js <old site> <new site>` (did a refactor change behaviour).

## Decisions

- Runs in the browser, so there is nothing to install. three.js 0.160.0 comes from a CDN.
- No downloaded art or sound: everything is made in code.
- Worn robotic parts are human-scaled (24 December 2026).
- Mechanics are modular and data-driven, so new parts and robots are mostly data (24 December 2026).
- Power limit is 3, as in the concept doc: Swift costs 1, Breaker costs 2.
