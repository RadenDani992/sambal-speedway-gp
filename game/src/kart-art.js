// Kart art, drawn from behind with plain canvas shapes: fat rear tyres,
// a coloured body shell, spoiler, exhausts and a helmeted driver.
// Every racer reads by colour alone, at any size on the road.

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return `rgb(${r},${g},${b})`;
}

// x,y = centre of the kart's contact patch; w = kart width in pixels.
export function drawKart(ctx, x, y, w, racer, opts = {}) {
  const {
    steer = 0, drifting = false, boost = false, shield = false,
    spin = 0, bounce = 0, isPlayer = false, showName = false,
  } = opts;
  const h = w * 0.74;
  ctx.save();
  ctx.translate(x, y + Math.sin(bounce) * w * 0.008);

  // Contact shadow stays on the tarmac even while the kart spins.
  ctx.fillStyle = 'rgba(10,8,24,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.015, w * 0.54, h * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(steer * 0.055 + (drifting ? steer * 0.16 : 0) + spin);
  const squash = spin ? Math.abs(Math.cos(spin * 2)) * 0.35 + 0.65 : 1;
  ctx.scale(squash, 1);

  // Boost flames first, behind the exhausts.
  if (boost) drawBoostFlames(ctx, w, h);

  // Rear tyres: the biggest, darkest shapes, with coloured hubs.
  for (const side of [-1, 1]) {
    const tx = side * w * 0.40;
    ctx.fillStyle = '#17171f';
    roundRect(ctx, tx - w * 0.115, -h * 0.34, w * 0.23, h * 0.34, w * 0.07);
    ctx.fill();
    ctx.fillStyle = '#262633';
    roundRect(ctx, tx - w * 0.085, -h * 0.31, w * 0.17, h * 0.28, w * 0.05);
    ctx.fill();
    ctx.fillStyle = racer.trim;
    ctx.beginPath();
    ctx.arc(tx, -h * 0.17, w * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(tx, -h * 0.17, w * 0.024, 0, Math.PI * 2);
    ctx.fill();
  }

  // Body shell with a darker lower skirt and a bright top deck.
  const bodyGrad = ctx.createLinearGradient(0, -h * 0.62, 0, -h * 0.08);
  bodyGrad.addColorStop(0, shade(racer.body, 42));
  bodyGrad.addColorStop(0.55, racer.body);
  bodyGrad.addColorStop(1, shade(racer.body, -46));
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.40, -h * 0.10);
  ctx.quadraticCurveTo(-w * 0.44, -h * 0.46, -w * 0.30, -h * 0.55);
  ctx.lineTo(w * 0.30, -h * 0.55);
  ctx.quadraticCurveTo(w * 0.44, -h * 0.46, w * 0.40, -h * 0.10);
  ctx.quadraticCurveTo(0, h * 0.015, -w * 0.40, -h * 0.10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,12,32,0.55)';
  ctx.lineWidth = Math.max(1, w * 0.012);
  ctx.stroke();

  // Racing stripe down the middle.
  ctx.fillStyle = racer.trim;
  ctx.beginPath();
  ctx.moveTo(-w * 0.075, -h * 0.55);
  ctx.lineTo(w * 0.075, -h * 0.55);
  ctx.lineTo(w * 0.105, -h * 0.12);
  ctx.lineTo(-w * 0.105, -h * 0.12);
  ctx.closePath();
  ctx.fill();

  // Spoiler on two struts, trim-coloured with end plates.
  ctx.fillStyle = shade(racer.body, -30);
  ctx.fillRect(-w * 0.26, -h * 0.72, w * 0.05, h * 0.20);
  ctx.fillRect(w * 0.21, -h * 0.72, w * 0.05, h * 0.20);
  ctx.fillStyle = racer.trim;
  roundRect(ctx, -w * 0.46, -h * 0.80, w * 0.92, h * 0.11, w * 0.04);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,12,32,0.5)';
  ctx.stroke();
  ctx.fillStyle = shade(racer.trim, -36);
  ctx.fillRect(-w * 0.46, -h * 0.86, w * 0.045, h * 0.17);
  ctx.fillRect(w * 0.415, -h * 0.86, w * 0.045, h * 0.17);

  // Exhaust pipes.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#3a3a48';
    roundRect(ctx, side * w * 0.20 - w * 0.045, -h * 0.20, w * 0.09, h * 0.13, w * 0.03);
    ctx.fill();
    ctx.fillStyle = '#101018';
    ctx.beginPath();
    ctx.ellipse(side * w * 0.20, -h * 0.085, w * 0.036, h * 0.032, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Number plate.
  ctx.fillStyle = '#fff6e0';
  roundRect(ctx, -w * 0.11, -h * 0.40, w * 0.22, h * 0.20, w * 0.035);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,12,32,0.6)';
  ctx.stroke();
  if (w > 34) {
    ctx.fillStyle = '#20222e';
    ctx.font = `900 ${Math.round(h * 0.17)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(racer.index + 1), 0, -h * 0.295);
  }

  drawDriver(ctx, w, h, racer, steer);

  // Coconut shield bubble.
  if (shield) {
    ctx.strokeStyle = 'rgba(110,220,255,0.95)';
    ctx.lineWidth = Math.max(2, w * 0.022);
    ctx.fillStyle = 'rgba(110,220,255,0.13)';
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.48, w * 0.60, h * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(1.5, w * 0.014);
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.48, w * 0.60, h * 0.58, 0, Math.PI * 1.15, Math.PI * 1.55);
    ctx.stroke();
  }
  ctx.restore();

  // Rival name tag, only when the kart is big enough to read.
  if (showName && w > 52 && !isPlayer) {
    ctx.save();
    ctx.font = `800 ${Math.max(11, Math.round(w * 0.13))}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    const label = racer.name;
    const tw = ctx.measureText(label).width + 14;
    ctx.fillStyle = 'rgba(16,12,38,0.72)';
    roundRect(ctx, x - tw / 2, y - h * 1.28, tw, Math.max(17, w * 0.19), 8);
    ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y - h * 1.28 + Math.max(17, w * 0.19) / 2 + 1);
    ctx.restore();
  }
}

function drawDriver(ctx, w, h, racer, steer) {
  // Seat back.
  ctx.fillStyle = '#23232f';
  roundRect(ctx, -w * 0.21, -h * 0.78, w * 0.42, h * 0.34, w * 0.09);
  ctx.fill();
  // Suit shoulders in trim colour.
  ctx.fillStyle = racer.trim;
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.70, w * 0.175, h * 0.15, 0, Math.PI, 0);
  ctx.fill();
  // Arms reaching to the wheel, leaning with the steering.
  ctx.strokeStyle = shade(racer.trim, -18);
  ctx.lineWidth = w * 0.066;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * w * 0.19, -h * 0.74);
    ctx.quadraticCurveTo(
      side * w * 0.30, -h * 0.66,
      side * w * 0.16 + steer * w * 0.03, -h * 0.60);
    ctx.stroke();
  }
  // Steering wheel rim peeking over the deck.
  ctx.strokeStyle = '#17171f';
  ctx.lineWidth = Math.max(2, w * 0.035);
  ctx.beginPath();
  ctx.ellipse(steer * w * 0.03, -h * 0.60, w * 0.17, h * 0.075, steer * 0.18, 0, Math.PI * 2);
  ctx.stroke();
  // Helmet: shell, centre stripe, visor band seen from behind-side.
  const hy = -h * 0.97;
  const helmetGrad = ctx.createRadialGradient(-w * 0.06, hy - h * 0.08, w * 0.03, 0, hy, w * 0.24);
  helmetGrad.addColorStop(0, shade(racer.helmet, 55));
  helmetGrad.addColorStop(1, shade(racer.helmet, -34));
  ctx.fillStyle = helmetGrad;
  ctx.beginPath();
  ctx.arc(steer * w * 0.02, hy, w * 0.168, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,12,32,0.5)';
  ctx.lineWidth = Math.max(1, w * 0.011);
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(steer * w * 0.02, hy, w * 0.168, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = racer.trim;
  ctx.fillRect(steer * w * 0.02 - w * 0.045, hy - h * 0.30, w * 0.09, h * 0.42);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-w * 0.09, hy - h * 0.10, w * 0.07, h * 0.05, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBoostFlames(ctx, w, h) {
  for (const side of [-1, 1]) {
    const ex = side * w * 0.20;
    const flicker = 0.85 + Math.random() * 0.45;
    const layers = [
      ['rgba(255,90,42,0.85)', 1.0],
      ['rgba(255,159,42,0.9)', 0.68],
      ['rgba(255,243,214,0.95)', 0.38],
    ];
    for (const [color, scale] of layers) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ex - w * 0.055 * scale, -h * 0.10);
      ctx.quadraticCurveTo(ex, h * 0.34 * flicker * scale, ex + w * 0.055 * scale, -h * 0.10);
      ctx.closePath();
      ctx.fill();
    }
  }
}
