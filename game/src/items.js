// Items you pick up: floating boxes on the road hand out three original
// archipelago tools. Trailing karts draw stronger comeback items, so a
// race is never decided on the first corner.
//
//   Sambal Chili  — a fiery boost with flames
//   Coconut Shield— a bubble that eats one hit
//   Durian Drop   — a spiky hazard left behind; hit it and spin once

export const ITEMS = {
  chili:   { id: 'chili',   label: 'SAMBAL CHILI',  hint: 'BOOST!',        color: '#e23b3b' },
  coconut: { id: 'coconut', label: 'COCONUT SHIELD', hint: 'BLOCKS 1 HIT', color: '#35c759' },
  durian:  { id: 'durian',  label: 'DURIAN DROP',   hint: 'DROP BEHIND',   color: '#c9a227' },
};
export const ITEM_IDS = Object.keys(ITEMS);

// Comeback weighting: 1st place mostly shields, last place mostly chili.
export function rollItem(position, fieldSize = 8) {
  const behind = (position - 1) / Math.max(1, fieldSize - 1); // 0 leader, 1 last
  const weights = {
    chili: 0.18 + behind * 0.55,
    coconut: 0.52 - behind * 0.30,
    durian: 0.30 - behind * 0.25,
  };
  let roll = Math.random() * (weights.chili + weights.coconut + weights.durian);
  for (const id of ITEM_IDS) {
    roll -= weights[id];
    if (roll <= 0) return id;
  }
  return 'chili';
}

// Item boxes sit five across an item-row segment; each box respawns.
export function makeItemBoxes(track) {
  const boxes = [];
  for (const seg of track.segments) {
    if (!seg.itemRow) continue;
    for (const lane of [-0.72, -0.36, 0, 0.36, 0.72]) {
      boxes.push({ segment: seg.index, offset: lane, taken: 0 });
    }
  }
  return boxes;
}

export function updateItemBoxes(boxes, dt) {
  for (const box of boxes) if (box.taken > 0) box.taken = Math.max(0, box.taken - dt);
}

// Hazards dropped on the road (durians). They live at a segment + offset
// and spin the first kart that touches them — exactly once, then gone.
export function dropHazard(state, segmentIndex, offset, owner) {
  state.hazards.push({ segment: segmentIndex, offset, owner, age: 0 });
  if (state.hazards.length > 24) state.hazards.shift();
}

export function updateHazards(state, dt) {
  for (let i = state.hazards.length - 1; i >= 0; i--) {
    state.hazards[i].age += dt;
    if (state.hazards[i].age > 45) state.hazards.splice(i, 1);
  }
}

// Draw one item icon (used in the HUD slot, the roulette and legends).
export function drawItemIcon(ctx, id, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 40;
  ctx.scale(s, s);
  if (id === 'chili') {
    ctx.rotate(0.5);
    ctx.fillStyle = '#e23b3b';
    ctx.beginPath();
    ctx.moveTo(-6, -14);
    ctx.quadraticCurveTo(14, -8, 12, 8);
    ctx.quadraticCurveTo(10, 20, -4, 22);
    ctx.quadraticCurveTo(6, 10, 2, -2);
    ctx.quadraticCurveTo(-2, -10, -6, -14);
    ctx.fill();
    ctx.fillStyle = '#ff7a5c';
    ctx.beginPath();
    ctx.ellipse(4, 2, 3.2, 9, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2e9e6b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -14);
    ctx.quadraticCurveTo(-12, -20, -6, -24);
    ctx.stroke();
  } else if (id === 'coconut') {
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.arc(0, 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath();
    ctx.ellipse(0, -8, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c3717';
    for (const dx of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.arc(dx, -9, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(84,200,255,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 21, -0.6, 2.4);
    ctx.stroke();
  } else {
    // Durian: spiky golden-green ball.
    ctx.fillStyle = '#a8b83a';
    ctx.beginPath();
    ctx.arc(0, 2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7d8f26';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const bx = Math.cos(a) * 13, by = 2 + Math.sin(a) * 13;
      const tx = Math.cos(a) * 21, ty = 2 + Math.sin(a) * 21;
      ctx.beginPath();
      ctx.moveTo(bx - 3, by);
      ctx.lineTo(tx, ty);
      ctx.lineTo(bx + 3, by);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#5c4a17';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.quadraticCurveTo(3, -18, 7, -20);
    ctx.stroke();
  }
  ctx.restore();
}
