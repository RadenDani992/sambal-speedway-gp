// The Volcano Bay circuit: a sunset loop around a lagoon, built segment
// by segment. Named corners, item rows, boost pads and one sand shortcut
// that rewards the brave inside line through the Palm Hairpin.
import { SEGMENT_LENGTH, RUMBLE_LENGTH, ROAD } from './config.js';

const LENGTH = { none: 0, short: 8, medium: 16, long: 26 };
const CURVE = { none: 0, easy: 2, medium: 4, hard: 6, hairpin: 8 };
const HILL = { none: 0, low: 18, medium: 38, high: 62 };

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { x: 0, y: lastY(segments), z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
    p2: { world: { x: 0, y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
    sprites: [],
    cars: [],
    itemRow: false,
    boostPad: 0,          // -1 left, 0 none, 1 right, 2 centre
    shortcut: false,
    gantry: false,
    fog: 0,
    clip: 0,
    looped: false,
    color: Math.floor(n / RUMBLE_LENGTH) % 2 ? ROAD.dark : ROAD.light,
  });
}

function addRoad(segments, enter, hold, leave, curve, dy) {
  const startY = lastY(segments);
  const endY = startY + dy * SEGMENT_LENGTH;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) {
    addSegment(segments, curve * (n / enter),
      startY + (endY - startY) * easeInOut(n / total));
  }
  for (let n = 0; n < hold; n++) {
    addSegment(segments, curve,
      startY + (endY - startY) * easeInOut((enter + n) / total));
  }
  for (let n = 0; n < leave; n++) {
    addSegment(segments, curve * (1 - n / leave),
      startY + (endY - startY) * easeInOut((enter + hold + n) / total));
  }
}
function easeInOut(t) { return t * t * (3 - 2 * t); }
function addStraight(segments, num = LENGTH.medium) {
  addRoad(segments, num, num, num, CURVE.none, HILL.none);
}
function addHill(segments, num, height) {
  addRoad(segments, num, num, num, CURVE.none, height);
}
function addCurve(segments, num, curve, height = HILL.none) {
  addRoad(segments, num, num, num, curve, height);
}
function addSCurves(segments) {
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.easy, HILL.none);
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.medium, HILL.low);
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.easy, -HILL.low);
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.easy, HILL.medium);
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.medium, -HILL.medium);
}

// Deterministic pseudo-random so every load (and every screenshot) agrees.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildVolcanoBayCircuit() {
  const segments = [];
  // 1. Lantern Straight — the grid, the gantry, a first item row.
  addStraight(segments, LENGTH.short);
  // 2. Lagoon Sweep right, climbing gently.
  addCurve(segments, LENGTH.long, CURVE.medium, HILL.low);
  // 3. Palm Hairpin left — the sand shortcut cuts its inside.
  addCurve(segments, LENGTH.medium, -CURVE.hairpin, HILL.none);
  const shortcutStart = segments.length - LENGTH.medium * 2;
  // 4. Volcano Climb, then a crest with a view of the bay.
  addHill(segments, LENGTH.long, HILL.high);
  addCurve(segments, LENGTH.medium, CURVE.easy, -HILL.low);
  // 5. Harbour S-curves between the lanterns and the boats.
  addSCurves(segments);
  // 6. Sunset Sweep — long, fast, downhill to the finish.
  addCurve(segments, LENGTH.long, -CURVE.medium, -HILL.high);
  addStraight(segments, LENGTH.medium);
  addCurve(segments, LENGTH.medium, CURVE.hard, HILL.none);
  // Close the loop back to the start height.
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium,
    CURVE.easy, -lastY(segments) / SEGMENT_LENGTH);

  const trackLength = segments.length * SEGMENT_LENGTH;
  decorateCircuit(segments, shortcutStart);
  return {
    segments,
    trackLength,
    startZ: 16 * SEGMENT_LENGTH,
    shortcutStart,
    minimap: buildMinimapPoints(segments),
    corners: [
      { at: 0.00, name: 'LANTERN STRAIGHT' },
      { at: 0.04, name: 'LAGOON SWEEP' },
      { at: 0.14, name: 'PALM HAIRPIN · SHORTCUT INSIDE' },
      { at: 0.21, name: 'VOLCANO CLIMB' },
      { at: 0.38, name: 'HARBOUR S-CURVES' },
      { at: 0.70, name: 'SUNSET SWEEP' },
      { at: 0.94, name: 'FINISH STRAIGHT' },
    ],
  };
}

function decorateCircuit(segments, shortcutStart) {
  const rand = seeded(20261223);
  const total = segments.length;
  for (let n = 0; n < total; n++) {
    const seg = segments[n];
    const side = n % 2 === 0 ? -1 : 1;
    // Roadside life, alternating sides so the road always feels dressed.
    if (n % 6 === 0) seg.sprites.push({ type: 'palm', offset: side * (2.1 + rand() * 1.6), scale: 0.9 + rand() * 0.5 });
    if (n % 9 === 4) seg.sprites.push({ type: 'lantern', offset: -side * 1.45, scale: 1 });
    if (n % 37 === 12) seg.sprites.push({ type: 'billboard', offset: side * 3.05, scale: 1, word: ['SAMBAL!', 'BOOST →', 'VOLCANO BAY', 'DRIFT!', 'SHORTCUT ↓'][Math.floor(rand() * 5)] });
    if (n % 53 === 20) seg.sprites.push({ type: 'hut', offset: -side * 3.5, scale: 1 });
    if (n % 71 === 30) seg.sprites.push({ type: 'boat', offset: side * 4.4, scale: 1 });
    if (n % 13 === 7) seg.sprites.push({ type: 'flowers', offset: side * 1.35, scale: 1 });
  }
  // Item rows: five floating boxes across the road, six times a lap.
  // A trailing kart gets the stronger comeback items (see items.js).
  for (const frac of [0.06, 0.20, 0.34, 0.50, 0.66, 0.84]) {
    const seg = segments[Math.floor(total * frac)];
    if (seg) seg.itemRow = true;
  }
  // Boost pads on the racing line out of the big corners.
  for (const [frac, lane] of [[0.16, 0], [0.30, -1], [0.45, 1], [0.62, 0], [0.80, -1], [0.92, 0]]) {
    const seg = segments[Math.floor(total * frac)];
    if (seg) seg.boostPad = lane === 0 ? 2 : lane;
  }
  // The sand shortcut: a pale cut across the inside of the hairpin.
  // Riding it (|x| beyond the kerb on the inside) keeps your speed and
  // feeds you boost pads; the long way round is safe but slow.
  for (let n = shortcutStart; n < shortcutStart + LENGTH.medium * 2 && n < total; n++) {
    segments[n].shortcut = true;
    if (n % 10 === 4) segments[n].boostPad = -1;
  }
  // Start/finish: chequered band plus the gantry the field grids under.
  for (let n = 14; n < 14 + RUMBLE_LENGTH * 2; n++) {
    segments[n].color = n % 2 ? ROAD.finish : ROAD.start;
  }
  segments[16].gantry = true;
  segments[10].sprites.push({ type: 'billboard', offset: 2.7, scale: 1, word: 'FINISH!' });
}

export function findSegment(segments, z) {
  const index = Math.floor(z / SEGMENT_LENGTH) % segments.length;
  return segments[(index + segments.length) % segments.length];
}

// Camera z for a race progress value, wrapped into the current lap so
// segment projection stays correct after crossing the start line.
export function cameraPosition(progress, trackLength, playerZ) {
  const z = (progress - playerZ) % trackLength;
  return z < 0 ? z + trackLength : z;
}

// A little top-down outline for the HUD minimap: a closed spline through
// the circuit's named corners (start at the bottom, Lagoon Sweep up the
// right, Palm Hairpin across the top, Harbour S down the left). Dots
// ride it by race progress fraction.
function buildMinimapPoints() {
  const control = [
    [0.42, 0.92], [0.72, 0.88], [0.90, 0.68], [0.88, 0.42],
    [0.68, 0.24], [0.42, 0.14], [0.20, 0.22], [0.14, 0.44],
    [0.30, 0.58], [0.18, 0.74], [0.26, 0.90],
  ];
  const points = [];
  const samplesPerSpan = 16;
  for (let i = 0; i < control.length; i++) {
    const p0 = control[(i - 1 + control.length) % control.length];
    const p1 = control[i];
    const p2 = control[(i + 1) % control.length];
    const p3 = control[(i + 2) % control.length];
    for (let j = 0; j < samplesPerSpan; j++) {
      const t = j / samplesPerSpan;
      const t2 = t * t, t3 = t2 * t;
      const catmull = (a, b, c, d) => 0.5 * (
        2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2
        + (-a + 3 * b - 3 * c + d) * t3);
      points.push({
        x: catmull(p0[0], p1[0], p2[0], p3[0]),
        y: catmull(p0[1], p1[1], p2[1], p3[1]),
        frac: (i * samplesPerSpan + j) / (control.length * samplesPerSpan),
      });
    }
  }
  return points;
}

export function cornerNameAt(track, frac) {
  let name = track.corners[0].name;
  for (const corner of track.corners) if (frac >= corner.at) name = corner.name;
  return name;
}
