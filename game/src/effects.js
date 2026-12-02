// CROSSBLOOM — effects: particles. One clear job: the little bursts that make
// an action answer at once (water drops, harvest pop, cross sparkle, coin glint).
// Particles are cosmetic only; the world never reads them.

export function createEffects() {
  return { list: [] };
}

function add(list, x, y, vx, vy, life, size, color, shape = 'dot') {
  list.push({ x, y, vx, vy, life, maxLife: life, size, color, shape });
}

export function burstWater(effects, x, y) {
  for (let i = 0; i < 10; i += 1) {
    add(effects.list, x + (Math.random() - 0.5) * 40, y, (Math.random() - 0.5) * 30, 20 + Math.random() * 40, 0.5, 3, '#7fb3d9');
  }
}

export function burstHarvest(effects, x, y, color) {
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    add(effects.list, x, y, Math.cos(angle) * 60, Math.sin(angle) * 60 - 30, 0.6, 4, color, 'petal');
  }
}

export function burstCross(effects, x, y) {
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2;
    add(effects.list, x, y, Math.cos(angle) * 40, Math.sin(angle) * 40, 0.9, 3, i % 2 === 0 ? '#ffd23f' : '#e75480', 'spark');
  }
}

export function burstCoin(effects, x, y) {
  for (let i = 0; i < 6; i += 1) {
    add(effects.list, x, y - i * 6, 0, -30, 0.5, 3, '#ffd23f', 'dot');
  }
}

export function stepEffects(effects, dt) {
  for (const p of effects.list) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 40 * dt;
    p.life -= dt;
  }
  effects.list = effects.list.filter((p) => p.life > 0);
}

export function drawEffects(ctx, effects) {
  for (const p of effects.list) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.shape === 'spark') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 6);
      ctx.fillRect(-p.size, -1, p.size * 2, 2);
      ctx.fillRect(-1, -p.size, 2, p.size * 2);
      ctx.restore();
    } else if (p.shape === 'petal') {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.6, p.life * 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
