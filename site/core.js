// Shared state, small helpers and saved progress.
'use strict';
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const turn = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const ICON = {
  fist: '<path d="M6 11V8a2 2 0 0 1 4 0M10 8V6a2 2 0 0 1 4 0v2M14 8V7a2 2 0 0 1 4 0v6a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-2-3.4a1.7 1.7 0 0 1 2.8-1.9L8 13V8"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 1 5-3.8l-2.4 2.5 1.7 1.7 2.5-2.4a4 4 0 0 1-5.2 5L8 17.6a2.3 2.3 0 0 1-3.300-3.300l8.200-8z"/>',
  breaker: '<path d="M7 3h10v7H7zM7 6.500h10M9 10v3M15 10v3M4.500 13h15v5l-2 3h-3v-3M9.500 21v-3M6.500 21l-2-3"/>',
  swift: '<path d="M4 20l3-3M5.500 15.500l3 3M7 17C15 14 20 9 21 3 14 4 9 9 7 17z"/>',
  volt: '<path d="M8.500 2.500V7M15.500 2.500V7M6 7h12v4.500a6 6 0 0 1-12 0zM12 17.500V21.500M10.500 14l2.500-2.500h-2.500L13 9"/>',
  magnet: '<path d="M5 4h4.500v8a2.500 2.500 0 0 0 5 0V4H19v8a7 7 0 0 1-14 0zM5 8h4.500M14.500 8H19"/>',
  boot: '<path d="M8 3h7v10l5 3.500V20H6v-4l2-3zM6 17.500h14M8 7h7"/>',
  runner: '<path d="M9 3l5 2-1 6M13 11c-5 2-6 5-3 7.500 2 1.500 5 1.500 9 1.500M8.500 8l5 1.500"/>',
  stomper: '<path d="M7 3h9v8H7zM7 6h9M7 8.500h9M9.500 11v3M13.500 11v3M4.500 14H17l3 3v4H4.500z"/>',
  face: '<path d="M5.500 11a6.500 6.500 0 0 1 13 0v3a6.500 6.500 0 0 1-13 0zM5.500 10.500c4 0 6-1.500 7-4 1 2.500 3 4 6 4M9.500 13.500v.6M14.500 13.500v.6M10.500 17h3"/>',
  butt: '<path d="M5 8h14v10H5zM3.500 5h17v4h-17zM8 13h2.500M13.500 13H16M9 18v2.500h6V18"/>',
  eye: '<path d="M2.500 12C6 6.500 18 6.500 21.500 12 18 17.500 6 17.500 2.500 12zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z"/>',
  visor: '<path d="M3 8.500c5-2 13-2 18 0v5c-2.500 1.500-5 2-7 1.500l-2-1.500-2 1.500c-2 .5-4.500 0-7-1.500zM7 11h10"/>',
  scope: '<path d="M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v5M12 17v5M2 12h5M17 12h5M12 11.500v1"/>',
  ear: '<path d="M7 10a5.500 5.500 0 0 1 11 0c0 4-3.500 4.500-3.500 7.500a3 3 0 0 1-5.500 1.500M10 10.500a2.500 2.500 0 0 1 5 0c0 1.800-2.500 2-2.500 4"/>',
  fins: '<path d="M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM10 11.500 20.500 3 12 14.500M8 14.500v1M16 16c1.500 0 2.500-.5 3.500-1.500M15.500 19.500c2.500 0 4.500-1 6-2.500"/>',
  bolt: '<path d="M13 2 5 14h6l-1 8 9-12h-6.500z"/>',
  lock: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
  dodge: '<path d="M3 7h7M2 12h9M3 17h7M13.500 5.500 20 12l-6.500 6.500"/>'
};
const icon = n => `<svg viewBox="0 0 24 24">${ICON[n]}</svg>`;
let touch = matchMedia('(pointer:coarse)').matches, ui = 1; // playing by touch or with a mouse (see useTouch in pc.js), and how much larger everything is drawn on a big window
// Texts that differ: "[Tap|Click] it". The first is for touch, the second for a computer, where <tear> becomes the key for that action and <arm> the button for the arm on side s.
const words = (t, s = 'R') => t.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, a, b) => touch ? a : b.replace(/<(\w+)>/g, (_, k) => CONTROLS[k === 'arm' ? 'arm' + s : k].say));

const SINGLE = Object.keys(SLOTS).filter(s => SLOTS[s].list !== ARMS); // the places he has one of. G.arms holds the two arms, and G.legs, G.head and so on the rest
// what a new game starts with
const freshArms = () => ({ arms: { L: 'human', R: 'human' }, ...Object.fromEntries(SINGLE.map(s => [s, starterFor(s)])), owned: Object.fromEntries(EXTRA.map(k => [k, false])), cond: Object.fromEntries(EXTRA.map(k => [k, 100])), tune: {}, trait: {}, rival: {} }); // tune, trait and rival: see tuning.js
const G = { yard: false, cells: 0, slot: 'R', fresh: [], turn: 0, intro: [], mode: 'title', auto: true, round: 1, scrap: 0, best: 0, ...freshArms(),
  robots: [], pool: [], tgt: null, time: 0, stop: 0, slow: 1, slowT: 0, cam: { yaw: 0, d: 7, h: 3, tilt: 0 }, fly: [], hints: {}, endT: 0, got: [], smashed: false };
const P = { p: new V3(0, 0, 5), v: new V3(), yaw: Math.PI, hp: 100, combo: 0, act: null, buf: null, bufT: 0, held: { L: false, R: false, H: false }, pressT: { L: -9, R: -9 }, chain: { L: null, R: null }, inv: 0, dodgeCd: 0, extra: 0, headCd: 0, calm: 0, queue: [], run: 0, step: 0, pose: {}, spin: 0, roll: 0, blink: 2, fit: Object.fromEntries(Object.keys(SLOTS).map(s => [s, 0])), flash: 0, perfect: false, sharp: 0 };
let R3, scene, camera, sun, fx, boy, scarves, world, W = 1, H = 1;
const JOINTS = ['torso', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR'];
const input = { x: 0, y: 0, id: null, sx: 0, sy: 0, st: 0, moved: false, keys: {} };
const t1 = new V3(), t2 = new V3(), t3 = new V3();

// ---------- saved progress (this browser only) ----------
const KEY = 'wrenchling-first-fight', YARD_KEY = 'wrenchling-scrapyard'; // the practice fights and the scrapyard are saved apart
const soloists = () => FIGHTS.slice(0, G.round - 1).filter(f => f.robots.length === 1).map(f => f.robots[0]); // robots he should have met alone by now
const saveState = () => ({ met: soloists().filter(t => !G.intro.includes(t)), round: G.round, scrap: G.scrap, best: G.best, arms: { ...G.arms }, ...Object.fromEntries(SINGLE.map(s => [s, G[s]])), owned: { ...G.owned }, cond: { ...G.cond }, tune: { ...G.tune }, trait: { ...G.trait }, rival: { ...G.rival }, ...(G.yard && { yard: yardState() }) });
const readSave = key => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
const newGame = () => Object.assign(G, { round: 1, intro: [], scrap: 0, best: 0, cells: 0, fresh: [], got: [], slot: 'R', ...freshArms() });
const powerMax = () => POWER + G.cells; // a battery found in the scrapyard adds one
const save = () => { try { localStorage.setItem(G.yard ? YARD_KEY : KEY, JSON.stringify(saveState())); } catch (e) { } };
function load(s) {
  if (!s || !(s.round >= 1)) return false;
  G.round = s.round; const met = s.met || ['loader', 'courier']; G.intro = soloists().filter(t => !met.includes(t)); // a robot added to the game since this save
  G.scrap = s.scrap | 0; G.best = s.best | 0; for (const k of EXTRA) { G.owned[k] = !!s.owned?.[k]; G.cond[k] = s.cond?.[k] ?? 100; }
  for (const k of EXTRA) { const t = s.tune?.[k], n = Array.isArray(t) ? t.findIndex((id, i) => !TUNING[k]?.[i]?.[id]) : 0; delete G.tune[k]; if (t?.length && n) G.tune[k] = n < 0 ? [...t] : t.slice(0, n); for (const o of ['trait', 'rival']) { delete G[o][k]; if (TRAITS[s[o]?.[k]]) G[o][k] = s[o][k]; } } // an upgrade that is no longer in the game is left out
  for (const k of ['L', 'R']) if (ARMS[s.arms?.[k]]) G.arms[k] = s.arms[k]; for (const q of SINGLE) if (SLOTS[q].list[s[q]]) G[q] = s[q]; return G.round > 1;
}

