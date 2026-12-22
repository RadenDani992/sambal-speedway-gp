// Rendering: a pseudo-3D segment road under a sunset sky. The world is
// projected segment by segment, painted far-to-near, then sprites, item
// boxes, hazards and rival karts are layered in with the same depth.
import {
  SEGMENT_LENGTH, ROAD_WIDTH, CAMERA_HEIGHT, CAMERA_DEPTH,
  DRAW_DISTANCE, FOG_DENSITY, PLAYER_Z, clamp,
} from './config.js';
import { findSegment } from './track.js';
import { drawBackdrop, drawRoadsideSprite, drawGantry, drawItemBox, drawHazard } from './scenery.js';
import { drawKart } from './kart-art.js';
import { racerZ } from './racers.js';

function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + p.screen.scale * p.camera.x * width / 2);
  p.screen.y = Math.round(height / 2 - p.screen.scale * p.camera.y * height / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_WIDTH * width / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function renderSegment(ctx, width, seg) {
  const p1 = seg.p1.screen;
  const p2 = seg.p2.screen;
  const color = seg.color;
  // Grass / lagoon shoulder band.
  ctx.fillStyle = color.grass;
  ctx.fillRect(0, p2.y, width, p1.y - p2.y);
  // Sand shortcut apron on the inside of the hairpin.
  if (seg.shortcut) {
    polygon(ctx,
      p1.x - p1.w * 2.05, p1.y, p1.x - p1.w * 1.02, p1.y,
      p2.x - p2.w * 1.02, p2.y, p2.x - p2.w * 2.05, p2.y, '#e8c37a');
    polygon(ctx,
      p1.x - p1.w * 2.05, p1.y, p1.x - p1.w * 1.92, p1.y,
      p2.x - p2.w * 1.92, p2.y, p2.x - p2.w * 2.05, p2.y, '#fff3d6');
  }
  const r1 = p1.w * 1.16;
  const r2 = p2.w * 1.16;
  polygon(ctx, p1.x - r1, p1.y, p1.x + r1, p1.y, p2.x + r2, p2.y, p2.x - r2, p2.y, color.rumble);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, color.road);
  if (color.lane) {
    const laneW1 = Math.max(1, p1.w * 0.022);
    const laneW2 = Math.max(1, p2.w * 0.022);
    for (const laneX of [-1 / 3, 1 / 3]) {
      polygon(ctx,
        p1.x + p1.w * laneX - laneW1, p1.y, p1.x + p1.w * laneX + laneW1, p1.y,
        p2.x + p2.w * laneX + laneW2, p2.y, p2.x + p2.w * laneX - laneW2, p2.y,
        color.lane);
    }
  }
  if (seg.boostPad !== 0) drawBoostPad(ctx, seg);
  if (seg.fog > 0.01) {
    ctx.fillStyle = `rgba(247,165,77,${(seg.fog * 0.82).toFixed(3)})`;
    ctx.fillRect(0, p2.y, width, p1.y - p2.y);
  }
}

// A glowing chevron pad on the tarmac: drive over it, get boosted.
function drawBoostPad(ctx, seg) {
  const p1 = seg.p1.screen;
  const p2 = seg.p2.screen;
  const lane = seg.boostPad === 2 ? 0 : seg.boostPad * 0.55;
  const cx1 = p1.x + p1.w * lane;
  const cx2 = p2.x + p2.w * lane;
  const half1 = p1.w * 0.30;
  const half2 = p2.w * 0.30;
  polygon(ctx, cx1 - half1, p1.y, cx1 + half1, p1.y, cx2 + half2, p2.y, cx2 - half2, p2.y,
    'rgba(24,200,192,0.88)');
  const midY = (p1.y + p2.y) / 2;
  const midX = (cx1 + cx2) / 2;
  const midHalf = (half1 + half2) / 2;
  ctx.strokeStyle = '#fff6e0';
  ctx.lineWidth = Math.max(1.5, (p1.y - p2.y) * 0.16);
  ctx.beginPath();
  ctx.moveTo(midX - midHalf * 0.72, midY + (p1.y - p2.y) * 0.22);
  ctx.lineTo(midX, midY - (p1.y - p2.y) * 0.24);
  ctx.lineTo(midX + midHalf * 0.72, midY + (p1.y - p2.y) * 0.22);
  ctx.stroke();
}

export function renderWorld(ctx, state, width, height) {
  const { track, player } = state;
  const segments = track.segments;
  const position = state.position;
  const baseSegment = findSegment(segments, position);
  const basePercent = (position % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = findSegment(segments, position + PLAYER_Z);
  const playerPercent = ((position + PLAYER_Z) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = playerSegment.p1.world.y
    + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;
  state.playerSegment = playerSegment;
  state.playerY = playerY;

  drawBackdrop(ctx, width, height, state.skyOffset, state.hillOffset, state.time);

  let maxY = height;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  const drawn = [];
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const seg = segments[(baseSegment.index + n) % segments.length];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = 1 - Math.exp(-FOG_DENSITY * Math.pow(n / DRAW_DISTANCE, 2.1));
    seg.clip = maxY;
    const camZ = position - (seg.looped ? track.trackLength : 0);
    project(seg.p1, player.offset * ROAD_WIDTH - x, playerY + CAMERA_HEIGHT, camZ, width, height);
    project(seg.p2, player.offset * ROAD_WIDTH - x - dx, playerY + CAMERA_HEIGHT, camZ, width, height);
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y
        || seg.p2.screen.y >= maxY) {
      continue;
    }
    renderSegment(ctx, width, seg);
    drawn.push(seg);
    maxY = seg.p1.screen.y;
  }

  // Entities, far to near, clipped by the hill crest in front of them.
  const rivalsBySegment = groupRivalsBySegment(state);
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const unit = seg.p1.screen.scale * width / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, seg.clip);
    ctx.clip();

    for (const sprite of seg.sprites) {
      const sx = seg.p1.screen.x + unit * ROAD_WIDTH * sprite.offset;
      drawRoadsideSprite(ctx, sprite, sx, seg.p1.screen.y, unit);
    }
    if (seg.gantry) {
      drawGantry(ctx, seg.p1.screen.x, seg.p1.screen.y, unit, seg.p1.screen.w);
    }
    for (const box of state.itemBoxes) {
      if (box.segment !== seg.index || box.taken > 0) continue;
      const bx = seg.p1.screen.x + unit * ROAD_WIDTH * box.offset;
      drawItemBox(ctx, bx, seg.p1.screen.y - unit * 430, unit * 410, state.time, box.offset * 10);
    }
    for (const hazard of state.hazards) {
      if (hazard.segment !== seg.index) continue;
      const hx = seg.p1.screen.x + unit * ROAD_WIDTH * hazard.offset;
      drawHazard(ctx, hx, seg.p1.screen.y, unit * 360);
    }
    const rivals = rivalsBySegment.get(seg.index) || [];
    for (const racer of rivals) {
      drawRivalKart(ctx, state, seg, racer, width);
    }
    ctx.restore();
  }

  drawPlayerKart(ctx, state, width, height);
  if (player.boostTimer > 0 && state.mode === 'race') drawSpeedLines(ctx, state, width, height);
}

function groupRivalsBySegment(state) {
  const map = new Map();
  for (const racer of state.racers) {
    if (racer.isPlayer) continue;
    const gap = racer.progress - state.player.progress;
    if (gap < -260 || gap > DRAW_DISTANCE * SEGMENT_LENGTH) continue;
    const segIndex = Math.floor(racerZ(racer, state.track) / SEGMENT_LENGTH)
      % state.track.segments.length;
    if (!map.has(segIndex)) map.set(segIndex, []);
    map.get(segIndex).push(racer);
  }
  return map;
}

function drawRivalKart(ctx, state, seg, racer, width) {
  const z = racerZ(racer, state.track);
  const percent = (z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const scale = seg.p1.screen.scale
    + (seg.p2.screen.scale - seg.p1.screen.scale) * percent;
  const screenX = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * percent
    + scale * racer.offset * ROAD_WIDTH * width / 2;
  const screenY = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * percent;
  const kartW = scale * 560 * width / 2;
  if (kartW < 4 || screenX < -kartW || screenX > width + kartW) return;
  const spinAngle = racer.spinTimer > 0
    ? (1 - racer.spinTimer / 1.1) * Math.PI * 2 : 0;
  drawKart(ctx, screenX, screenY, kartW, racer, {
    steer: racer.steerVisual,
    boost: racer.boostTimer > 0,
    shield: racer.shield,
    spin: spinAngle,
    bounce: racer.bounce,
    showName: kartW > 64,
  });
}

function drawPlayerKart(ctx, state, width, height) {
  const player = state.player;
  const kartW = clamp(width * 0.225, 170, 350);
  const bounceY = Math.sin(state.time * (9 + player.speed / 900)) * (player.speed > 200 ? 2.2 : 0.6);
  const x = width / 2 + state.steerVisual * width * 0.018;
  const y = height - Math.max(6, height * 0.012) + bounceY + state.shakeY;
  state.playerScreen = { x, y, w: kartW };
  const spinAngle = state.spinTimer > 0
    ? (1 - state.spinTimer / 1.1) * Math.PI * 2 : 0;
  drawKart(ctx, x, y, kartW, player, {
    steer: state.steerVisual,
    drifting: state.drifting,
    boost: player.boostTimer > 0,
    shield: player.shield,
    spin: spinAngle,
    bounce: state.time * 10,
    isPlayer: true,
  });
}

function drawSpeedLines(ctx, state, width, height) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,246,224,0.55)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + state.time * 0.7;
    const r1 = Math.min(width, height) * (0.42 + (i % 3) * 0.07);
    const r2 = r1 + 46 + (i % 4) * 22;
    const cx = width / 2, cy = height * 0.46;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1 * 0.62);
    ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2 * 0.62);
    ctx.stroke();
  }
  ctx.restore();
}
