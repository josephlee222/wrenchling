# Wrenchling

A phone-first 3D action game with an anime look. You play a boy with a wrench who tears parts off robots and wears them.

This is an early prototype: a small scrapyard to explore, three kinds of robot, one boss, and arms, legs, heads, eyes and ears that open the way further in.

## Run it

```
cd site
python3 -m http.server
```

Then open http://localhost:8000. There is no build step. three.js loads from a CDN, so you need to be online.

See [NOTES.md](NOTES.md) for what works, how the files fit together, and how to add an arm, a robot, a fight or a new yard.
