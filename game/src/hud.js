// HUD and screens: lap counter, position, item slot, minimap, drift
// meter, title, countdown and results. Big, high-contrast pills so the
// race state reads at a glance — even in a shrunk screenshot.
import { TOTAL_LAPS, MAX_SPEED, BOOST_SPEED, formatTime, ordinal, clamp } from './config.js';
import { ITEMS, drawItemIcon } from './items.js';
import { raceStandings, racerZ } from './racers.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

function pill(ctx, x, y, w, h, fill = 'rgba(18,12,42,0.78)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h * 0.32);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,224,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function label(ctx, text, x, y, size, color = '#fff6e0', align = 'left', weight = 900) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${Math.round(size)}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, state, w, h) {
  const u = Math.min(w / 1280, h / 560);       // HUD unit, screenshot-safe
  const player = state.player;
  const position = state.standingsPos;

  // Lap counter, top-left — the single most important number.
  pill(ctx, 18 * u + 6, 14, 196 * u + 40, 62 * u + 16);
  label(ctx, 'LAP', 34 * u + 12, 14 + (62 * u + 16) / 2, 21 * u + 7, '#ffd23f');
  label(ctx, `${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`,
    96 * u + 30, 14 + (62 * u + 16) / 2 + 1, 40 * u + 13);
  if (player.lap >= TOTAL_LAPS && state.mode === 'race') {
    label(ctx, 'FINAL LAP!', 34 * u + 12, 92 * u + 34, 17 * u + 6, '#ff8a5c');
  }

  // Position and race time, top-right.
  const posW = 238 * u + 52;
  pill(ctx, w - posW - 24, 14, posW, 62 * u + 16);
  label(ctx, ordinal(position), w - posW + 2, 14 + (62 * u + 16) / 2 + 1,
    42 * u + 14, position === 1 ? '#ffd23f' : '#fff6e0');
  label(ctx, `of ${state.racers.length}`, w - posW + 88 * u + 24,
    14 + (62 * u + 16) / 2 + 5, 15 * u + 5, '#cbb8ff');
  label(ctx, formatTime(state.raceTime), w - 38, 14 + (62 * u + 16) / 2 + 1,
    21 * u + 7, '#bfe9ff', 'right');

  // Corner name, top-centre, small and out of the road's way.
  const corner = state.cornerName;
  ctx.font = `800 ${Math.round(15 * u + 6)}px ${FONT}`;
  const cw = ctx.measureText(corner).width + 34;
  pill(ctx, w / 2 - cw / 2, 14, cw, 34 * u + 10, 'rgba(18,12,42,0.55)');
  label(ctx, corner, w / 2, 14 + (34 * u + 10) / 2 + 1, 15 * u + 6, '#ffe9a8', 'center', 800);

  drawMinimap(ctx, state, w, h, u);
  drawItemSlot(ctx, state, w, h, u);
  drawSpeedometer(ctx, state, w, h, u);
  if (state.drifting || state.driftCharge > 0) drawDriftMeter(ctx, state, w, h, u);
  if (state.banner && state.time < state.banner.until) drawBanner(ctx, state, w, h, u);
  if (state.touchMode && state.mode === 'race') drawTouchControls(ctx, state, w, h, u);
}

function drawMinimap(ctx, state, w, h, u) {
  const size = 150 * u + 44;
  const x = 18, y = h - size - 16;
  pill(ctx, x, y, size, size, 'rgba(18,12,42,0.62)');
  const pts = state.track.minimap;
  const px = (p) => x + 12 + p.x * (size - 24);
  const py = (p) => y + 12 + p.y * (size - 24);
  ctx.strokeStyle = 'rgba(255,246,224,0.85)';
  ctx.lineWidth = Math.max(3, 6 * u);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p), py(p)) : ctx.lineTo(px(p), py(p))));
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(42,42,61,0.9)';
  ctx.lineWidth = Math.max(1.5, 3 * u);
  ctx.stroke();
  // Start tick.
  const start = pts[0];
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(px(start) - 3, py(start) - 3, 6, 6);
  // Racer dots in body colours; the player is ringed white.
  for (const racer of state.racers) {
    const frac = racerZ(racer, state.track) / state.track.trackLength;
    const idx = Math.floor(frac * pts.length) % pts.length;
    const p = pts[idx];
    ctx.fillStyle = racer.body;
    ctx.beginPath();
    ctx.arc(px(p), py(p), racer.isPlayer ? 6.5 * u + 2.5 : 4.5 * u + 2, 0, Math.PI * 2);
    ctx.fill();
    if (racer.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }
  label(ctx, 'VOLCANO BAY', x + size / 2, y + size - 11, 11 * u + 4, '#cbb8ff', 'center', 800);
}

function drawItemSlot(ctx, state, w, h, u) {
  const size = 92 * u + 30;
  const x = w - size - 20;
  const y = h - size - 92 * u - 44;
  const ready = state.item && !state.roulette;
  pill(ctx, x, y, size, size, ready ? 'rgba(90,40,10,0.88)' : 'rgba(18,12,42,0.78)');
  if (ready) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, size - 4, size - 4, size * 0.30);
    ctx.stroke();
  }
  if (state.roulette) {
    const spinId = ['chili', 'coconut', 'durian'][Math.floor(state.time * 14) % 3];
    drawItemIcon(ctx, spinId, x + size / 2, y + size / 2 - 6, size * 0.72);
    label(ctx, '...', x + size / 2, y + size - 13, 15 * u + 5, '#ffe9a8', 'center');
  } else if (state.item) {
    drawItemIcon(ctx, state.item, x + size / 2, y + size / 2 - 8, size * 0.74);
    label(ctx, ITEMS[state.item].hint, x + size / 2, y + size - 13, 13 * u + 5, '#ffd23f', 'center');
    label(ctx, 'E / CLICK', x + size / 2, y - 13, 12 * u + 4, 'rgba(255,246,224,0.85)', 'center', 800);
  } else {
    label(ctx, '?', x + size / 2, y + size / 2 - 6, 44 * u + 14, 'rgba(255,246,224,0.4)', 'center');
    label(ctx, 'ITEM', x + size / 2, y + size - 13, 13 * u + 5, 'rgba(255,246,224,0.6)', 'center');
  }
  if (state.player.shield) {
    label(ctx, '🛡 SHIELD ON', x + size / 2, y - 46, 14 * u + 5, '#8ae2ff', 'center');
  }
}

function drawSpeedometer(ctx, state, w, h, u) {
  const kmh = Math.round((state.player.speed / BOOST_SPEED) * 168);
  const boosting = state.player.boostTimer > 0;
  pill(ctx, w - 196 * u - 58, h - 78 * u - 30, 176 * u + 40, 62 * u + 16,
    boosting ? 'rgba(120,34,8,0.88)' : 'rgba(18,12,42,0.78)');
  label(ctx, String(kmh), w - 118 * u - 44, h - 47 * u - 21, 40 * u + 13,
    boosting ? '#ffd23f' : '#fff6e0', 'right');
  label(ctx, 'km/h', w - 34, h - 40 * u - 18, 16 * u + 6, '#cbb8ff', 'right', 800);
  if (boosting) {
    label(ctx, 'BOOST!', w - 196 * u - 58, h - 92 * u - 40, 19 * u + 7, '#ff9f2a', 'left');
  }
}

function drawDriftMeter(ctx, state, w, h, u) {
  const mw = 300 * u + 90;
  const x = w / 2 - mw / 2;
  const y = h - 54 * u - 24;
  pill(ctx, x, y, mw, 30 * u + 10, 'rgba(18,12,42,0.72)');
  const charge = clamp(state.driftCharge, 0, 1);
  const grad = ctx.createLinearGradient(x, 0, x + mw, 0);
  grad.addColorStop(0, '#54c8ff');
  grad.addColorStop(0.7, '#ffd23f');
  grad.addColorStop(1, '#ff7a2a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x + 5, y + 5, (mw - 10) * charge, 20 * u + 2, 9);
  ctx.fill();
  label(ctx, charge >= 1 ? 'DRIFT BOOST READY — RELEASE!' : 'DRIFTING…',
    w / 2, y + (30 * u + 10) / 2 + 1, 15 * u + 6, '#20222e', 'center');
}

function drawBanner(ctx, state, w, h, u) {
  const { text, sub } = state.banner;
  const alpha = clamp((state.banner.until - state.time) / 0.45, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `900 ${Math.round(46 * u + 17)}px ${FONT}`;
  const tw = ctx.measureText(text).width;
  ctx.font = `800 ${Math.round(18 * u + 7)}px ${FONT}`;
  const sw = sub ? ctx.measureText(sub).width : 0;
  const bw = Math.max(tw, sw) + 84;
  const bh = sub ? 92 * u + 32 : 70 * u + 24;
  const x = w / 2 - bw / 2;
  const y = h * 0.155;
  pill(ctx, x, y, bw, bh, 'rgba(18,12,42,0.82)');
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, bw - 4, bh - 4, bh * 0.30);
  ctx.stroke();
  label(ctx, text, w / 2, y + bh / 2 - (sub ? 15 * u + 5 : 0) + 1, 46 * u + 17, '#ffd23f', 'center');
  if (sub) label(ctx, sub, w / 2, y + bh - 22 * u - 9, 18 * u + 7, '#fff6e0', 'center', 800);
  ctx.restore();
}

export function drawCountdown(ctx, state, w, h) {
  const u = Math.min(w / 1280, h / 560);
  const n = Math.ceil(state.countdown);
  const frac = state.countdown - Math.floor(state.countdown);
  const scale = 1 + frac * 0.35;
  ctx.save();
  ctx.translate(w / 2, h * 0.38);
  ctx.scale(scale, scale);
  const text = state.countdown <= 0 ? 'GO!' : String(n);
  ctx.font = `900 ${Math.round(120 * u + 44)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(18,12,42,0.9)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = state.countdown <= 0 ? '#35c759' : '#ffd23f';
  ctx.fillText(text, 0, 0);
  ctx.restore();
  // Start lights.
  for (let i = 0; i < 3; i++) {
    const lit = state.countdown <= 0 ? true : (3 - n) >= i;
    ctx.fillStyle = state.countdown <= 0 ? '#35c759' : (lit ? '#e23b3b' : 'rgba(255,246,224,0.25)');
    ctx.beginPath();
    ctx.arc(w / 2 + (i - 1) * (54 * u + 22), h * 0.38 + 92 * u + 36, 20 * u + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(18,12,42,0.85)';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
}

export function drawTitle(ctx, state, w, h) {
  const u = Math.min(w / 1280, h / 560);
  // Soft darkening at the top so the title pops over the sunset.
  const shade = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  shade.addColorStop(0, 'rgba(16,8,40,0.72)');
  shade.addColorStop(1, 'rgba(16,8,40,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h * 0.62);

  label(ctx, '🌶 SAMBAL SPEEDWAY GP 🌶', w / 2, h * 0.13, 64 * u + 24, '#ffd23f', 'center');
  label(ctx, 'VOLCANO BAY CIRCUIT · 3 LAPS · 8 KARTS · DRIFT = BOOST',
    w / 2, h * 0.13 + 52 * u + 20, 21 * u + 8, '#fff6e0', 'center', 800);

  // Item legend cards.
  const cards = [
    ['chili', 'SAMBAL CHILI', 'fiery boost'],
    ['coconut', 'COCONUT SHIELD', 'blocks one hit'],
    ['durian', 'DURIAN DROP', 'spin your rivals'],
  ];
  const cardW = 252 * u + 70;
  const cardH = 92 * u + 30;
  const startX = w / 2 - (cardW * 3 + 28) / 2;
  const cardY = h * 0.13 + 86 * u + 34;
  cards.forEach(([id, name, hint], i) => {
    const x = startX + i * (cardW + 14);
    pill(ctx, x, cardY, cardW, cardH, 'rgba(18,12,42,0.78)');
    drawItemIcon(ctx, id, x + 46 * u + 16, cardY + cardH / 2, 62 * u + 22);
    label(ctx, name, x + 84 * u + 30, cardY + cardH / 2 - 15 * u - 5, 18 * u + 7, '#fff6e0');
    label(ctx, hint, x + 84 * u + 30, cardY + cardH / 2 + 15 * u + 6, 15 * u + 6, '#cbb8ff', 'left', 700);
  });

  // Play button (rect stored for pointer handling).
  const bw = 300 * u + 90;
  const bh = 76 * u + 26;
  const bx = w / 2 - bw / 2;
  const by = h - bh - 34 * u - 14;
  state.playButton = { x: bx, y: by, w: bw, h: bh };
  const pulse = 1 + Math.sin(state.time * 4) * 0.02;
  ctx.save();
  ctx.translate(w / 2, by + bh / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-w / 2, -(by + bh / 2));
  const grad = ctx.createLinearGradient(0, by, 0, by + bh);
  grad.addColorStop(0, '#ff9f2a');
  grad.addColorStop(1, '#e23b3b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, bh * 0.36);
  ctx.fill();
  ctx.strokeStyle = '#fff6e0';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  label(ctx, '▶  RACE!', w / 2, by + bh / 2 + 2, 40 * u + 15, '#ffffff', 'center');
  ctx.restore();

  label(ctx, 'Arrows / WASD drive · SHIFT drift · E item · mouse steers, hold to accelerate',
    w / 2, by - 26 * u - 10, 17 * u + 6, 'rgba(255,246,224,0.92)', 'center', 700);
}

export function drawResults(ctx, state, w, h) {
  const u = Math.min(w / 1280, h / 560);
  ctx.fillStyle = 'rgba(14,8,36,0.55)';
  ctx.fillRect(0, 0, w, h);
  const standings = raceStandings(state.racers);
  const playerPos = standings.indexOf(state.player) + 1;
  const panelW = 520 * u + 150;
  const rowH = 44 * u + 15;
  const panelH = rowH * 8 + 190 * u + 70;
  const x = w / 2 - panelW / 2;
  const y = Math.max(12, h / 2 - panelH / 2);
  pill(ctx, x, y, panelW, panelH, 'rgba(20,14,48,0.94)');
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, panelW - 4, panelH - 4, 26);
  ctx.stroke();

  const headline = playerPos === 1 ? '🏆 YOU WIN!' : `FINISHED ${ordinal(playerPos).toUpperCase()}`;
  label(ctx, headline, w / 2, y + 52 * u + 20, 46 * u + 17,
    playerPos === 1 ? '#ffd23f' : '#fff6e0', 'center');
  label(ctx, `Volcano Bay · ${formatTime(state.player.finishTime || state.raceTime)} · best lap ${formatTime(state.bestLap)}`,
    w / 2, y + 94 * u + 36, 18 * u + 7, '#cbb8ff', 'center', 700);

  standings.forEach((racer, i) => {
    const ry = y + 124 * u + 48 + i * rowH;
    if (racer.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,63,0.20)';
      ctx.beginPath();
      ctx.roundRect(x + 16, ry - rowH / 2 + 3, panelW - 32, rowH - 6, 12);
      ctx.fill();
    }
    label(ctx, ordinal(i + 1), x + 58 * u + 22, ry, 22 * u + 8,
      i === 0 ? '#ffd23f' : '#fff6e0', 'right');
    ctx.fillStyle = racer.body;
    ctx.beginPath();
    ctx.roundRect(x + 74 * u + 30, ry - 13 * u - 5, 44 * u + 16, 26 * u + 10, 7);
    ctx.fill();
    ctx.fillStyle = racer.trim;
    ctx.fillRect(x + 92 * u + 36, ry - 13 * u - 5, 8 * u + 3, 26 * u + 10);
    label(ctx, racer.isPlayer ? 'YOU' : racer.name, x + 132 * u + 54, ry, 22 * u + 8);
    const timeText = racer.finished
      ? formatTime(racer.finishTime)
      : `+${Math.max(0, (state.player.progress - racer.progress) / MAX_SPEED).toFixed(1)}s`;
    label(ctx, i === 0 && racer.finished ? `${timeText} ★` : timeText,
      x + panelW - 34, ry, 20 * u + 7, '#bfe9ff', 'right', 800);
  });

  const bw = 280 * u + 84;
  const bh = 64 * u + 22;
  const bx = w / 2 - bw / 2;
  const by = y + panelH - bh - 22 * u - 8;
  state.playButton = { x: bx, y: by, w: bw, h: bh };
  const grad = ctx.createLinearGradient(0, by, 0, by + bh);
  grad.addColorStop(0, '#ff9f2a');
  grad.addColorStop(1, '#e23b3b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, bh * 0.36);
  ctx.fill();
  ctx.strokeStyle = '#fff6e0';
  ctx.lineWidth = 3;
  ctx.stroke();
  label(ctx, '↻  RACE AGAIN', w / 2, by + bh / 2 + 2, 30 * u + 11, '#ffffff', 'center');
}

export function drawPaused(ctx, state, w, h) {
  const u = Math.min(w / 1280, h / 560);
  ctx.fillStyle = 'rgba(14,8,36,0.55)';
  ctx.fillRect(0, 0, w, h);
  label(ctx, 'PAUSED', w / 2, h * 0.40, 58 * u + 22, '#ffd23f', 'center');
  label(ctx, 'P / Esc resume · R restart race · M mute',
    w / 2, h * 0.40 + 58 * u + 24, 20 * u + 8, '#fff6e0', 'center', 700);
  label(ctx, 'Drive: arrows/WASD or mouse · Drift: hold Shift in a corner, release for boost',
    w / 2, h * 0.40 + 96 * u + 38, 18 * u + 7, '#cbb8ff', 'center', 700);
  label(ctx, 'Items: drive through the glowing ? boxes, press E or click to use',
    w / 2, h * 0.40 + 128 * u + 50, 18 * u + 7, '#cbb8ff', 'center', 700);
  label(ctx, 'Shortcut: cut the sand inside the Palm Hairpin for boost pads',
    w / 2, h * 0.40 + 160 * u + 62, 18 * u + 7, '#cbb8ff', 'center', 700);
}

function drawTouchControls(ctx, state, w, h, u) {
  const r = 44 * u + 18;
  const buttons = [
    ['left', r + 16, h - r - 190 * u - 60, '◀'],
    ['right', r * 3 + 36, h - r - 190 * u - 60, '▶'],
    ['drift', w - r * 3 - 150 * u - 60, h - r - 16, 'DRIFT'],
    ['gas', w - r - 190 * u - 70, h - r - 16, 'GAS'],
    ['item', w - r - 20, h - r * 3 - 190 * u - 70, 'ITEM'],
  ];
  state.touchButtons = buttons.map(([id, cx, cy]) => ({ id, cx, cy, r }));
  for (const [id, cx, cy, text] of buttons) {
    ctx.fillStyle = 'rgba(18,12,42,0.55)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,224,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    label(ctx, text, cx, cy + 1, text.length > 1 ? 16 * u + 6 : 26 * u + 9, '#fff6e0', 'center');
    void id;
  }
}
