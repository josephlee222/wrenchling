# Wrenchling: working notes

A boy with a wrench tears parts off robots and wears them. Phone first, also on Windows PCs, 3D, anime look, single player.
Concept doc: https://claude.ai/artifact/CHoZFHDnSCvFb7GHRAhwqf

## Step 1: first fight (24 December 2026)

What works:
- One scrapyard arena, one enemy type (the Loader) and a workbench between fights. (More robots came in later steps.)
- Wear an arm down, press Tear, and the Breaker arm is yours. Smash it instead and you only get scrap.
- Arms: human fist, wrench, Swift (hold for fast cuts), Breaker (hold to charge, let go to slam).
- Dodge, slow motion on a last-moment dodge, a finisher on both arm buttons, repairs, scrap, saved progress.
- The run of fights is in `site/data/fights.js`.

Not in yet: head, eyes, ears (step 7), survivors, story.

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

## Step 5: the Foreman and the Magnet arm (24 December 2026)

- Fight 8 is the first boss: a crane on four legs. Until then it sleeps in the sea behind the yard, and it walks in from there.
- Its cab is too high to hit. Break a front leg and it crashes down for up to 7 seconds with the cab in reach. It gets up again on three legs, or sooner if the cab loses half its health. Break the other front leg and it stays down.
- When the cab gives out, tear off the magnet to finish it. That always gives you the Magnet arm.
- Attacks: throws a wreck at you (three in a row on three legs), stamps where you stand, swings the magnet (safe right under it), and slams it down. During the slam the magnet drags you in by your robotic parts, faster for each one. A human body feels nothing. On the ground it spins the magnet all the way round.
- A stamped foot sticks for a moment: hits on that leg do 40% more.
- Magnet arm (2 power, human-sized): pulls light robots to you and pulls you to heavy ones, then two heavy punches. Tears loose limbs from 7.5 metres instead of 3.9.
- After the boss, fights repeat from number 4 and keep getting tougher. `REPEAT_FROM` in `data/fights.js`.
- Pause has "Skip to the boss" for testing. A save already past fight 8 meets the Foreman first.
- The workbench now has five arms. They all fit on phones about 400 pixels wide or more. On narrower ones the cards swipe sideways.
- Fixed after a phone test: the cards would not swipe, because buttons blocked touch scrolling. `test/swipe.js` now checks this with real touches.
- A scripted player that steps out of most red ground wins in 33 to 62 seconds, depending on the arm.
- Loader, Courier and Welder fights are unchanged: identical over 224 checkpoints.

## Step 6: a small scrapyard to explore (24 December 2026)

- The title screen has a new main button, "Enter the scrapyard". The old run of fights is still there as "Practice fights". Each has its own save.
- Four yards joined by roads, and three side rooms. Each new arm opens the next way on: Breaker smashes the cracked wall, Swift cuts the tied-up gate, Volt wakes the fuse box, and the Magnet arm pulls you up to steel plates on containers.
- The way through: Loader, wall, Courier, gate, Welder, fuse box (then an ambush), the Foreman on the quay, up the blue container and out over the wall.
- Robots stand about until they notice you. That is from 9.5 metres with a human body, and 1.3 metres less for each robotic part you wear. A first hit before they notice does double damage. Walk far enough away and they give up.
- A robot that still has a part you need comes back after you use a workbench, so you can't get stuck. Other beaten robots stay beaten.
- Four workbenches. Using one heals you, saves, and is where you wake up after being knocked out. Nothing else is lost.
- To find: five tin robots, a battery that raises the power limit from 3 to 4, scrap in crates, and drinks machines that drop cans to heal with.
- Drag on the right side of the screen to look around. The camera also swings round behind him while he walks. A yellow arrow on the ground points to the next goal, and the pause screen repeats it.
- Pause has "Skip to the boss" here too, for testing.
- A scripted player that knows the way gets out in about three and a half minutes. A person will need longer; how much longer is unknown.
- Practice fights are unchanged: identical over 224 checkpoints.
- Fixed after a phone test: the roof over a workbench vanished when you stood close to it. It now always stays, and turns to glass only while it is between the camera and him or the robot he is fighting. The tables and posts are solid. `test/shelter.js` looks at them from every side.
- Not in yet: patrols that walk a route, anything past the exit (the rail hub), survivors, story.

## Step 7: robotic heads, eyes and ears (24 December 2026)

- Three new places on his body. They share the same power limit as arms and legs, wear out and get repaired the same way.
- Every Loader, Courier and Welder now has a head you can aim at, wear down and tear off. He climbs onto its chest to pull it. A robot without its head can't see: it swings at where it last heard you. In a test, a Loader hit someone strolling round it 2 times a minute instead of 9, a Courier 3 instead of 8. It makes no difference to the Welder, which shocks everything around it.
- Breaker head (1 power, from the Loader): a headbutt button. He charges in up to 4 metres and knocks a robot off balance, once every 4.5 seconds. It is all one piece, so it leaves no room for robotic eyes or ears.
- Volt eyes (1 power, from the Welder): robots and hidden things glow through walls within 32 metres, and he can see in the dark.
- Tracker eyes (1 power, buried in the scrapyard, or on the bench after practice fight 5): a green mark shows a robot's weak spot. Hits there do 50% more. It moves every 6 seconds.
- Swift ears (1 power, from the Courier): an arrow on the ground points at an attack before it lands, and time slows for a moment. In the scrapyard they hear what is buried, up to 17 metres away.
- New in the scrapyard: a jammed shutter in the home yard that only a headbutt opens, the dark depot behind it, three buried things that only Swift ears can find, and a tin robot inside a crate. There are now eight tin robots, and two batteries, for a power limit of 5.
- After you have left the scrapyard once, the goals lead through all of this. A robot whose head you still need turns up again after a rest, so a finished save can get every part.
- Everything the new senses tell him is on the screen, so none of it needs sound.
- The workbench has three places a side. Their tags shrink on short screens, and the camera comes closer for the head.
- Old saves still load. Practice fights with human parts are unchanged: identical over 224 checkpoints.
- Fixed on the way: the movement stick sat partly below the bottom edge of the screen, and long text could spill out of two workbench buttons.
- Not in yet: heads for the Foreman, night, and robots that use these parts against you.

## Step 7.1: a better model for the boy (24 December 2026)

- He is rebuilt from smooth shapes instead of balls, boxes and tubes: a face with a chin, cheeks and a nose, hair made of 30 separate locks, a work jacket with pockets and light bands, a tool belt, work gloves with fingers, cargo shorts, socks and laced boots.
- The wrench is a real open-ended spanner, and his hand closes round its grip.
- His face changes: calm, blinking, gritting his teeth while he attacks, wincing when he is hit, and grinning when he wins or fits a new part.
- His face takes the light all at once, as in a cartoon, so no hard shadow runs across it any more.
- His joints are exactly where they were, so every robotic part and every move still fits. Practice fights are identical over 224 checkpoints.
- He is about 20,000 triangles instead of 7,000. The busiest view of the scrapyard went from about 200,000 to 225,000. Not measured on a phone.

## Step 7.2: better models for the robots (24 December 2026)

- All four robots are rebuilt in the same style as the boy, from metal plates with cut edges, pistons, hoses, bolts, warning stripes and paint knocked off the corners.
- Loader: a front like an old lorry with a grille and two lamps, an orange head with one round lens, bent exhausts and proper steel fists.
- Courier: a rider's helmet with fins, a chest plate, backpack straps and a parcel box.
- Welder: a power transformer on real tracks, with coils, insulators, a gauge and gas bottles.
- Foreman: an open lattice boom, angry brows over two lamps, loudspeakers, a site helmet with a lamp, pistons in every leg.
- The arms, legs, head and ears the boy tears off are built from the same pieces, at the same human size as before.
- Every joint is where it was (`joints.js`; only the Welder's wheels moved, by 3 cm). Practice fights with all four robots are identical over 448 checkpoints.
- Triangles: Loader 13,000 (was 5,000), Courier 12,000 (was 6,000), Welder 17,000 (was 13,000), Foreman 18,000 (was 9,000). The busiest view of the scrapyard went from about 225,000 to 245,000 (280,000 with Volt eyes). Not measured on a phone.

## Step 8: its own address, and offline play (24 December 2026)

- The game has a home at https://wrench.cat2.link, on the cat2.link Coolify server.
- three.js and the fonts are now part of the game. Nothing is loaded from other sites. The fonts are cut down to the characters the game uses: 127 KB for all three.
- The first visit saves the whole game on the phone (about 1.5 MB). From then on it always starts from that copy, with or without a connection. The title screen says "Ready to play offline" once it is saved.
- A new version is fetched in the background while the old one is played. The title screen then shows "New version: tap to update". Closing the game completely and opening it again also switches over. Saves are kept.
- Cloudflare sits in front of the server and adds its own scripts to web pages. The saved copy is made from `index.raw`, a copy of the page that Cloudflare leaves alone.
- Cloudflare also tells browsers to keep scripts for a month. `deploy/pack.js` adds each file's fingerprint to its address, so a changed file is always fetched again.
- Every file is checked against its fingerprint before it is kept, so a Wi-Fi login page or a half-finished update can't end up in the saved copy.
- Browsers built into other apps may refuse to save it. The title screen then says to open the page in Chrome.
- Seen live: every published file arrives unchanged through Cloudflare. Offline play was tested in a desktop test browser, not yet on a phone.
- It can be added to the home screen, with its own icon, and then opens without the browser's bars.
- Saves belong to the address they were made at. Progress from the old Claude link does not appear here.
- Fights and joints are unchanged: identical over 224 checkpoints, all 195 joints in place.

## Step 9: deeper fights (24 December 2026)

Done:
- Set-ups. One part puts a robot in a bad spot, another part makes the most of it. The button that would do it glows, the name pops up when it works, and the workbench and the pause screen explain the ones his parts can do.
  - Shatter: freeze with Volt, then a Breaker slam or a headbutt. The limb he aims at comes loose at once. On the body it does 60% more.
  - Shred: pull with the Magnet, then cut with Swift. Double damage for about a second. Works on the Foreman's legs too.
  - Throw: knock a robot off balance, then pull it with the Magnet. It flies into the nearest other robot, or into the ground if it is alone. Even a Loader. The Foreman can't be thrown.
  - Short circuit: cut the same spot four times with Swift, then zap it with Volt. Double damage for 5 seconds.
  - With only 3 power: Shred, Short circuit, Shatter with the Breaker head, and Throw with the Breaker head or legs. The Breaker arm next to Volt or Magnet needs a battery, or a Light part.
- Tuning. At the workbench, tap the part he has on. Every robotic part has two steps (20 and 35 scrap), and each is a choice between two upgrades. Swapping is free, and undoing gives all the scrap back.
- Torn parts differ. A tear is clean from a frozen robot, just after a shattered limb, or within 3 seconds of a last-moment dodge. The button then says "Clean tear!" and the part comes with a bonus, one of eight. Tearing the magnet off the Foreman is always clean.
- A clean copy replaces a plain one. With two that both have a bonus, the workbench asks which to keep, and the other becomes 15 scrap. Tuning belongs to the kind of part, so it stays.
- Fixed: holding a charge button while another attack was still running did nothing. The charge now starts as soon as it can.
- Practice fights without set-ups or clean tears are unchanged: identical over 224 checkpoints. Old saves load, with nothing tuned.

Known gaps:
- Not played by a person yet. The strength of set-ups, the prices and how often a clean tear happens are guesses.
- Tracker eyes are found, not torn, so they never have a bonus.
- In the scrapyard beaten robots stay beaten, so there are few chances there for a second copy of a part.

Next: a fuller look for two matching arms, and the first chapter of the story with the rail hub. Both are proposals in the concept doc.

## Step 10: a better scrapyard (24 December 2026)

Done:
- Every yard, road and the quay rebuilt in the same style as the boy and the robots. Nothing you play with moved: the same paths, gates, hiding places, loose tyres and barrels, and the fights are identical over 448 checkpoints.
- Scrap you can recognise: cars, vans, small trucks, a bus, fridges, washing machines, televisions, engines, bath tubs, crushed cars and bits of the robots themselves.
- Walls patched together from rusty sheets, planks, concrete blocks, boards and wire fences, with posters, warning signs, scribbles, rust and grass.
- Each yard has its own look:
  - Home yard: an old bus to live in with strings of lanterns, a house with washing on the line, a water tower.
  - Container yard: named shipping containers and a gantry crane over the yard.
  - Power yard: transformers behind a wire fence, pylons with hanging cables.
  - Car stacks: a crusher, a claw and towers of cars on bare earth.
  - Old garage, cable store and dark depot: a repair shop, racks and cable drums, and a hall with broken windows all round.
  - The quay: a container ship, a harbour crane, a lighthouse and gulls.
- Gates show which part opens them: a fist, a blade, a bolt or a headbutt is painted on them, in the colour of that part.
- Concrete floors with painted bays, cracks, oil, puddles and tyre tracks. Hills, a factory, cooling towers and wind turbines in the distance, with smoke, turning blades and blinking lamps.
- Everything painted or stuck on shares one picture, so it costs one extra draw for each part of the yard.

Known gaps:
- Not seen on a real phone yet. The busiest view went from 244,000 to about 308,000 triangles and from 168 to 189 draws. Building the yard takes about 0.2 seconds longer on the test machine, once, when you enter it.
- Gulls, smoke and lamps are only for show.

## Step 11: mouse and keyboard on a Windows PC (24 December 2026)

Done:
- The same game at the same address now plays with a mouse and keyboard. Nothing to install, though Chrome and Edge may offer "Install on this PC".
- Left button is the left arm, right button is the right arm, both together (or R) is the finisher. W A S D to move, Space to dodge, E to tear and to use a workbench, F for a robotic head, Esc to pause. J, K, L, T and the arrow keys still work.
- While exploring, the mouse turns the view, up and down too. In a fight the camera holds on to the robot as on a phone, and pushing the mouse towards a limb aims at it. The wheel or T goes through the limbs, Q through the robots.
- With nothing to aim at, a click hits where he is walking, or where you look.
- The game holds on to the mouse while you play. Esc frees it and pauses; so does switching to another window.
- Everything on screen is drawn larger on a big window. The buttons show their keys, and hints and the pause screen name keys instead of colours and taps.
- "Mouse speed" on the pause screen, kept on that computer.
- It follows what you last used: touch the screen of a laptop and the touch controls come back.
- On a slow computer with a big monitor it may now draw fewer dots than the screen has, to stay smooth. Phones keep their old limit.
- Touch play is unchanged: practice fights are identical over 224 checkpoints, and the phone tests give the same results.

Known gaps:
- Only tested in a desktop test browser at sizes from 700 x 900 to 3840 x 2000, not on a real Windows PC. Mouse speed, and how far you push to change limb, are guesses.
- No game controllers. Keys can't be changed in the game, only in `data/controls.js`.
- The phone and the PC each keep their own save.

## Godot trial: the first fight (24 December 2026)

A side project in `godot/`, to help decide whether to move to a game engine. It is not the game: `site/` and https://wrench.cat2.link are untouched by it.

Done:
- The Loader fight in Godot 4.8: every attack, all four limbs to tear off or smash, finisher, a small workbench (Breaker arm, legs and head), repairs, saves, pause, and tougher repeats.
- Controls: touch, the same mouse and keys as step 11, and a gamepad.
- Models, textures, sounds, icons and numbers are not remade. `node godot/tools/export.js` opens the browser game and carries them over, so a change in `site/` can be carried over again.
- Versions: a browser page, an Android app (35 MB) and a Windows program (108 MB, 46 MB zipped). `godot/tools/build.sh` makes all three.

Checked by script: the same six scripted fights give the same result in both versions at 418 of 418 moments (`godot --headless --path godot --script res://test/parity.gd`). Touch, mouse, keys and gamepad (`test/input.gd`). Pictures of a fight, upright and sideways (`test/look.gd`).

Not checked: a real phone, a real PC, how it feels, how fast it runs, sound by ear.

Left out on purpose: other robots and parts, set-ups, tuning, clean-tear bonuses, the scrapyard, looking around with the mouse, chimney smoke and blinking lamps.

Known gaps and lessons:
- All three versions use Godot's Compatibility renderer, the only one that could be looked at where this was built. It adds sunlight in screen colours, which `shaders/colour.gdshaderinc` and `toon.gdshaderinc` make up for. The faster Forward+ and Mobile renderers are prepared in the shaders but have never been seen.
- The browser version downloads about 44 MB. The whole browser game is 1.8 MB.
- The game's data file is sent as text (`game.txt`), because Claude's page viewer refuses Godot's own file type.
- The Android app is signed with a test key. An update must use the same key, or the phone asks to remove the old one first.
- Import the project once (`godot --headless --path godot --import`) after running the exporter.

Next: decided, see below.

## Moving to Godot (decided 24 December 2026)

The whole game moves to Godot, in `godot/`. Until the switch, `site/` and https://wrench.cat2.link stayed as they were. The move goes in five steps, each one playable:

1. The practice fights with the Loader, the Courier and the Welder, and all their parts. **Done.**
2. The full workbench: parts that set each other up, tuning with scrap, bonuses on clean tears. **Done.**
3. The Foreman and the Magnet arm, and the new rule that a human part never comes back. **Done.**
4. The scrapyard, with darkness, hearing and glow through walls. **Done.**
5. What is left: offline play and updates in the browser, old saves. **Done.** Then the switch. **Done.**

### Move, step 1: the practice fights

Done:
- The Courier and the Welder with every attack, and fights 1 to 7. After fight 7 they start again from an earlier one, tougher each time.
- Up to three robots at once. Tap another robot to go for it, or press Q, D-pad right or the right stick.
- Swift, Volt and Breaker parts for arms, legs, head, eyes and ears, and the Tracker eyes after fight 5. Tracker eyes mark weak spots, Swift ears show where an attack comes from.
- A workbench with six places on his body, the parts that fit there, power, wear, repair, and who is next.
- "Skip this fight" on the pause screen.

Checked by script: 21 scripted fights give the same result as the browser game at 2,219 of 2,219 moments (`godot --headless --path godot --script res://test/parity.gd`, names after `--` pick single fights). Touch, mouse, keys and gamepad, three robots and the workbench (`test/input.gd`). Pictures of both robots' attacks and of the workbench, upright and sideways (`test/look.gd`). The browser version starts and runs in a test browser.

Playtest, 24 December 2026: smooth on the PC and on the phone.

Known gaps:
- Volt eyes do little in the practice fights, because glow through walls and darkness come with the scrapyard. Swift ears can't hear buried things yet, for the same reason.

Lessons:
- After running the exporter, import the project once. The importer defaults in `project.godot` give every new model the right materials.
- The noise sounds come out slightly different at each export. Put back the ones that didn't really change (`git checkout`).
- Raise `version/code` in `export_presets.cfg` for every Android app that is handed over.
- Building the Android app needs these packages from Google, in one folder that the Godot editor settings point to (`export/android/android_sdk_path`): `platform-tools`, `build-tools/36.1.0`, `platforms/android-36`, `cmdline-tools/latest`. Also the `android_release.apk` template, and the signing key of the earlier versions in `$KEYSTORE`.

### Move, step 2: the full workbench

Done:
- A new workbench (`godot/scripts/bench.gd`). The PC version was asked for after the first playtest: the old one was a small panel with places and parts mixed in one grid.
  - On a big window: the boy with his six places around him, and a list on the right that uses the full height. Resting the mouse on a part shows what it does and its upgrades before he wears it. Keys 1 to 6 and a click on his body choose a place, R repairs. On a gamepad: LB and RB change the place, the D-pad moves, A picks, Y repairs.
  - On a phone, and in a small window: the same places around him, and cards below or beside him. A tap on a part he already wears opens its upgrades.
- Tuning: two steps for each robotic part, one of two in each, 20 and 35 scrap. Swapping is free and undoing gives all the scrap back.
- Set-ups: Shatter (freeze, then a slam or a headbutt) and Short circuit (four cuts, then a zap). The button that finishes one glows. The pause screen and the workbench list the ones he can do now.
- Clean tears: the button turns blue, and the part comes with a bonus. With two copies he picks which to keep.
- A on a gamepad now presses buttons on every screen. Godot leaves that out, so it did not work in step 1.

Checked by script: 29 scripted fights give the same result as the browser game at 3,168 of 3,168 moments (`test/parity.gd`). The workbench with mouse, keys, gamepad and touch (`test/input.gd`). Pictures of the workbench and the set-ups at PC size, phone size and sideways (`test/bench_look.gd`). The browser version starts and runs in a test browser.

Not checked: the new versions on a real phone or as a Windows program, how they feel, how fast they run, sound by ear.

Known gaps:
- None that step 3 has not closed.

Lessons:
- Numbers have to be the same on both sides to the last digit. A sum such as .117 comes out a hair different in JavaScript, and an attack then starts one frame later. The exporter now rounds to nine decimals and plays its fights with the rounded numbers. That was the cause of the odd "swift" fight in step 1.
- `draw_texture_rect` does not keep a picture loaded. `Widgets.picture()` does.
- After `queue_free()` the children of a panel still exist until the frame ends, and do not say that they are on their way out. `Bench.buttons()` leaves them out.

### Move, step 3: the Foreman, the Magnet arm and permanent parts

Done:
- Fight 8, the Foreman (`godot/scripts/giant.gd`, built on `robot.gd`): walks in as the sleeping crane from the quay, breakable front legs, three phases, six attacks (the magnet barrage gets longer), the magnet that drags robotic parts, and the magnet to tear off at the end. "Skip to the boss" on the pause screen.
- The Magnet arm: pulls light robots in, pulls him to heavy ones, tears loose limbs from far away. Set-ups Throw and Shred.
- **A human part never comes back** (only in this version, the game in `site/` keeps the old rule). Its data is in `godot/data/rules.json`, which the exporter does not touch.
  - `Game.gone` holds the places whose human part he has given up. `Game.choices()` leaves the human part out there. `Game.plan()` says what putting a part on would do, and `wear_all()` does it.
  - The first time a place is replaced, the workbench says what is lost and the red button has to be held for a second. After that, robotic parts swap with one tap.
  - The Breaker head costs him his own eyes and ears as well. (Until version 0.7 it also left no room for robotic ones.)
  - Not enough power: a part is switched off (`Game.idle`) instead of taken off. It uses no power and works like a plain human part. The player can switch parts off and on too (X on a keyboard and on a gamepad).
  - A broken part keeps its weak punch or its slow run until it is repaired.
  - One robotic arm can't move to the other side if that leaves an empty place. Two robotic arms change sides.
  - "Try it first": a short fight against a Loader with the part on. Everything is put back afterwards (`Game.try_on`, `try_done`).
  - Saves from before the rule: what is human when the save loads still counts as human.
- A gamepad and the arrow keys now get from the parts list to the upgrades on the PC workbench. Before, the upgrades disappeared as the focus reached them.

Checked by script: 42 scripted fights give the same result as the browser game at 4,913 of 4,913 moments. The permanent rule, trying a part, switching off, older saves, and all controls (`test/input.gd`). Pictures of the workbench at four sizes (`test/bench_look.gd`) and of the Foreman and the Magnet arm at two (`test/boss_look.gd`). The browser version starts and runs in a test browser.

Not checked: the new versions on a real phone or as a Windows program, how they feel, how fast they run, sound by ear.

Known gaps:
- Volt eyes and Swift ears still wait for the scrapyard to be fully useful.
- The scrapyard's gates need certain arms. Switching a part off makes sure the power limit can't lock him out. Check that route in step 4.

Lessons:
- `foreman-stand` and similar fights must not sit on a knife edge (two feet at the same distance), or the two versions pick differently.

### Move, step 4: the scrapyard

Done:
- The whole scrapyard: four yards, three side rooms, the dark depot, every gate, crate, find and container, robots that notice him, the ambush, the boss at the quay, and the way out. "Enter the scrapyard" on the title, with a saved game of its own (`user://yard.json`).
- `tools/export.js yard` carries over the models (`models/scrapyard.glb` in 18 pieces, `models/things.glb`) and all data (`data/yard.json`). The code is new: `terrain.gd` (where he can walk), `thing.gd` (what he can hit), `yard.gd` (robots, finds, goals, saves), `shelter.gd` (roofs that turn to glass), `life.gd` (gulls, chimney smoke, blinking lamps, washing, wind turbines; also used at the quay).
- What differs from the browser game is data, under `yard` in `data/rules.json`:
  - The jammed shutter also gives way to a Breaker arm (a tenth of its damage counts, about three seconds of smashing). In the browser game only the Breaker head opens it. With permanent parts that would have cost him his own head, eyes and ears, only to see one room.
  - The list of goals follows from that: the shutter and the depot first, the Swift ears and the Tracker eyes last.
- Volt eyes glow through walls and see in the dark, Swift ears hear buried things. The glow uses the stencil buffer: he and the robots mark where they are drawn (`toon_front.gdshader`), and the glow stays off those spots (`glow.gdshader`).
- Looking round: mouse, a drag on the right half of the phone, or the right stick. The workbench is a button, E, or B on a gamepad.
- A shut gate no longer ends up between the camera and him. In the browser game it can.
- "Try it first" works from the workbenches in the yard and comes back to the same one.

Checked by script: 9 scripted walks give the same result as the browser game at 595 of 595 moments (`test/walks.gd`, data from `tools/export.js walks`), and the 42 fights still do at 4,913 of 4,913. A scripted player finishes the whole route with only his arms replaced, goes back for the depot, and the saved game loads the same (`test/yard.gd`: `route`, `rules`, `wander`). All controls (`test/input.gd`). Pictures at phone and PC size (`test/yard_look.gd`). The browser version starts and enters the scrapyard in a test browser.

Not checked: a real phone or PC, how it feels, how fast it runs, sound by ear. At most about 320,000 triangles are in view, about as many as in the browser game, and shadows add up to 143,000.

Known gaps:
- The first time he enters the scrapyard, everything for it is loaded at once. On a phone that may take a moment. Since step 5 the screen says so.

Lessons:
- Two test programs at the same time share the saved games. Run the ones that save one after another.
- An untyped `return f()` stops with an error if f gives nothing back.

### Move, step 5: offline play, updates, old saves

Done:
- **Old saves.** The first time the Godot version runs at an address where the first browser game was played, it takes over its practice fights, its scrapyard and the mouse speed (`godot/scripts/page.gd`, `bring_saves`). It never writes over a save of its own, and it leaves the old ones alone. What is robotic in the old save has no human part any more; what is human still counts as human. The Android app and the Windows program can't read a browser's saves.
- **Offline play and new versions in the browser.** The title shows "Ready to play offline", "New version: tap to update" and "Add to home screen". The page's half is `godot/tools/web/offline.js`, the game's half is `page.gd`. `deploy/pack.js` and `deploy/sw.js` are the same as for the first game. New in `sw.js`: a file that did not change is not downloaded again, so an update that leaves the engine alone skips its 9.6 MB. On the first visit the page hands the two big files to the saved copy, so nothing is downloaded twice.
- **The server recipe**, `Dockerfile`: gets Godot (checked by fingerprint, Intel or ARM), imports and exports the game, packs it, and squeezes the big files once.
- The same source always gives the same files (`godot/tools/steady.gd`). Without that, every rebuild would have been offered as an 18 MB update.
- "Opening the scrapyard…" on the screen while it loads the first time.
- Mouse speed (1 to 9) and full screen on the pause screen, F11 on Windows. Sound, mouse speed, frame rate and full screen are remembered (`godot/scripts/prefs.gd`, `user://settings.json`). The frame rate is hidden until it is switched on.
- The pause screen fits a phone held sideways. Before, its last buttons were off the screen.

Checked by script: old saves, broken saves and settings (`godot/test/saves.gd`). In a test browser, with a server that can be switched off: offline play, updates, a spoiled download, taking over from the first game with its saves, and going back to it (`node godot_site.js` in `test/`, after `godot/tools/build.sh Browser`). The server recipe, built and played offline from its own nginx. The fights (4,913 of 4,913 moments), the walks (595 of 595), the scrapyard and all controls once more.

Not checked: a real phone or PC, the recipe on the real server, Cloudflare in front of it.

Known gaps:
- The first download is about 28 MB. The first browser game was under 2 MB. After that it comes from the saved copy.
- The first browser game only hears of a new version when the browser looks for one. In the test browser it did so after switching away and back. The Godot version asks each time it starts.
- The project is still called "Wrenchling Godot trial" inside, and that name is part of where Godot keeps the saves. To change it, keep the folder with `application/config/custom_user_dir_name`.

### The switch (24 December 2026)

The director said yes. Since then `main` holds the Godot version and https://wrench.cat2.link serves it.

- On a device that has the first game: open it, wait for "New version", tap it. If it doesn't come, switch to another app and back. The saves come along.
- To go back: copy `deploy/first.Dockerfile` over `Dockerfile` on `main`. Every device gets the first game again as an update, with the saves it had before the switch.

## Version 0.7: more room on a phone, and parts that all fit (25 December 2026)

Asked by the director after playing on his phone: "The UI is a bit cramped on my phone", and can all current and future robotic parts be completely interchangeable.

Done:
- **Every robotic part goes with every other one.** No part can rule out another in this version: `data.gd` drops the browser game's `closes`. A robotic head has simple eyes and ears of its own instead (`brings` in `data/rules.json`). They are free, show as "Built in", and any robotic pair can take their place and make way for them again. `mount` says where robotic eyes and ears sit on that head.
  - Old saves: robotic eyes or ears that were hidden under a Breaker head work again. If that is more than his power allows, they are switched off first.
  - `test/fits.gd` puts on every combination in two orders. It reads the lists, so a new part is tested as soon as it is in the data.
- The workbench on an upright phone: the panel stays clear of the edges of the screen, up to three parts get a wide row each, more stand side by side in two rows (`Row` and `Tile` in `bench.gd`), and the buttons are taller.
- Other phone screens: more space round the title, under the buttons of a fight and between the bars at the top. The hint no longer shows behind the pause panel. The screen's own margin at the bottom counts too (`hud.foot`).
- Fixed: at the workbench the camera was moved down to make room for the panel. On shorter phones it sank into the ground, and the boy was gone. It now stays where it is and only shifts the picture (`view.gd`).

Checked by script: every combination of robotic parts (48, in two orders), 4,913 of 4,913 moments in the scripted fights and 595 of 595 in the walks as in the browser game, the scrapyard from start to finish, saves, and all controls. Pictures of the workbench at five sizes, the other phone screens at three (`test/phone_look.gd`), and robotic eyes and ears on the Breaker head (`test/heads_look.gd`).

Not checked: a real phone. Only a playtest can say whether it is roomy enough.

Known: his own head, eyes, ears, arms and legs still never come back. There is one of each robotic part, so he can't wear two Breaker arms.

## Version 0.8: parts that join seamlessly (25 December 2026)

Asked by the director, with a picture of a Breaker and Swift mix: can the player's robotic models match seamlessly? Read as: any mix looks like one body, and each kind keeps its colours and character. The enemy robots were not part of it.

Done:
- Every robotic part he wears is rebuilt on one shared frame: all four arms, both pairs of legs, the Breaker head, both pairs of eyes and the Swift ears. Shoulders, upper arms, elbows, wrists, hips, knees and ankles have the same height, width and dark metal rings on every kind. The Breaker arm set the size, as decided in step 1.1.
- The measurements and the colours of each kind are data, in `site/data/fit.js`. `site/art-worn.js` turns them into shapes. It replaces `art-head.js` and the worn half of `art-parts.js`.
- Where metal meets clothes: his jacket has a hem and a metal ring that a robotic arm turns in (`mountL` and `mountR` in the model, shown by `Boy.wear`). The hem of his shorts closes round a ring at the hip.
- Heads: eyes and ears sit at the same place on every head, so nothing has to be moved or stretched for the Breaker head any more. Its face is rounder, so that a visor lies flat on it. Robotic eyes sit on a band that runs round to the ears. The Swift fins are shorter and folded back.
- Swift and Breaker feet are smaller. The running blade starts lower, below a full shin.

Checked by script: `node seams.js` measures every part at every joint, also parts added later. All 195 joints are where they were (`joints.js`), so no pose or reach changed. 4,913 of 4,913 moments in the fights and 595 of 595 in the walks as before, all 48 combinations of parts, the scrapyard, saves, controls, offline play and updates. Pictures from several sides, in motion and at the workbench at phone size.

Not checked: a real phone. A full set of parts is a few thousand triangles more than before.

Known: the Windows program is still version 0.7. The Android app is at 0.8. Colours are not matched between kinds: an orange arm next to a white one stays that way.

Next: the first chapter of the story with the rail hub (a proposal in the concept doc).

## Version 0.9: the story, chapter one (25 December 2026)

Asked by the director: chapter one inside the scrapyard he already has, with the suggested names and story. The rail hub is a later step.

Done:
- **Seven scenes along the way, and one for all the tin robots.** The opening: Tetta stays out past the five o'clock chime, and a Loader carries off his sister Suzu, who came to look for him. Then: his first robotic part, freeing the Courier Nine, meeting the Foreman, the order hidden in the chime, the depot, and Suzu's train at the exit. After that comes "End of chapter one".
- **Suzu's eight notes**, one in each hidden tin robot. All of them can be read again: Pause, "Suzu's notes".
- **Nine** joins him after the Courier. It waits at the workbenches, and "Talk to Nine" gives a hint about what comes next.
- **The chime** plays in the scenes. The tune is our own and made in code (`godot/tools/sounds.js`).
- One tap goes on, and Skip ends a scene. It works by touch, mouse, keys, gamepad and the Android back button. While somebody talks, no robot moves and no time passes.
- **Games already in progress lose nothing.** The opening plays once as a memory, and scenes about things that are already behind him are left out or caught up with.
- A goal was added after the Foreman: look at the control panel. The way out opens as before.

How it is built:
- All words, scenes, notes, poses and places are data, in `godot/data/story.json`. The first line of that file explains it.
- `story.gd` runs the scenes, `actor.gd` moves everyone who isn't being played, `talk.gd` draws speech bubbles, captions and notes.
- Models: `godot/tools/cast.js` (Suzu, Nine, Grandmother's furniture, the speaker, the railway, the train). `node godot/tools/export.js cast` carries them over.

Checked by script: every scene read and skipped, in a new game and in games saved at the start, halfway, past the boss and finished; the notes, Nine, all ways to press on (`test/story.gd`); the whole scrapyard from start to finish with the story (`test/yard.gd -- tale`). Everything from before: 4,913 of 4,913 moments in the fights, 595 of 595 in the walks, all 48 combinations of parts, the scrapyard without the story, saves, controls, and in a test browser offline play, updates, a spoiled download and the takeover from the first game. Pictures of every line at phone and PC size (`test/story_look.gd`).

Not checked: a real phone or PC, how it feels, how fast it runs, and the sounds by ear.

Known:
- Nobody has a voice. Each speaker has a short sound of their own.
- Nine waits at the workbenches and doesn't walk along with him.
- Who the Collector is, the twist and the endings are not settled by this chapter. They are still proposals in the concept doc.

Next: the rail hub, where chapter one ends up (a proposal in the concept doc).

## Version 0.9.1: room round the workbench buttons (25 December 2026)

Reported by the director on his PC: the two buttons at the foot of the workbench sat on the edge of the panel.

- Cause: the place for them was worked out for buttons 57 high, but two lines of text make them taller, so they hung over the edge. Now they are placed by their real height, as far from the bottom as from the sides (`_place` in `bench.gd`).
- On a big window everything in the panel stands 20 from the edge instead of 14. To make up for that the panel is a little taller and the rows for four or five parts are a little lower.
- `test/bench_look.gd` now says so if the buttons come too close to the edge or to the list above them.

Checked by script and pictures: the workbench in every state at three window sizes and on a phone, upright and sideways. Not checked: a real PC.

## Putting a new version online

- Push to `main` on GitHub. Coolify builds the Godot version from the `Dockerfile` by itself. `https://wrench.cat2.link/version.txt` shows which version is live, and the build log prints the same one. A version built on another computer can get another number.
- Nothing needs a version number by hand. `deploy/pack.js` lists every file of the build, so new files are saved for offline play without any extra step.
- Load nothing from other sites, or offline play breaks. `node godot_site.js` in `test/` checks this, after `godot/tools/build.sh Browser`. `node offline.js` does the same for the first game.
- A kanji the game has not used before needs `deploy/fonts.py` run again. `node offline.js fonts` says so.

## Files

- `site/index.html`: page, on-screen buttons and panels
- `site/data/arms.js`: every arm: power cost, icon, colours, poses, which attacks it uses, which model it builds
- `site/data/legs.js`: every pair of legs: speed, dodge, extras, model
- `site/data/heads.js`: every head, pair of eyes and pair of ears, and what each one lets him notice or do
- `site/data/parts.js`: the places on his body that take a part, the power limit and repairs
- `site/data/moves.js`: every attack: damage, timing, reach, poses
- `site/data/robots.js`: every robot: health, limbs, what each limb drops, its attacks
- `site/data/foreman.js`: the boss, with its feet, crane, phases and attacks
- `site/data/fights.js`: which robots are in each fight, and tips
- `site/data/yard.js`: the scrapyard: yards, roads, gates, containers, robots, things to find, goals. The top of the file explains every entry
- `site/yard.js`: exploring: walking, climbing, gates, crates, robots that notice you, goals, workbenches, its save
- `site/art-yard.js`: puts the yards together from the lists in `data/yard.js`, the gates, containers and finds, and the shape you can walk in
- `site/art-world.js`: the sky, the sea, the ground, the quay, the view in the distance, and small things that move
- `site/art-place.js`: walls, buildings, machines, landmarks and plants
- `site/art-scrap.js`: cars, small scrap and heaps, and `KIT`, `kit` and `place`, which keep the models and copy them into the scenery
- `site/art-decals.js`: signs, posters, scribbles, stains and tracks, all on one shared picture
- `site/art.js`: colours, the toon look and his scarf
- `site/art-shapes.js`: the shapes that the boy and the robots are built from: soft forms, metal plates, pistons, hoses, bolts, stripes and chipped paint
- `site/data/controls.js` and `site/pc.js`: which key and mouse button does what, mouse and screen size settings, and the code for playing on a computer
- `site/data/setups.js` and `site/setups.js`: which parts set each other up, and the code that runs them
- `site/data/tuning.js` and `site/tuning.js`: upgrades and bonuses, and how they change a part
- `site/art-parts.js`: robotic arms and legs of the robots
- `site/data/fit.js`: the frame that all robotic parts he wears share, and the colours of each kind
- `site/art-worn.js`: every robotic part he wears: arms, legs, heads, eyes and ears
- `site/art-robots.js`: the Loader, the Courier and the Welder
- `site/art-boy.js`: the boy himself, his clothes, his faces and his wrench
- `site/senses.js`: glowing through walls, weak spots, attack arrows, hearing and the dark
- `site/art-foreman.js`: the model of the boss
- `site/giant.js`: the engine for giant robots: feet that stay planted, legs that break, a crane that reaches anywhere
- `site/fx.js`: sparks, sound words, sound and music
- `site/core.js`, `robot.js`, `boy.js`, `view.js`, `screens.js`, `game.js`: shared state, robot engine, player, camera, panels, main loop
- `site/offline.js`: saving for offline play, the update button and the home screen button
- `site/manifest.webmanifest`, `site/icons/`: name and icon on the home screen
- `site/vendor/`, `site/fonts/`: three.js and the fonts, with their licences
- `deploy/pack.js`: makes the published folder; `deploy/sw.js`: the part that answers when there is no connection; `deploy/nginx.conf` and `Dockerfile`: the web server
- `deploy/icons.js` draws the icons from the boy's model, `deploy/fonts.py` cuts the fonts down
- `test/`: scripts that play the game in a headless browser
- `Dockerfile`, `deploy/get_godot.py`: the server recipe for the Godot version, and the part that downloads Godot. `deploy/first.Dockerfile`: the recipe for the first game
- `godot/tools/page.html`, `godot/tools/web/`: the page around the Godot version, its icons, licences and offline play

## Adding things

- New arm: add its colours to `LIVERY` in `data/fit.js`. Write a model builder in `art-worn.js` that starts with `frameArm`, adds what is special and ends with `armDone`. Then add an entry in `data/arms.js` and its attacks in `data/moves.js`. The workbench, buttons and power limit pick it up.
- New set-up: an entry in `data/setups.js`. New state for a robot to be in: an entry in `STATES` in the same file.
- Another key for something: `CONTROLS` in `data/controls.js`. A new action also needs a line in `DO` in `pc.js`.
- A hint that differs between touch and PC: write `[Tap it|Press <tear>]`. The first half is for touch. `<tear>` becomes the key, and `<arm>` the button of the arm it is about.
- New upgrade or bonus: an entry in `TUNING` or `TRAITS` in `data/tuning.js`. It can change any number in a part's own entry or in its attacks. A new robotic part needs two steps in `TUNING`.
- New legs: the same with `frameLeg` and `legDone`, then an entry in `data/legs.js`.
- New head, eyes or ears: a model builder in `art-worn.js` that uses `earMount` and `eyeBand`, then an entry in `data/heads.js`. `sees`, `dark`, `weak`, `hears` and `warns` work on any part in any place, so a new part can mix them without code. `use` gives a head a button with an attack from `data/moves.js`, and `closes` says which places it leaves no room for.
- Something hidden: an entry in `finds` with `inside: true`, and `hides` on the crate or buried spot it is in, both in `data/yard.js`.
- New place on the body: its own list of parts, then a line in `SLOTS` in `data/parts.js`, which also says where its tag goes on the workbench (three a side fit on a small phone) and how he poses for it. The workbench, saves, repairs and power limit follow.
- New look on his face: an entry in `FACES` in `art-boy.js`, then say when he shows it in `moodNow` in `boy.js`.
- New hair: change the `LOCKS` and `SPIKES` lists in `art-boy.js`.
- New robot: write its model in `art-robots.js`, then add an entry in `data/robots.js`. A limb's `drop` names the arm the player gets.
- New giant: like a robot, with `giant: true` and the extra entries explained at the top of `data/foreman.js`.
- New fight: add a line in `data/fights.js`.
- More scrapyard: a new yard is a line in `places` and `roads` in `data/yard.js`, and the walls, ground and junk around it build themselves. Robots, gates, crates, containers, finds and goals are lists in the same file. A new kind of obstacle is an entry in `KINDS` plus a model in `makeThing` in `art-yard.js`.
- New model for the scenery: an entry in `KIT` in `art-scrap.js` or `art-place.js`. Its grey and white parts take the tint you give it. Pass `...PLAIN` for small details that need no ink line, and use `iron` for corrugated sheets, because both are much cheaper to draw.
- New landmark: a line in `scenery` in `data/yard.js`, or in `horizon` if it stands far away. A loose thing to bump into: a line in `props`. Wires, lanterns, smoke, washing and lamps have their own lists there.
- New kind of yard: an entry in `LOOKS` in `art-yard.js` that says which walls stand round it and what towers over them, then use its name as `look`.
- New sign, poster or stain: a `D(...)` line in `art-decals.js`, then its name in `marks` on a floor, in `STUCK` for the walls, or `.stick(...)` on a model.
- `node heavy.js` in `test/` says how much there is to draw. Keep the busiest view near 300,000 triangles.
- `node seams.js` in `test/` says whether a new part joins up with all the others. Then carry the models over with `node godot/tools/export.js models`.
- `test/ext.js` adds a robot and an arm from data only, as a working example.
- New story scene: an entry in `scenes` in `godot/data/story.json`. `when` says what has to be true (`_is` in `story.gd`), and `steps` is a list with one verb each (the functions that begin with `_do_`). A new speaker is an entry in `cast`. A new note is an entry in `notes`, with the id of the find it is in.
- To see a scene as pictures, line by line: `godot --path godot --rendering-method gl_compatibility --resolution 412x898 --script res://test/story_look.gd -- <folder> <scene>`.

## Run it

Playable link: https://wrench.cat2.link (the older https://claude.ai/artifact/DHFh46ssZqpQSCdGgDKQMn stays at step 7.2)
On a computer: `cd site && python3 -m http.server`, then open http://localhost:8000.
Tests: `cd test && npm install && node b.js` (full first fight), `node offline.js` (no connection, updates, bad downloads, the title on six screens; add `offline`, `update`, `spoiled`, `stale`, `layout` or `fonts` for one part), `node c.js` (arms, bench, losing), `node d.js` (layouts and the live loop), `node bal.js` (fight length by arm), `node pc.js` (real mouse and keys: every control, aiming, pausing, the workbench, six window sizes, switching to touch and back), `node setups.js` (every set-up on the robots it should and shouldn't work on), `node tuning.js` (every upgrade, buying and undoing with real taps, clean tears, odd saves, and does it fit on seven screens), `node ext.js` (new robot and arm from data only), `node e.js` (stills of the worn arms), `node cour.js` (the Courier fight), `node k.js` (stills of the Courier), `node legs.js` (tearing and wearing legs), `node legs-look.js` (stills of the legs), `node stumps.js` (a robot with nothing left), `node bench.js` (the workbench in four screen shapes), `node welder.js` (stills of the Welder and who each attack hits), `node volt.js` (tearing, wearing and using the Volt arm, and old saves), `node volt-look.js` (stills of the Volt arm), `node foreman.js` (who the boss hits, whole boss fights, losing and retrying), `node foreman-look.js` (stills of the boss), `node magnet.js` (the Magnet arm, and saves that meet the boss), `node magnet-look.js` (stills of the arm and the entrance), `node swipe.js` (swiping the workbench cards by touch), `node skip.js` (pause, skip and a mixed fight), `node same.js <old site> <new site>` (did a refactor change behaviour), `node joints.js <old site> <new site>` (are all the joints still where they were). The scrapyard: `node yard.js` (plays it from start to finish, checks every gate, saves, and running about at random; add `route`, `rules` or `wander` for one part), `node yard-touch.js` (real touches and reloading), `node yard-look.js` and `node yard-ui.js` (stills). `node yard-boss.js` and `node yard-pack.js` repeat its hardest fights, and `node heavy.js` counts what there is to draw. Heads, eyes and ears: `node heads.js` (tearing heads, every power, the workbench rules, old saves), `node yard-heads.js` (plays every new secret from a finished save, and the rules round them), `node heads-ui.js` (do the buttons and tags fit on six screens), `node heads-look.js`, `node heads-pics.js` and `node heads-card.js` (stills). The boy: `node boy-look.js` (from every side, every face, every part) and `node boy-play.js` (in the game). `node seams.js` (do all worn parts join). The robots: `node robot-look.js` (from every side; add `foreman` or `heads`).

The Godot version: `godot --headless --path godot --script res://test/<name>.gd`, with `parity` (the fights), `walks`, `yard` (add `-- route`, `rules`, `wander` or `tale` for one part), `story`, `saves`, `input` or `fits`. They share the saved games, so give each its own `HOME` and `XDG_DATA_HOME` to run them at the same time.
`KEYSTORE=<the signing key> godot/tools/build.sh` makes the browser, Android and Windows versions. It needs Godot's export templates (`web_nothreads_release.zip`, `android_release.apk`, `windows_release_x86_64.exe`), and for Android the Google packages named under step 1 of the move, and Java, both set in the Godot editor settings.

## Decisions

- Runs in the browser, so there is nothing to install. three.js 0.160.0 is included in `site/vendor`.
- No downloaded art or sound: everything is made in code.
- Worn robotic parts are human-scaled (24 December 2026).
- Mechanics are modular and data-driven, so new parts and robots are mostly data (24 December 2026).
- Power limit is 3, as in the concept doc: Swift costs 1, Breaker costs 2. Each of the two batteries hidden in the scrapyard adds 1.
- In the first browser game a robotic head is one piece and can't hold robotic eyes or ears (24 December 2026). No longer so, see the last line.
- Upgrades can always be undone for the full price, so trying things out never costs anything (24 December 2026).
- Set-ups need no extra button on the fight screen (24 December 2026).
- In the Godot version robotic upgrades are permanent: a human part can't come back once it is replaced. One robotic part can still be swapped for another. Both decided by the director (24 December 2026).
- In the Godot version a Breaker arm also opens the jammed shutter: a proposal, still open to change (24 December 2026).
- Holding a button to confirm, trying a part first, and switching parts off are proposals, still open to change (24 December 2026).
- All robotic parts, now and later, go with one another. Asked by the director (25 December 2026). Read as: any part for a place goes with any part in the other places. A part still only fits its own kind of place.
- All robotic parts he wears share one frame, so that any mix joins seamlessly. Asked by the director (25 December 2026). That each kind keeps its own colours is a proposal, still open to change.
- The first chapter plays in the scrapyard, with the suggested names and story. Chosen by the director (25 December 2026). How the scenes are told (speech bubbles, no voices, the chime, Nine at the workbenches, the opening as a memory in older games) is a proposal, still open to change.
