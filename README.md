# Wrenchling

A phone-first 3D action game with an anime look. You play a boy with a wrench who tears parts off robots and wears them.

This is an early prototype: a small scrapyard to explore, three kinds of robot, one boss, and arms, legs, heads, eyes and ears that open the way further in.

## Play it

https://wrench.cat2.link. It works by touch on a phone, and with a mouse and keyboard in Chrome or Edge on a Windows PC. After the first visit it also plays with no connection.

## Run it from the code

```
cd site
python3 -m http.server
```

Then open http://localhost:8000. There is no build step and nothing is loaded from other sites.

To try the published version, with offline play: `node deploy/pack.js`, then serve the `dist` folder instead of `site`. The `Dockerfile` does the same and serves it with nginx.

three.js and the two fonts are included under their own licences, which sit next to them in `site/vendor` and `site/fonts`.

See [NOTES.md](NOTES.md) for what works, how the files fit together, and how to add an arm, a robot, a fight or a new yard.

The game is moving to the Godot engine, in `godot/`. Until that is finished, the game online comes from `site/`. NOTES.md says how far the move is.
