// Scenery: the sunset backdrop (volcano, lagoon, lanterns) and every
// roadside sprite, all drawn with canvas shapes. Parallax layers drift
// against the road's curves so corners feel like turning through a place.

export function drawBackdrop(ctx, w, h, skyOffset, hillOffset, time) {
  const horizon = h * 0.46;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
  sky.addColorStop(0, '#2a1a5e');
  sky.addColorStop(0.42, '#7a2d7a');
  sky.addColorStop(0.72, '#e85d4a');
  sky.addColorStop(1, '#ffb84d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon + 2);

  // Low sun with a halo, sliding slowly against the sky layer.
  const sunX = w * 0.72 - (skyOffset % (w * 0.4)) * 0.35;
  const sunY = horizon - h * 0.16;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * 0.34);
  halo.addColorStop(0, 'rgba(255,224,150,0.95)');
  halo.addColorStop(0.35, 'rgba(255,170,80,0.45)');
  halo.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - h * 0.36, sunY - h * 0.36, h * 0.72, h * 0.72);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(sunX, sunY, h * 0.085, 0, Math.PI * 2);
  ctx.fill();

  drawCloudBands(ctx, w, h, skyOffset, time);
  drawVolcano(ctx, w, h, horizon, hillOffset);
  drawRidge(ctx, w, horizon, hillOffset * 1.6, h * 0.10, '#4a2560', 0.9);
  drawRidge(ctx, w, horizon + 2, hillOffset * 2.6, h * 0.065, '#2e4a3a', 1.7);

  // Lagoon strip under the horizon, catching the sunset.
  const sea = ctx.createLinearGradient(0, horizon, 0, h);
  sea.addColorStop(0, '#f7a54d');
  sea.addColorStop(0.18, '#2a7a8c');
  sea.addColorStop(1, '#14505e');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, w, h - horizon);
  ctx.fillStyle = 'rgba(255,233,168,0.5)';
  for (let i = 0; i < 26; i++) {
    const yy = horizon + 4 + ((i * 37) % Math.max(10, h * 0.12));
    const xx = ((i * 173 + time * 14) % (w + 120)) - 60;
    ctx.fillRect(xx, yy, 26 + (i % 4) * 12, 2);
  }
}

function drawCloudBands(ctx, w, h, offset, time) {
  ctx.save();
  for (let band = 0; band < 4; band++) {
    const y = h * (0.07 + band * 0.085);
    const speed = 6 + band * 5;
    ctx.fillStyle = band % 2 ? 'rgba(255,170,140,0.35)' : 'rgba(90,50,120,0.40)';
    for (let i = -1; i < 6; i++) {
      const cx = ((i * w * 0.24 - offset * (0.4 + band * 0.22) - time * speed) % (w * 1.3) + w * 1.3) % (w * 1.3) - w * 0.15;
      const cw = w * (0.13 + ((i + band) % 3) * 0.035);
      ctx.beginPath();
      ctx.ellipse(cx, y, cw, h * 0.018, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + cw * 0.4, y + h * 0.012, cw * 0.7, h * 0.014, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawVolcano(ctx, w, h, horizon, offset) {
  const baseW = w * 0.52;
  const cx = w * 0.30 - (offset % (w * 0.8)) * 0.45;
  const peakY = horizon - h * 0.34;
  const grad = ctx.createLinearGradient(0, peakY, 0, horizon);
  grad.addColorStop(0, '#5e2d5e');
  grad.addColorStop(1, '#33204d');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx - baseW / 2, horizon);
  ctx.quadraticCurveTo(cx - baseW * 0.18, horizon - h * 0.20, cx - baseW * 0.055, peakY);
  ctx.lineTo(cx + baseW * 0.055, peakY);
  ctx.quadraticCurveTo(cx + baseW * 0.18, horizon - h * 0.20, cx + baseW / 2, horizon);
  ctx.closePath();
  ctx.fill();
  // Glowing crater and a lava thread.
  ctx.fillStyle = '#ff8a3d';
  ctx.beginPath();
  ctx.ellipse(cx, peakY + 2, baseW * 0.052, h * 0.012, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,120,50,0.85)';
  ctx.lineWidth = Math.max(2, h * 0.006);
  ctx.beginPath();
  ctx.moveTo(cx, peakY + 4);
  ctx.quadraticCurveTo(cx + baseW * 0.05, horizon - h * 0.18, cx + baseW * 0.10, horizon - h * 0.05);
  ctx.stroke();
  // Smoke puffs drifting from the crater.
  ctx.fillStyle = 'rgba(240,220,230,0.35)';
  for (let i = 0; i < 4; i++) {
    const t = (performance.now() / 2600 + i * 0.27) % 1;
    ctx.beginPath();
    ctx.ellipse(cx + t * w * 0.05, peakY - t * h * 0.11,
      (10 + t * 34) * (h / 720), (7 + t * 18) * (h / 720), 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRidge(ctx, w, horizon, offset, amp, color, freq) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  for (let x = 0; x <= w; x += 16) {
    const y = horizon - Math.abs(Math.sin((x + offset) * 0.004 * freq)) * amp
      - Math.sin((x + offset) * 0.011 * freq) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, horizon);
  ctx.closePath();
  ctx.fill();
}

// ---- Roadside sprites. x,y = base centre, unit = pixels per world unit.
export function drawRoadsideSprite(ctx, sprite, x, y, unit) {
  switch (sprite.type) {
    case 'palm': drawPalm(ctx, x, y, unit * 2300 * sprite.scale); break;
    case 'lantern': drawLantern(ctx, x, y, unit * 1550); break;
    case 'billboard': drawBillboard(ctx, x, y, unit * 2050, sprite.word); break;
    case 'hut': drawHut(ctx, x, y, unit * 2450); break;
    case 'boat': drawBoat(ctx, x, y, unit * 2700); break;
    case 'flowers': drawFlowers(ctx, x, y, unit * 680); break;
    default: break;
  }
}

function drawPalm(ctx, x, y, h) {
  if (h < 6) return;
  const lean = h * 0.16;
  ctx.strokeStyle = '#6e4a26';
  ctx.lineWidth = Math.max(1.5, h * 0.045);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * 0.3, y - h * 0.55, x + lean, y - h);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(60,36,16,0.7)';
  ctx.lineWidth = Math.max(1, h * 0.016);
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    const px = x + lean * t * t;
    const py = y - h * t;
    ctx.beginPath();
    ctx.moveTo(px - h * 0.035, py);
    ctx.lineTo(px + h * 0.035, py - h * 0.02);
    ctx.stroke();
  }
  const tx = x + lean, ty = y - h;
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.08 + i * 0.14);
    const len = h * (0.42 + (i % 3) * 0.07);
    ctx.strokeStyle = i % 2 ? '#1f8a4c' : '#27a85c';
    ctx.lineWidth = Math.max(1.5, h * 0.035);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(
      tx + Math.cos(a) * len * 0.6, ty - Math.sin(a) * len * 0.55,
      tx + Math.cos(a) * len, ty - Math.sin(a) * len * 0.25 + len * 0.28);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a4a21';
  for (const dx of [-0.05, 0.05]) {
    ctx.beginPath();
    ctx.arc(tx + dx * h, ty + h * 0.045, h * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLantern(ctx, x, y, h) {
  if (h < 6) return;
  ctx.strokeStyle = '#3a2a4a';
  ctx.lineWidth = Math.max(1.5, h * 0.035);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h);
  ctx.stroke();
  const glow = ctx.createRadialGradient(x, y - h * 0.94, 1, x, y - h * 0.94, h * 0.30);
  glow.addColorStop(0, 'rgba(255,210,90,0.75)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - h * 0.3, y - h * 1.24, h * 0.6, h * 0.6);
  ctx.fillStyle = '#ffcf5e';
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.94, h * 0.105, h * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c96a1e';
  ctx.lineWidth = Math.max(1, h * 0.018);
  for (const t of [-0.6, 0, 0.6]) {
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.94, Math.abs(t) * h * 0.105 + 1, h * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a3b2e';
  ctx.fillRect(x - h * 0.07, y - h * 1.10, h * 0.14, h * 0.035);
  ctx.fillRect(x - h * 0.07, y - h * 0.815, h * 0.14, h * 0.035);
}

function drawBillboard(ctx, x, y, w, word) {
  if (w < 14) return;
  const h = w * 0.52;
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(x - w * 0.34, y - h * 0.55, w * 0.05, h * 0.55);
  ctx.fillRect(x + w * 0.29, y - h * 0.55, w * 0.05, h * 0.55);
  const grad = ctx.createLinearGradient(0, y - h * 1.55, 0, y - h * 0.5);
  grad.addColorStop(0, '#ff8a2a');
  grad.addColorStop(1, '#e23b3b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h * 1.55, w, h, w * 0.05);
  ctx.fill();
  ctx.strokeStyle = '#fff6e0';
  ctx.lineWidth = Math.max(1.5, w * 0.018);
  ctx.stroke();
  if (w > 44) {
    ctx.fillStyle = '#fff6e0';
    ctx.font = `900 ${Math.round(h * 0.42)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(word || 'SAMBAL!', x, y - h * 1.04);
  }
}

function drawHut(ctx, x, y, w) {
  if (w < 16) return;
  const h = w * 0.62;
  ctx.fillStyle = '#8a5c33';
  ctx.fillRect(x - w * 0.34, y - h * 0.52, w * 0.68, h * 0.52);
  ctx.fillStyle = '#6e4525';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - w * 0.34, y - h * (0.14 + i * 0.13), w * 0.68, h * 0.025);
  ctx.fillStyle = '#c98f3d';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.52, y - h * 0.50);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + w * 0.52, y - h * 0.50);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,58,20,0.8)';
  ctx.lineWidth = Math.max(1, w * 0.012);
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * w * 0.13, y - h * 0.52);
    ctx.lineTo(x + i * w * 0.045, y - h * 0.92);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x - w * 0.10, y - h * 0.42, w * 0.20, h * 0.30);
  ctx.strokeStyle = '#4a3421';
  ctx.strokeRect(x - w * 0.10, y - h * 0.42, w * 0.20, h * 0.30);
}

function drawBoat(ctx, x, y, w) {
  if (w < 18) return;
  const h = w * 0.55;
  ctx.fillStyle = '#7a3b2e';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y - h * 0.18);
  ctx.quadraticCurveTo(x, y + h * 0.10, x + w * 0.5, y - h * 0.18);
  ctx.lineTo(x + w * 0.38, y - h * 0.34);
  ctx.lineTo(x - w * 0.38, y - h * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = Math.max(1.5, w * 0.016);
  ctx.beginPath();
  ctx.moveTo(x, y - h * 0.32);
  ctx.lineTo(x, y - h);
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.02, y - h * 0.98);
  ctx.lineTo(x + w * 0.02, y - h * 0.36);
  ctx.lineTo(x + w * 0.34, y - h * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e23b3b';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.02, y - h * 0.92);
  ctx.lineTo(x - w * 0.02, y - h * 0.36);
  ctx.lineTo(x - w * 0.26, y - h * 0.36);
  ctx.closePath();
  ctx.fill();
}

function drawFlowers(ctx, x, y, w) {
  if (w < 10) return;
  ctx.fillStyle = '#1f7a44';
  ctx.beginPath();
  ctx.ellipse(x, y - w * 0.08, w * 0.5, w * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  const colors = ['#ff7ac2', '#ffd23f', '#ff8a2a', '#fff6e0'];
  for (let i = 0; i < 9; i++) {
    const fx = x + Math.sin(i * 2.4) * w * 0.38;
    const fy = y - w * (0.10 + (i % 3) * 0.07);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(fx, fy, Math.max(1.5, w * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }
}

// The start/finish gantry: pillars, chequered banner, big FINISH text.
export function drawGantry(ctx, x, y, unit, roadHalfW) {
  const pillarH = unit * 860;
  const span = roadHalfW * 2.35;
  if (pillarH < 12) return;
  for (const side of [-1, 1]) {
    const px = x + side * span / 2;
    ctx.fillStyle = '#2a2a3d';
    ctx.fillRect(px - unit * 90, y - pillarH, unit * 180, pillarH);
    ctx.fillStyle = '#ffcf3f';
    for (let i = 0; i < 5; i++) {
      if (i % 2 === 0) ctx.fillRect(px - unit * 90, y - pillarH + i * pillarH / 5, unit * 180, pillarH / 10);
    }
  }
  const bannerH = pillarH * 0.24;
  const top = y - pillarH;
  ctx.fillStyle = '#20222e';
  ctx.fillRect(x - span / 2, top, span, bannerH);
  // Chequered trim top and bottom.
  const cell = bannerH / 3;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i * cell < span; i++) {
      if ((i + row) % 2 === 0) {
        ctx.fillStyle = '#f4f0e6';
        ctx.fillRect(x - span / 2 + i * cell, top + row * (bannerH - cell), cell, cell);
      }
    }
  }
  if (span > 90) {
    ctx.fillStyle = '#ffcf3f';
    ctx.font = `900 ${Math.round(bannerH * 0.52)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ FINISH ★', x, top + bannerH / 2 + 1);
  }
}

// A floating item box: glowing rounded cube with a chili-star mark,
// bobbing and pulsing so it reads as "pick me up" from far away.
export function drawItemBox(ctx, x, y, size, time, index) {
  if (size < 5) return;
  const bob = Math.sin(time * 3.2 + index * 1.3) * size * 0.10;
  const pulse = 1 + Math.sin(time * 5 + index) * 0.06;
  const s = size * pulse;
  ctx.save();
  ctx.translate(x, y + bob);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.95);
  glow.addColorStop(0, 'rgba(255,210,63,0.55)');
  glow.addColorStop(1, 'rgba(255,210,63,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-s, -s, s * 2, s * 2);
  ctx.rotate(Math.sin(time * 2 + index) * 0.10);
  const grad = ctx.createLinearGradient(0, -s / 2, 0, s / 2);
  grad.addColorStop(0, '#ffe98a');
  grad.addColorStop(0.5, '#ffb84d');
  grad.addColorStop(1, '#f07a2a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(-s / 2, -s / 2, s, s, s * 0.18);
  ctx.fill();
  ctx.strokeStyle = '#fff6e0';
  ctx.lineWidth = Math.max(1.5, s * 0.055);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,70,10,0.65)';
  ctx.lineWidth = Math.max(1, s * 0.03);
  ctx.beginPath();
  ctx.roundRect(-s * 0.36, -s * 0.36, s * 0.72, s * 0.72, s * 0.12);
  ctx.stroke();
  if (s > 17) {
    ctx.fillStyle = '#c22e2e';
    ctx.font = `900 ${Math.round(s * 0.62)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, s * 0.03);
  }
  ctx.restore();
  // Ground ring so the pickup point on the tarmac is obvious.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,210,63,0.75)';
  ctx.lineWidth = Math.max(1.5, size * 0.045);
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.62, size * 0.52, size * 0.15, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// A dropped durian hazard, spiky and unmistakable.
export function drawHazard(ctx, x, y, size) {
  if (size < 5) return;
  ctx.save();
  ctx.translate(x, y - size * 0.32);
  ctx.fillStyle = 'rgba(10,8,24,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.34, size * 0.5, size * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a8b83a';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7d8f26';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * size * 0.38 - size * 0.07, Math.sin(a) * size * 0.38);
    ctx.lineTo(Math.cos(a) * size * 0.62, Math.sin(a) * size * 0.62);
    ctx.lineTo(Math.cos(a) * size * 0.38 + size * 0.07, Math.sin(a) * size * 0.38);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
