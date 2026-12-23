# Wrenchling: working notes

A boy with a wrench tears parts off robots and wears them. Phone first, 3D, anime look, single player.
Concept doc: https://claude.ai/artifact/CHoZFHDnSCvFb7GHRAhwqf

## Step 1: first fight (24 December 2026)

What works:
- One scrapyard arena, one enemy type (the Loader) and a workbench between fights.
- Wear an arm down, press Tear, and the Breaker arm is yours. Smash it instead and you only get scrap.
- Arms: human fist, wrench, Swift (hold for fast cuts), Breaker (hold to charge, let go to slam).
- Dodge, slow motion on a last-moment dodge, a finisher on both arm buttons, repairs, scrap, saved progress.
- Fights 1 and 2 have one Loader, fights 3 to 5 have two, fight 6 onwards has three.

Not in yet: legs, head, eyes, ears, the Foreman boss, other robots, survivors, story.

Not tested: a real phone. Frame rate, thumb comfort and difficulty for a person are unknown.

## Files

- `site/index.html`: page, on-screen buttons and panels
- `site/art.js`: models, colours and the scrapyard, all built in code
- `site/fx.js`: sparks, sound words, sound and music
- `site/moves.js`: how each arm attacks. Change damage, speed and weight here
- `site/game.js`: rules, controls, Loader behaviour, camera and screens
- `test/`: scripts that play the game in a headless browser

## Run it

Playable link: https://claude.ai/artifact/DHFh46ssZqpQSCdGgDKQMn
On a computer: `cd site && python3 -m http.server`, then open http://localhost:8000.
Tests: `cd test && npm install && node b.js` (full first fight), `node c.js` (arms, bench, losing), `node d.js` (layouts and the live loop), `node bal.js` (fight length by arm).

## Decisions

- Runs in the browser, so there is nothing to install. three.js 0.160.0 comes from a CDN.
- No downloaded art or sound: everything is made in code.
- Power limit is 3, as in the concept doc: Swift costs 1, Breaker costs 2.
