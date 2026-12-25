# Wrenchling

A phone-first 3D action game with an anime look. You play a boy with a wrench who tears parts off robots and wears them.

This is an early version: a small scrapyard to explore with the first chapter of the story in it, three kinds of robot, one boss, and arms, legs, heads, eyes and ears that open the way further in.

## Play it

https://wrench.cat2.link. It works by touch on a phone, and with a mouse and keyboard in Chrome or Edge on a Windows PC. After the first visit it also plays with no connection.

## Run it from the code

The game is made with Godot 4.8 and lives in `godot/`. Open that folder in the Godot editor and press F5. `godot/tools/build.sh` makes the browser, Android and Windows versions, and the `Dockerfile` builds the browser version and serves it with nginx. Nothing is loaded from other sites.

The first version, for the browser alone, is in `site/`. The Godot version still gets its models, pictures and numbers from there by script, so it stays. To play it: `cd site && python3 -m http.server`, then open http://localhost:8000.

three.js and the two fonts are included under their own licences, which sit next to them in `site/vendor` and `site/fonts`.

See [NOTES.md](NOTES.md) for what works, how the files fit together, and how to add an arm, a robot, a fight or a new yard.
