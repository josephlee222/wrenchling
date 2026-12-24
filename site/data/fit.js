// The frame that every robotic part he wears is built on. Parts of any kind join seamlessly, because they all get their joints from here:
// the same shoulder, elbow, wrist, hip, knee and ankle, at the same height and the same width. art-worn.js turns this into shapes.
// A new kind of part needs a paint below and its own details. test/seams.js measures every part against this file.
//
// Each line of a shape is [height, half width, half depth, sideways, forwards]. Heights count from the joint that the piece hangs on:
// shoulder, upper and hip pieces from the shoulder or the hip, fore and shin pieces from the elbow or the knee. Sideways: + is the outside.
'use strict';
const FIT = {
  arm: {
    cap: [[-.064, .124, .13, .02], [-.02, .13, .136, .02], [.045, .122, .128, .018], [.098, .088, .096, .012], [.116, .058, .066, .01]],
    capRim: [[-.098, .112, .118, .018], [-.09, .132, .138, .02], [-.066, .134, .14, .02], [-.058, .126, .132, .02]],
    capUnder: [[-.118, .084, .088, .014], [-.094, .114, .12, .018]],
    sleeve: [[-.158, .058, .06], [-.135, .074, .076], [-.112, .068, .07], [-.092, .078, .08, .01]], // black rubber between shoulder and upper arm
    upper: [[-.236, .06, .064], [-.215, .08, .084], [-.158, .084, .088], [-.138, .07, .074]],
    elbow: { y: -.29, r: .076, w: .172 },
    foreRim: [[-.078, .092, .096], [-.07, .1, .104], [-.05, .096, .1], [-.036, .074, .078]],
    fore: [[-.222, .084, .088], [-.18, .102, .106], [-.11, .11, .114], [-.072, .097, .101]],
    wristRim: [[-.246, .078, .082], [-.24, .09, .094], [-.224, .092, .096], [-.216, .082, .086]],
    wrist: { y: -.262, r: .066 }
  },
  leg: {
    hipRim: [[-.146, .086, .096], [-.138, .1, .114], [-.122, .102, .116], [-.116, .094, .106]],
    thigh: [[-.248, .068, .078], [-.226, .09, .1], [-.17, .098, .11], [-.142, .09, .102]],
    knee: { y: -.29, r: .07, w: .172 },
    shinRim: [[-.066, .084, .09], [-.058, .092, .098], [-.04, .088, .094], [-.028, .068, .074]],
    shin: [[-.176, .072, .078], [-.145, .088, .094], [-.092, .097, .104], [-.06, .086, .092]],
    ankleRim: [[-.198, .064, .07], [-.192, .078, .084], [-.178, .08, .086], [-.17, .07, .076]]
  },
  head: { ear: { x: .262, y: .225, z: 0, r: .09 }, band: { y: .215, r: .272, h: .05, wide: 2.56 }, neck: .098 } // where robotic ears plug in, and the band that carries robotic eyes round to them
};
// Colours of each kind, by their names in art.js. main: the shells, trim: the line round every shell, lite: small plates, accent: the ring in every joint.
// cut: how much of each corner is taken off, from square machinery to slim shells
const LIVERY = {
  breaker: { main: 'orange', trim: 'orangeDark', lite: 'orangeLite', accent: 'yellow', cut: .034 },
  swift: { main: 'white', trim: 'teal', lite: 'shell', accent: 'teal', cut: .062 },
  volt: { main: 'volt', trim: 'voltDark', lite: 'voltDark', accent: 'copper', cut: .052 },
  magnet: { main: 'red', trim: 'redDark', lite: 'chrome', accent: 'steel', cut: .044 }
};
