// The field of eight: grid slots, rival driving brains, standings.
// Rivals follow a racing line, brake for the hairpin, use their items,
// and rubber-band gently so the pack stays in the fight without ever
// teleporting past a player who drives cleanly.
import { RACER_DEFS, MAX_SPEED, BOOST_SPEED, clamp } from './config.js';
import { findSegment } from './track.js';
import { rollItem } from './items.js';

export function createRacers(track) {
  // Player starts on the back row: seven colourful karts on the grid
  // ahead, the gantry over them, and three laps to pick them off.
  const grid = [
    { ahead: 0, offset: 0 },           // YOU, back row centre
    { ahead: 2650, offset: -0.45 },    // pole
    { ahead: 2650, offset: 0.45 },
    { ahead: 2000, offset: -0.45 },
    { ahead: 2000, offset: 0.45 },
    { ahead: 1350, offset: -0.45 },
    { ahead: 1350, offset: 0.45 },
    { ahead: 700, offset: -0.45 },
  ];
  return RACER_DEFS.map((def, i) => ({
    ...def,
    index: i,
    isPlayer: i === 0,
    progress: track.startZ - 800 + grid[i].ahead,
    offset: grid[i].offset,
    speed: 0,
    lap: 1,
    finished: false,
    finishTime: 0,
    spinTimer: 0,
    boostTimer: 0,
    shield: false,
    item: null,
    itemTimer: 2 + i * 1.7,
    wander: i * 1.37,
    steerVisual: 0,
    bounce: Math.random() * Math.PI * 2,
  }));
}

export function racerZ(racer, track) {
  return ((racer.progress % track.trackLength) + track.trackLength) % track.trackLength;
}

export function updateLap(racer, track) {
  const done = Math.floor(Math.max(0, racer.progress - track.startZ) / track.trackLength);
  racer.lap = Math.min(3, done + 1);
  return done; // laps completed
}

// One rival brain tick. `world` carries the track, the player's progress
// (for gentle rubber-banding) and callbacks for item effects.
export function updateRival(racer, dt, world) {
  const { track, player, time, onDropHazard } = world;
  if (racer.finished) {
    racer.speed = Math.max(0, racer.speed - MAX_SPEED * 0.3 * dt);
    racer.progress += racer.speed * dt;
    return;
  }
  const seg = findSegment(track.segments, racerZ(racer, track));
  const curve = Math.abs(seg.curve);

  if (racer.spinTimer > 0) {
    racer.spinTimer -= dt;
    racer.speed = Math.max(0, racer.speed - MAX_SPEED * 1.4 * dt);
    racer.progress += racer.speed * dt;
    return;
  }

  // Target speed: skill, corner braking, mild rubber-band.
  let target = MAX_SPEED * racer.skill;
  if (curve > 5.5) target *= 0.78;
  else if (curve > 3.5) target *= 0.88;
  else if (curve > 1.5) target *= 0.95;
  const gap = racer.progress - player.progress;
  if (gap > 9000) target *= 0.94;        // leader eases off a touch
  else if (gap < -9000) target *= 1.045; // trailer finds a second wind
  if (racer.boostTimer > 0) {
    racer.boostTimer -= dt;
    target = BOOST_SPEED * 0.96;
  }
  const accelRate = racer.speed < target ? MAX_SPEED * 0.42 : MAX_SPEED * 0.9;
  racer.speed += clamp(target - racer.speed, -accelRate * dt, accelRate * dt);
  racer.progress += racer.speed * dt;

  // Racing line: tuck to the inside of the corner, wander a little,
  // and steer around durian hazards and slower karts ahead.
  let lineTarget = clamp(-seg.curve * 0.11, -0.62, 0.62)
    + Math.sin(time * 0.35 + racer.wander) * 0.18;
  for (const hazard of world.hazards) {
    const ahead = segmentGap(hazard.segment, seg.index, track.segments.length);
    if (ahead > 0 && ahead < 9 && Math.abs(hazard.offset - racer.offset) < 0.45) {
      lineTarget = hazard.offset > 0 ? -0.65 : 0.65;
    }
  }
  const steerRate = 1.5 * dt * (0.4 + racer.speed / MAX_SPEED);
  racer.steerVisual = clamp((lineTarget - racer.offset) * 2, -1, 1);
  racer.offset += clamp(lineTarget - racer.offset, -steerRate, steerRate);
  racer.offset = clamp(racer.offset, -0.92, 0.92);
  racer.bounce += dt * (6 + racer.speed / MAX_SPEED * 14);

  // Items: pick one up on an item row, use it a few seconds later.
  if (!racer.item && seg.itemRow && Math.random() < dt * 2.2) {
    racer.item = rollItem(standingsPosition(world.racers, racer));
    racer.itemTimer = 2.5 + Math.random() * 4;
  }
  if (racer.item) {
    racer.itemTimer -= dt;
    if (racer.itemTimer <= 0) {
      useRivalItem(racer, world, seg);
      racer.item = null;
    }
  }
  void onDropHazard;
}

function useRivalItem(racer, world, seg) {
  if (racer.item === 'chili') racer.boostTimer = 1.7;
  else if (racer.item === 'coconut') racer.shield = true;
  else if (racer.item === 'durian') {
    world.onDropHazard(
      (seg.index - 3 + world.track.segments.length) % world.track.segments.length,
      racer.offset, racer);
  }
}

export function segmentGap(fromIndex, toIndex, total) {
  let gap = fromIndex - toIndex;
  if (gap < -total / 2) gap += total;
  if (gap > total / 2) gap -= total;
  return gap;
}

// Standings: finishers by time, then everyone else by progress.
export function raceStandings(racers) {
  return [...racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}
export function standingsPosition(racers, racer) {
  return raceStandings(racers).indexOf(racer) + 1;
}
