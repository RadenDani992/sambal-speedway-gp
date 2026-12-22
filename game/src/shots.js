// Screenshot presets (?shot=cover|grid|drift|finish): real game states,
// staged deterministically so the dossier screenshots show the complete
// racer — track, grid, item boxes, lap counter and a first-place finish.
// Normal play never touches this file's staging.
import { SEGMENT_LENGTH, MAX_SPEED, PLAYER_Z } from './config.js';
import { cameraPosition } from './track.js';
import { spawnConfetti, spawnBoostFlames, spawnDriftSparks } from './particles.js';

function placeField(state, playerFrac, gaps) {
  const { track, racers, player } = state;
  player.progress = track.startZ + playerFrac * track.trackLength;
  gaps.forEach((gap, i) => {
    const racer = racers[i + 1];
    if (!racer) return;
    racer.progress = player.progress + gap.ahead;
    racer.offset = gap.offset;
    racer.speed = MAX_SPEED * racer.skill;
    racer.lap = player.lap;
    racer.shield = Boolean(gap.shield);
    racer.boostTimer = gap.boost ? 1.2 : 0;
  });
  state.position = cameraPosition(player.progress, state.track.trackLength, PLAYER_Z);
}

export function applyShotPreset(state, name) {
  const { player } = state;
  state.frozen = true;
  if (name === 'grid') {
    state.mode = 'countdown';
    state.countdown = 2.35;
    player.lap = 1;
    state.raceTime = 0;
    state.position = cameraPosition(player.progress, state.track.trackLength, PLAYER_Z);
    state.banner = null;
    return true;
  }
  if (name === 'cover') {
    state.mode = 'race';
    player.lap = 2;
    player.offset = -0.18;
    player.speed = MAX_SPEED * 1.08;
    player.boostTimer = 1.4;
    state.item = 'chili';
    state.raceTime = 47.6;
    state.drifting = true;
    state.driftCharge = 0.82;
    state.steerVisual = -0.8;
    state.cornerName = 'PALM HAIRPIN · SHORTCUT INSIDE';
    placeField(state, 0.160, [
      { ahead: 780, offset: 0.44 },
      { ahead: 1650, offset: -0.48, shield: true },
      { ahead: -620, offset: 0.55 },
      { ahead: -1450, offset: -0.4 },
      { ahead: -2400, offset: 0.18 },
      { ahead: -3500, offset: -0.25 },
      { ahead: -4800, offset: 0.1 },
    ]);
    state.banner = { text: 'LAP 2', sub: 'ITEM BOXES AHEAD!', until: state.time + 99 };
    spawnBoostFlames(state.particles, state.width / 2 - 60, state.height - 30, true);
    spawnBoostFlames(state.particles, state.width / 2 + 60, state.height - 30, true);
    return true;
  }
  if (name === 'drift') {
    state.mode = 'race';
    player.lap = 2;
    player.offset = -1.42;              // on the sand shortcut
    player.speed = MAX_SPEED * 0.98;
    player.shield = true;
    state.item = 'coconut';
    state.raceTime = 58.2;
    state.drifting = true;
    state.driftCharge = 1;
    state.steerVisual = -1;
    state.cornerName = 'PALM HAIRPIN · SHORTCUT INSIDE';
    placeField(state, 0.154, [
      { ahead: 1300, offset: -0.55 },
      { ahead: 2300, offset: 0.35 },
      { ahead: 3500, offset: -0.15, boost: true },
      { ahead: -800, offset: -0.55 },
      { ahead: -1900, offset: 0.42 },
      { ahead: -3200, offset: -0.1 },
      { ahead: -4700, offset: 0.3 },
    ]);
    state.banner = { text: 'SHORTCUT!', sub: 'DRIFT BOOST READY — RELEASE SHIFT', until: state.time + 99 };
    for (let i = 0; i < 8; i++) {
      spawnDriftSparks(state.particles, state.width / 2 - 95, state.height - 24, 1);
      spawnDriftSparks(state.particles, state.width / 2 + 95, state.height - 24, 1);
    }
    return true;
  }
  if (name === 'finish') {
    state.mode = 'race';
    player.lap = 3;
    player.offset = 0.05;
    player.speed = MAX_SPEED * 1.12;
    player.boostTimer = 1.2;
    state.item = 'chili';
    state.raceTime = 96.4;
    state.steerVisual = 0.15;
    // Just short of the gantry on the final lap, leading the field.
    placeField(state, 0.972, [
      { ahead: -430, offset: 0.62 },
      { ahead: -980, offset: -0.5, shield: true },
      { ahead: -1700, offset: 0.2 },
      { ahead: -2600, offset: -0.35 },
      { ahead: -3600, offset: 0.45 },
      { ahead: -4800, offset: -0.15 },
      { ahead: -6200, offset: 0.3 },
    ]);
    // placeField measures from startZ; pull the player onto the
    // finish straight itself so the gantry fills the frame.
    player.progress = state.track.startZ - 2300 + 3 * state.track.trackLength;
    state.cornerName = 'FINISH STRAIGHT';
    state.racers.forEach((racer, i) => {
      if (i > 0) racer.progress = player.progress - [430, 980, 1700, 2600, 3600, 4800, 6200][i - 1];
      racer.lap = 3;
    });
    state.position = cameraPosition(player.progress, state.track.trackLength, PLAYER_Z);
    state.banner = { text: '🏁 FINISH — 1st!', sub: 'LAP 3/3 · YOU CROSS FIRST', until: state.time + 99 };
    spawnConfetti(state.particles, state.width, state.height);
    // Pre-age the confetti so it fills the frame in a still screenshot.
    for (const p of state.particles.list) {
      p.y += state.height * (0.25 + Math.random() * 0.55);
      p.age = p.life * 0.25;
    }
    void SEGMENT_LENGTH;
    return true;
  }
  return false;
}
