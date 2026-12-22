// Particles: drift sparks, boost flames, dust, pickup bursts, confetti.
// Screen-space, pooled in one array, drawn after the world, before HUD.

export function createParticles() {
  return { list: [] };
}

export function spawnBurst(particles, x, y, options = {}) {
  const {
    count = 14, color = '#ffd23f', speed = 260, life = 0.55,
    size = 5, gravity = 520, spread = Math.PI * 2, angle = -Math.PI / 2,
  } = options;
  for (let i = 0; i < count; i++) {
    const a = angle + (Math.random() - 0.5) * spread;
    const v = speed * (0.35 + Math.random() * 0.85);
    particles.list.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: life * (0.6 + Math.random() * 0.7),
      age: 0,
      size: size * (0.6 + Math.random() * 0.9),
      color: Array.isArray(color) ? color[i % color.length] : color,
      gravity,
      shape: options.shape || 'circle',
      spin: (Math.random() - 0.5) * 12,
    });
  }
}

export function spawnDriftSparks(particles, x, y, charge) {
  // Blue sparks while charging, orange when the mini-turbo is ready.
  const color = charge >= 1 ? ['#ff9f2a', '#ffd23f', '#fff3d6'] : ['#54c8ff', '#bfe9ff'];
  spawnBurst(particles, x, y, {
    count: 3, color, speed: 190, life: 0.32, size: 4,
    gravity: 300, spread: 1.5, angle: Math.PI / 2,
  });
}

export function spawnBoostFlames(particles, x, y, big = false) {
  spawnBurst(particles, x, y, {
    count: big ? 5 : 3,
    color: ['#ff5a2a', '#ff9f2a', '#ffd23f'],
    speed: big ? 340 : 240, life: 0.3, size: big ? 8 : 6,
    gravity: -140, spread: 0.7, angle: Math.PI / 2,
  });
}

export function spawnDust(particles, x, y) {
  spawnBurst(particles, x, y, {
    count: 2, color: ['#d8c49a', '#bfa87e'], speed: 130,
    life: 0.6, size: 7, gravity: -60, spread: 1.8, angle: Math.PI / 2,
  });
}

export function spawnConfetti(particles, width, height) {
  const colors = ['#ffcf3f', '#e23b3b', '#35c759', '#2f7fe0', '#ff7ac2', '#18c8c0'];
  for (let i = 0; i < 130; i++) {
    particles.list.push({
      x: Math.random() * width,
      y: -20 - Math.random() * height * 0.35,
      vx: (Math.random() - 0.5) * 130,
      vy: 90 + Math.random() * 190,
      life: 2.6 + Math.random() * 1.4,
      age: 0,
      size: 5 + Math.random() * 6,
      color: colors[i % colors.length],
      gravity: 60,
      shape: 'rect',
      spin: (Math.random() - 0.5) * 16,
    });
  }
}

export function updateParticles(particles, dt) {
  const list = particles.list;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.age += dt;
    if (p.age >= p.life) { list.splice(i, 1); continue; }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  if (list.length > 900) list.splice(0, list.length - 900);
}

export function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    const fade = 1 - p.age / p.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.fillStyle = p.color;
    ctx.translate(p.x, p.y);
    if (p.shape === 'rect') {
      ctx.rotate(p.spin * p.age);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (0.5 + fade * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
