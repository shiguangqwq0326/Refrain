/* Refrain · world units. The visual, acoustic and collision maps share these seams. */
(() => {
  'use strict';
  const R = globalThis.Refrain ||= {};
  const ground = x => x < 27 ? 0 : x < 29 ? 1 : x < 31 ? 2 : x <= 56 ? 3 :
    x < 62 ? 3 - (x - 56) / 6 : x < 72 ? 0 : x < 82 ? -4 : -13;
  R.WORLD = Object.freeze({
    unit: 16, hz: 120, end: 98, ground,
    risers: [{ x: 27, y: 1 }, { x: 29, y: 2 }, { x: 31, y: 3 }],
    cliffs: [{ x: 62, y: 2 }, { x: 72, y: 0 }, { x: 82, y: -4 }],
    platforms: [{ a: 37, b: 44, y: 9 }, { a: 44.5, b: 47, y: 7 }, { a: 47.75, b: 50, y: 5 }],
    door: { x: 55, w: 2.25, y: 3, h: 4.5, px: 53.5, py: 3.75 },
    spawn: { x: 16, y: 0 }, lily: { x: 40, y: 9, dir: 1 },
    // A pair of unused slits and five attached plants. No extra puzzle state.
    wall: { slits: [3.45, 5.25], sites: [2, 3.2, 4.75, 6.25, 7.75, 9.25, 10.8, 12] },
    roots: [4.25, 5.875, 7.5, 9.125, 10.75].map((x, i) =>
      ({ x, y: 0, dir: -1, droop: i === 2 })),
    grove: [83.75, 84.9, 85.75, 90.875, 91.8, 94.75, 96.4].map((x, i) =>
      ({ x, y: -13, dir: i < 3 ? 1 : -1, droop: i === 1 })),
    speed: 7.5, gravity: 38.4, jump: 14.4, foot: 0.35, height: 2.25,
    beatTicks: 90, notes: [74, 69, 76, null, 77, 76, 74, null],
    accents: [1, .78, .88, 0, 1, .80, .86, 0]
  });
  R.clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  R.lerp = (a, b, k) => a + (b - a) * k;
  R.smooth = (a, b, x) => {
    const t = R.clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
})();
