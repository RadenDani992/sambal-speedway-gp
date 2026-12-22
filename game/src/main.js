// Sambal Speedway GP — boot, race state machine and player physics.
// Drift the Volcano Bay circuit for three laps against seven rivals:
// grab item boxes, charge drift boosts, cut the sand shortcut, and
// cross the gantry first. Keyboard, mouse and touch all drive.
import {
  SEGMENT_LENGTH, MAX_SPEED, BOOST_SPEED, OFFROAD_LIMIT, ACCEL, BRAKING,
  DECEL, OFFROAD_DECEL, CENTRIFUGAL, PLAYER_Z, TOTAL_LAPS, clamp, ordinal,
} from './config.js';
import { buildVolcanoBayCircuit, findSegment, cornerNameAt, cameraPosition } from './track.js';
import { createRacers, updateRival, updateLap, raceStandings, standingsPosition, racerZ } from './racers.js';
import { makeItemBoxes, updateItemBoxes, rollItem, dropHazard, updateHazards, ITEMS } from './items.js';
import { createParticles, updateParticles, drawParticles, spawnBurst, spawnDriftSparks, spawnBoostFlames, spawnDust, spawnConfetti } from './particles.js';
import { createAudio, unlockAudio, updateAudio, toggleMute, sfx } from './audio.js';
import { createInput, readControls, clearPresses } from './input.js';
import { renderWorld } from './render.js';
import { drawHud, drawCountdown, drawTitle, drawResults, drawPaused } from './hud.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const state = {
  mode: 'title',            // title | countdown | race | finished | results
  paused: false,
  frozen: false,            // screenshot presets hold the staged state
  time: 0,
  raceTime: 0,
  countdown: 0,
  lastCountBeep: 4,
  track: buildVolcanoBayCircuit(),
  racers: [],
  player: null,
  position: 0,              // camera z; player progress is position + PLAYER_Z
  skyOffset: 0,
  hillOffset: 0,
  steerVisual: 0,
  drifting: false,
  driftCharge: 0,
  driftDirection: 0,
  spinTimer: 0,
  shake: 0,
  shakeY: 0,
  item: null,
  roulette: 0,
  itemBoxes: [],
  hazards: [],
  particles: createParticles(),
  audio: createAudio(),
  banner: null,
  cornerName: 'LANTERN STRAIGHT',
  standingsPos: 8,
  lapStartTime: 0,
  bestLap: 0,
  finishDelay: 0,
  bumpCooldown: 0,
  padCooldown: 0,
  shortcutAnnouncedLap: 0,
  touchMode: false,
  touchButtons: [],
  playButton: null,
  playerScreen: { x: 0, y: 0, w: 280 },
  playerSegment: null,
  width: 1280,
  height: 720,
};
Object.defineProperty(state, 'positionRank', { get: () => state.standingsPos });

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  canvas.width = Math.round(state.width * dpr);
  canvas.height = Math.round(state.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function setBanner(text, sub = '', seconds = 2.1) {
  state.banner = { text, sub, until: state.time + seconds };
}
function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function resetRace() {
  state.racers = createRacers(state.track);
  state.player = state.racers[0];
  state.itemBoxes = makeItemBoxes(state.track);
  state.hazards = [];
  state.particles.list.length = 0;
  state.raceTime = 0;
  state.item = null;
  state.roulette = 0;
  state.drifting = false;
  state.driftCharge = 0;
  state.spinTimer = 0;
  state.shake = 0;
  state.banner = null;
  state.lapStartTime = 0;
  state.bestLap = 0;
  state.shortcutAnnouncedLap = 0;
  state.position = cameraPosition(state.player.progress, state.track.trackLength, PLAYER_Z);
  state.standingsPos = standingsPosition(state.racers, state.player);
  state.cornerName = 'LANTERN STRAIGHT';
}

function startRace() {
  unlockAudio(state.audio);
  resetRace();
  state.mode = 'countdown';
  state.countdown = 3.25;
  state.lastCountBeep = 4;
  state.paused = false;
  announce('Race starting. Three laps, eight karts. Good luck!');
}

const input = createInput(canvas, {
  onKey(code) {
    unlockAudio(state.audio);
    if (code === 'KeyM') {
      const muted = toggleMute(state.audio);
      setBanner(muted ? 'SOUND OFF' : 'SOUND ON', '', 1.1);
      return;
    }
    if (state.mode === 'title' && (code === 'Enter' || code === 'Space')) { startRace(); return; }
    if (state.mode === 'results' && (code === 'Enter' || code === 'Space' || code === 'KeyR')) { startRace(); return; }
    if (code === 'KeyP' || code === 'Escape' || code === 'KeyH') {
      if (state.mode === 'race' || state.mode === 'countdown') state.paused = !state.paused;
      return;
    }
    if (state.paused) return;
    if (code === 'KeyE' || code === 'Enter') useItem();
    if (code === 'KeyR' && state.mode === 'race') startRace();
    if (code === 'KeyF' && state.mode === 'race') resetKartToRoad();
  },
  onPointerDown(event) {
    unlockAudio(state.audio);
    if (event.pointerType === 'touch') state.touchMode = true;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if ((state.mode === 'title' || state.mode === 'results') && insidePlayButton(x, y)) {
      sfx.click(state.audio);
      startRace();
      return;
    }
    if (state.mode !== 'race' || state.paused) return;
    for (const button of state.touchButtons) {
      if (Math.hypot(x - button.cx, y - button.cy) <= button.r * 1.25) {
        if (button.id === 'item') useItem();
        else input.touch[button.id] = true;
        return;
      }
    }
    if (event.pointerType === 'mouse') useItem();
  },
  onPointerUp() {
    input.touch.left = input.touch.right = input.touch.gas = input.touch.drift = false;
  },
});

function insidePlayButton(x, y) {
  const b = state.playButton;
  return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function resetKartToRoad() {
  state.player.offset = 0;
  state.player.speed = Math.min(state.player.speed, MAX_SPEED * 0.4);
  state.spinTimer = 0;
  setBanner('BACK ON TRACK', '', 1.2);
}

function useItem() {
  if (state.mode !== 'race' || !state.item || state.roulette > 0) return;
  const item = state.item;
  state.item = null;
  const player = state.player;
  if (item === 'chili') {
    player.boostTimer = Math.max(player.boostTimer, 1.9);
    sfx.boost(state.audio);
    setBanner('🌶 SAMBAL BOOST!', '', 1.3);
    spawnBoostFlames(state.particles, state.playerScreen.x - 55, state.playerScreen.y - 14, true);
    spawnBoostFlames(state.particles, state.playerScreen.x + 55, state.playerScreen.y - 14, true);
  } else if (item === 'coconut') {
    player.shield = true;
    sfx.shield(state.audio);
    setBanner('🥥 COCONUT SHIELD UP', 'blocks one hit', 1.5);
  } else if (item === 'durian') {
    const segIndex = Math.floor(racerZ(player, state.track) / SEGMENT_LENGTH);
    dropHazard(state,
      (segIndex - 3 + state.track.segments.length) % state.track.segments.length,
      player.offset, player);
    sfx.drop(state.audio);
    setBanner('DURIAN DROPPED!', 'mind the spikes behind you', 1.4);
  }
  announce(`${ITEMS[item].label} used.`);
}

function updatePlayer(dt) {
  const player = state.player;
  const controls = readControls(input);
  const speedPercent = player.speed / MAX_SPEED;
  const seg = state.playerSegment
    || findSegment(state.track.segments, player.progress);
  const startProgress = player.progress;

  if (state.spinTimer > 0) {
    state.spinTimer -= dt;
    player.speed = Math.max(0, player.speed - MAX_SPEED * 1.5 * dt);
    state.drifting = false;
    state.driftCharge = 0;
  } else {
    // Steering: lateral speed grows with road speed; drifting turns harder.
    const dx = dt * 1.42 * Math.min(1.25, speedPercent);
    player.offset += controls.steer * dx * (state.drifting ? 1.45 : 1);
    player.offset -= dx * speedPercent * seg.curve * CENTRIFUGAL;
    state.steerVisual += (controls.steer - state.steerVisual) * Math.min(1, dt * 9);
    updateDrift(dt, controls);

    // Pedals.
    if (player.boostTimer > 0) {
      player.boostTimer -= dt;
      player.speed += (BOOST_SPEED - player.speed) * Math.min(1, dt * 2.6);
      spawnBoostFlames(state.particles, state.playerScreen.x - state.playerScreen.w * 0.20, state.playerScreen.y - 10);
      spawnBoostFlames(state.particles, state.playerScreen.x + state.playerScreen.w * 0.20, state.playerScreen.y - 10);
    } else if (controls.gas) {
      player.speed += ACCEL * dt * (state.drifting ? 0.72 : 1);
    } else if (controls.brake) {
      player.speed += BRAKING * dt;
    } else {
      player.speed += DECEL * dt;
    }

    // Off-road: grass drags hard, but the hairpin sand is a real shortcut.
    const onSand = seg.shortcut && player.offset < -1.0 && player.offset > -2.05;
    if (Math.abs(player.offset) > 1.02 && !onSand) {
      if (player.speed > OFFROAD_LIMIT) player.speed += OFFROAD_DECEL * dt;
      if (player.speed > 600) {
        spawnDust(state.particles, state.playerScreen.x - state.playerScreen.w * 0.36, state.playerScreen.y - 8);
        spawnDust(state.particles, state.playerScreen.x + state.playerScreen.w * 0.36, state.playerScreen.y - 8);
        state.shake = Math.max(state.shake, 2.2);
      }
    }
    if (onSand && state.shortcutAnnouncedLap !== player.lap) {
      state.shortcutAnnouncedLap = player.lap;
      setBanner('🏖 SAND SHORTCUT!', 'boost pads on the inside line', 1.8);
      sfx.pad(state.audio);
    }
    player.offset = clamp(player.offset, -2.35, 2.35);
    player.speed = clamp(player.speed, 0, BOOST_SPEED);
  }

  player.progress += player.speed * dt;
  state.position = cameraPosition(player.progress, state.track.trackLength, PLAYER_Z);

  // Parallax backdrop drifts against the corner.
  const movedSegments = (player.progress - startProgress) / SEGMENT_LENGTH;
  state.skyOffset += seg.curve * movedSegments * 7;
  state.hillOffset += seg.curve * movedSegments * 16;

  checkItemPickup(seg);
  checkBoostPad(seg);
  checkHazardHit(player, true);
  checkRivalBumps(dt);
}

function updateDrift(dt, controls) {
  const player = state.player;
  const canDrift = controls.drift && controls.steer !== 0
    && player.speed > MAX_SPEED * 0.42 && state.spinTimer <= 0;
  if (canDrift) {
    if (!state.drifting) {
      state.drifting = true;
      state.driftDirection = Math.sign(controls.steer);
      state.driftCharge = 0;
    }
    const before = state.driftCharge;
    state.driftCharge = Math.min(1.15, state.driftCharge + dt / 0.88);
    if (before < 1 && state.driftCharge >= 1) {
      sfx.driftReady(state.audio);
      setBanner('DRIFT BOOST READY!', 'release Shift', 1.1);
    }
    const rearY = state.playerScreen.y - 12;
    spawnDriftSparks(state.particles, state.playerScreen.x - state.playerScreen.w * 0.38, rearY, state.driftCharge);
    spawnDriftSparks(state.particles, state.playerScreen.x + state.playerScreen.w * 0.38, rearY, state.driftCharge);
  } else if (state.drifting) {
    // Release: a full charge pays out as a mini-turbo.
    if (state.driftCharge >= 1) {
      player.boostTimer = Math.max(player.boostTimer, 0.95);
      sfx.boost(state.audio);
      setBanner('💨 DRIFT BOOST!', '', 1.1);
    }
    state.drifting = false;
    state.driftCharge = 0;
  }
}

function checkItemPickup(seg) {
  if (state.item || state.roulette > 0) return;
  for (const box of state.itemBoxes) {
    if (box.segment !== seg.index || box.taken > 0) continue;
    if (Math.abs(box.offset - state.player.offset) < 0.34) {
      box.taken = 7;               // respawns for the next lap / rival
      state.roulette = 0.85;
      sfx.pickup(state.audio);
      spawnBurst(state.particles, state.playerScreen.x, state.playerScreen.y - state.playerScreen.w * 0.55, {
        count: 22, color: ['#ffd23f', '#ff9f2a', '#fff6e0'], speed: 300, size: 5,
      });
      announce('Item box! Rolling your item.');
      return;
    }
  }
}

function checkBoostPad(seg) {
  if (seg.boostPad === 0 || state.padCooldown > 0) return;
  const lane = seg.boostPad === 2 ? 0 : seg.boostPad * 0.55;
  const onPad = Math.abs(state.player.offset - lane) < 0.42
    || (seg.shortcut && state.player.offset < -1.0);
  if (!onPad || state.player.speed < 500) return;
  state.padCooldown = 1.4;
  state.player.boostTimer = Math.max(state.player.boostTimer, 0.8);
  sfx.pad(state.audio);
  spawnBurst(state.particles, state.playerScreen.x, state.playerScreen.y - 20, {
    count: 16, color: ['#18c8c0', '#bfe9ff', '#fff6e0'], speed: 260, size: 5,
  });
}

function checkHazardHit(racer, isPlayer) {
  const segIndex = Math.floor(racerZ(racer, state.track) / SEGMENT_LENGTH);
  for (let i = state.hazards.length - 1; i >= 0; i--) {
    const hazard = state.hazards[i];
    if (hazard.segment !== segIndex || hazard.age < 0.35) continue;
    if (Math.abs(hazard.offset - racer.offset) > 0.40) continue;
    if (racer.spinTimer > 0) continue;
    state.hazards.splice(i, 1);
    if (racer.shield) {
      racer.shield = false;
      if (isPlayer) {
        sfx.shield(state.audio);
        setBanner('🛡 SHIELD SAVED YOU!', 'the durian is spent', 1.6);
        spawnBurst(state.particles, state.playerScreen.x, state.playerScreen.y - 90, {
          count: 20, color: ['#8ae2ff', '#fff6e0'], speed: 280, size: 5,
        });
      }
      return;
    }
    racer.spinTimer = 1.1;
    racer.speed *= 0.22;
    if (isPlayer) {
      state.spinTimer = 1.1;
      state.shake = 9;
      sfx.spin(state.audio);
      setBanner('💫 DURIAN SPIN!', 'one spin, then back in it', 1.7);
      announce('You hit a durian and spun out.');
    }
    return;
  }
}

function checkRivalBumps(dt) {
  state.bumpCooldown = Math.max(0, state.bumpCooldown - dt);
  const player = state.player;
  for (const racer of state.racers) {
    if (racer.isPlayer) continue;
    const gap = racer.progress - player.progress;
    if (Math.abs(gap) > 460) continue;
    if (Math.abs(racer.offset - player.offset) > 0.46) continue;
    // Side-by-side contact: nudge apart, scrub a little speed.
    const push = player.offset <= racer.offset ? -1 : 1;
    player.offset += push * dt * 1.7;
    racer.offset -= push * dt * 1.1;
    if (gap > 0 && player.speed > racer.speed) {
      player.speed = Math.max(racer.speed * 0.94, player.speed - MAX_SPEED * 0.5 * dt);
    }
    if (state.bumpCooldown <= 0) {
      state.bumpCooldown = 0.45;
      state.shake = Math.max(state.shake, 4.5);
      sfx.bump(state.audio);
      spawnBurst(state.particles,
        state.playerScreen.x + push * state.playerScreen.w * 0.42,
        state.playerScreen.y - 50,
        { count: 10, color: ['#ffd23f', '#fff6e0'], speed: 210, size: 4 });
    }
  }
}

function updateRivals(dt) {
  const world = {
    track: state.track,
    racers: state.racers,
    player: state.player,
    hazards: state.hazards,
    time: state.time,
    onDropHazard: (segment, offset, owner) => dropHazard(state, segment, offset, owner),
  };
  for (const racer of state.racers) {
    if (racer.isPlayer) continue;
    updateRival(racer, dt, world);
    checkHazardHit(racer, false);
    const done = updateLap(racer, state.track);
    if (!racer.finished && done >= TOTAL_LAPS) {
      racer.finished = true;
      racer.finishTime = state.raceTime;
    }
  }
}

function updateRaceProgress() {
  const player = state.player;
  const previousLap = player.lap;
  const done = updateLap(player, state.track);
  state.standingsPos = standingsPosition(state.racers, player);
  const frac = racerZ(player, state.track) / state.track.trackLength;
  state.cornerName = cornerNameAt(state.track, frac);

  if (player.lap > previousLap && state.mode === 'race') {
    const lapTime = state.raceTime - state.lapStartTime;
    if (!state.bestLap || lapTime < state.bestLap) state.bestLap = lapTime;
    state.lapStartTime = state.raceTime;
    if (player.lap >= TOTAL_LAPS) {
      setBanner('🏁 FINAL LAP!', `you are ${ordinal(state.standingsPos)} of 8`, 2.4);
      sfx.finalLap(state.audio);
    } else {
      setBanner(`LAP ${player.lap}`, `you are ${ordinal(state.standingsPos)} of 8`, 2.1);
      sfx.lap(state.audio);
    }
    announce(`Lap ${player.lap} of ${TOTAL_LAPS}. Position ${state.standingsPos} of 8.`);
  }

  if (state.mode === 'race' && done >= TOTAL_LAPS && !player.finished) {
    player.finished = true;
    player.finishTime = state.raceTime;
    const lapTime = state.raceTime - state.lapStartTime;
    if (!state.bestLap || lapTime < state.bestLap) state.bestLap = lapTime;
    state.mode = 'finished';
    state.finishDelay = 3.0;
    const pos = standingsPosition(state.racers, player);
    state.standingsPos = pos;
    setBanner(pos === 1 ? '🏆 YOU WIN!' : `FINISHED ${ordinal(pos).toUpperCase()}`,
      pos === 1 ? 'first across the gantry' : 'the gantry is yours next race', 3.0);
    sfx.finish(state.audio);
    spawnConfetti(state.particles, state.width, state.height);
    announce(`Finished ${ordinal(pos)} of 8.`);
  }
}

function update(dt) {
  state.time += dt;
  state.padCooldown = Math.max(0, state.padCooldown - dt);
  state.shake = Math.max(0, state.shake - dt * 26);
  state.shakeY = state.shake ? (Math.random() - 0.5) * state.shake : 0;
  updateParticles(state.particles, dt);
  updateItemBoxes(state.itemBoxes, dt);
  updateHazards(state, dt);

  if (state.frozen) {
    state.standingsPos = standingsPosition(state.racers, state.player);
    return;
  }
  if (state.paused) return;

  if (state.mode === 'title') {
    // Attract mode: the field cruises the circuit behind the title.
    state.player.speed = MAX_SPEED * 0.62;
    state.player.offset = Math.sin(state.time * 0.45) * 0.4;
    state.player.progress += state.player.speed * dt;
    state.position = cameraPosition(state.player.progress, state.track.trackLength, PLAYER_Z);
    updateRivals(dt);
    state.cornerName = cornerNameAt(state.track,
      racerZ(state.player, state.track) / state.track.trackLength);
  } else if (state.mode === 'countdown') {
    state.countdown -= dt;
    const beep = Math.ceil(state.countdown);
    if (beep !== state.lastCountBeep && beep >= 1) {
      state.lastCountBeep = beep;
      sfx.countBeep(state.audio);
    }
    if (state.countdown <= 0) {
      state.mode = 'race';
      state.raceTime = 0;
      state.lapStartTime = 0;
      setBanner('GO!', 'drift the corners · grab the ? boxes', 1.5);
      sfx.goBeep(state.audio);
      announce('Go!');
    }
  } else if (state.mode === 'race') {
    state.raceTime += dt;
    if (state.roulette > 0) {
      state.roulette -= dt;
      if (Math.random() < 0.55) sfx.roulette(state.audio);
      if (state.roulette <= 0) {
        state.item = rollItem(state.standingsPos);
        setBanner(`${ITEMS[state.item].label}!`, `${ITEMS[state.item].hint} — press E`, 1.6);
        sfx.pickup(state.audio);
        announce(`You got the ${ITEMS[state.item].label}. Press E to use it.`);
      }
    }
    updatePlayer(dt);
    updateRivals(dt);
    updateRaceProgress();
  } else if (state.mode === 'finished') {
    state.raceTime += dt;
    state.finishDelay -= dt;
    // Victory cruise: auto-drive while the confetti falls.
    state.player.speed += (MAX_SPEED * 0.55 - state.player.speed) * Math.min(1, dt * 1.5);
    state.player.offset += (0 - state.player.offset) * Math.min(1, dt * 1.2);
    state.player.progress += state.player.speed * dt;
    state.position = cameraPosition(state.player.progress, state.track.trackLength, PLAYER_Z);
    updateRivals(dt);
    if (state.standingsPos === 1 && Math.random() < dt * 1.4) {
      spawnConfetti(state.particles, state.width, state.height);
    }
    if (state.finishDelay <= 0) state.mode = 'results';
  } else if (state.mode === 'results') {
    if (state.standingsPos === 1 && Math.random() < dt * 0.5) {
      spawnConfetti(state.particles, state.width, state.height);
    }
  }

  const racing = state.mode === 'race' || state.mode === 'finished' || state.mode === 'countdown';
  updateAudio(state.audio, dt,
    state.player ? state.player.speed / BOOST_SPEED : 0,
    state.drifting, racing);
  clearPresses(input);
}

function draw() {
  const { width: w, height: h } = state;
  ctx.save();
  if (state.shake > 0.4) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake * 0.6);
  }
  renderWorld(ctx, state, w, h);
  ctx.restore();
  drawParticles(ctx, state.particles);

  if (state.mode === 'title') {
    drawTitle(ctx, state, w, h);
  } else {
    drawHud(ctx, state, w, h);
    if (state.mode === 'countdown') drawCountdown(ctx, state, w, h);
    if (state.mode === 'results') drawResults(ctx, state, w, h);
  }
  if (state.paused) drawPaused(ctx, state, w, h);
}

// Boot: grid the field, honour a screenshot preset if asked, then loop.
resetRace();
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  applyShotPreset(state, shotName);
  state.standingsPos = standingsPosition(state.racers, state.player);
} else {
  // Title attract scene: spread the field up the road so the karts,
  // item boxes and sunset read behind the title instead of bunching.
  state.racers.forEach((racer, i) => {
    if (i > 0) {
      racer.progress += 2600 + i * 1750;
      racer.speed = MAX_SPEED * 0.62;
    }
  });
  state.player.speed = MAX_SPEED * 0.62;
}
window.__sambal = state;   // handy for automated playthrough audits

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.09, Math.max(0, (now - lastTimestamp) / 1000));
  lastTimestamp = now;
  // Substep slow frames so physics stays stable and game time keeps
  // pace with the clock even on a busy machine.
  const steps = dt > 0.04 ? 2 : 1;
  for (let i = 0; i < steps; i++) update(dt / steps);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
