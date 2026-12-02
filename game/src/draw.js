// CROSSBLOOM — draw: how every plant and the gardener look.
// One clear job: silhouettes. Each plant has one shape + two colours, and the
// shape reads at 64px — a globe is round, a spray is a stem of small blooms,
// a star is a star. The gardener is rounded capsules, never boxes.

// Draw one leaf (a pointed ellipse) pointing up from (x, y).
function leaf(ctx, x, y, len, width, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(width, -len * 0.4, 0, -len);
  ctx.quadraticCurveTo(-width, -len * 0.4, 0, 0);
  ctx.fill();
  ctx.restore();
}

// A sprout: two small leaves. Every plant starts here.
function drawSprout(ctx, x, y, size, color) {
  leaf(ctx, x, y, size * 0.55, size * 0.16, -0.5, color);
  leaf(ctx, x, y, size * 0.55, size * 0.16, 0.5, color);
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.arc(x, y, size * 0.05, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw a plant of `def` at growth `stage` (0 sprout, 1 growing, 2 nearly,
 * 3 ready), centred at (x, y) — the soil line is y — fitting in `size` px.
 * Stage scales the form; stage 3 adds a soft glow so a ready crop reads
 * at a glance.
 */
export function drawPlant(ctx, def, stage, x, y, size) {
  if (stage === 0) {
    drawSprout(ctx, x, y, size, def.leaf);
    return;
  }
  const scale = stage === 1 ? 0.55 : stage === 2 ? 0.8 : 1;
  const s = size * scale;
  const top = y - s;
  // A soft glow under a ready crop.
  if (stage === 3) {
    const glow = ctx.createRadialGradient(x, y - s * 0.4, 2, x, y - s * 0.4, s * 0.75);
    glow.addColorStop(0, 'rgba(255, 210, 63, 0.35)');
    glow.addColorStop(1, 'rgba(255, 210, 63, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - s * 0.4, s * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stem.
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = Math.max(2, s * 0.06);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, top + s * 0.25);
  ctx.stroke();
  // Leaves at the base.
  leaf(ctx, x, y, s * 0.4, s * 0.12, -0.7, def.leaf);
  leaf(ctx, x, y, s * 0.4, s * 0.12, 0.7, def.leaf);

  const cx = x;
  const cy = top + s * 0.32;
  const r = s * 0.34;
  ctx.fillStyle = def.color;
  ctx.strokeStyle = def.accent;
  ctx.lineWidth = Math.max(1.5, s * 0.04);
  if (def.shape === 'globe') {
    // A round root/fruit sitting on the soil, with a leafy top.
    ctx.beginPath();
    ctx.arc(cx, y - r * 0.7, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    leaf(ctx, cx, y - r * 1.4, r * 0.9, r * 0.3, -0.4, def.leaf);
    leaf(ctx, cx, y - r * 1.4, r * 0.9, r * 0.3, 0.4, def.leaf);
  } else if (def.shape === 'leaf') {
    // A leafy bush: three overlapping leaf-blades.
    leaf(ctx, cx, y, s * 0.8, s * 0.2, -0.5, def.color);
    leaf(ctx, cx, y, s * 0.9, s * 0.22, 0, def.color);
    leaf(ctx, cx, y, s * 0.8, s * 0.2, 0.5, def.color);
    ctx.strokeStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(cx, top + s * 0.3);
    ctx.stroke();
  } else if (def.shape === 'fruit') {
    // An oval fruit hanging from a short stem.
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.5, r * 0.8, r * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.25, cy, r * 0.2, r * 0.45, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.shape === 'face') {
    // A small bloom with a face: petals around a bright centre.
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7, r * 0.5, r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2b1a';
    ctx.beginPath();
    ctx.arc(cx - r * 0.2, cy - r * 0.1, r * 0.09, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.2, cy - r * 0.1, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.shape === 'pom') {
    // A pom-pom bloom: a dense round head of short strokes.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = Math.max(1.5, s * 0.05);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.4, cy + Math.sin(a) * r * 0.4);
      ctx.lineTo(cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * 1.05);
      ctx.stroke();
    }
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.shape === 'spray') {
    // An orchid spray: a curved stem with three small blooms.
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + s * 0.25, top + s * 0.5, x + s * 0.1, top + s * 0.15);
    ctx.stroke();
    const blooms = [
      [x + s * 0.28, top + s * 0.42, r * 0.8],
      [x + s * 0.12, top + s * 0.22, r * 0.9],
      [x - s * 0.08, top + s * 0.38, r * 0.7],
    ];
    for (const [bx, by, br] of blooms) {
      ctx.fillStyle = def.color;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(bx + Math.cos(a) * br * 0.55, by + Math.sin(a) * br * 0.55, br * 0.45, br * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.arc(bx, by, br * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (def.shape === 'star') {
    // A star bloom: five pointed petals around a pale centre.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? r * 1.1 : r * 0.5;
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * The gardener: a rounded humanoid (straw hat, apron, boots) holding a
 * watering can in the right hand. `scale` 1 = about 64px tall. Facing is
 * -1 (left) or 1 (right); the can is always in the hand on the facing side.
 */
export function drawGardener(ctx, x, y, scale, facing = 1, walking = 0) {
  const s = scale;
  const bob = Math.sin(walking * 6) * 1.5 * s;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(facing, 1);
  // Legs (two tapered boots).
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath();
  ctx.ellipse(-7 * s, -6 * s, 6 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(7 * s, -6 * s, 6 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Apron body (a rounded capsule, tapered).
  ctx.fillStyle = '#3f6d4e';
  ctx.beginPath();
  ctx.moveTo(-13 * s, -12 * s);
  ctx.quadraticCurveTo(-15 * s, -34 * s, -8 * s, -38 * s);
  ctx.lineTo(8 * s, -38 * s);
  ctx.quadraticCurveTo(15 * s, -34 * s, 13 * s, -12 * s);
  ctx.quadraticCurveTo(0, -8 * s, -13 * s, -12 * s);
  ctx.fill();
  // Apron pocket + strap.
  ctx.fillStyle = '#2f5239';
  ctx.fillRect(-6 * s, -24 * s, 12 * s, 8 * s);
  ctx.fillStyle = '#d9c9a3';
  ctx.fillRect(-13 * s, -36 * s, 26 * s, 2 * s);
  // Arm (left, resting).
  ctx.strokeStyle = '#e8b98a';
  ctx.lineWidth = 6 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11 * s, -32 * s);
  ctx.lineTo(-16 * s, -16 * s);
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -46 * s, 10 * s, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat: brim + dome.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(0, -52 * s, 17 * s, 4.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -53 * s, 9 * s, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#b98a2f';
  ctx.fillRect(-9 * s, -55 * s, 18 * s, 2.5 * s);
  // Arm (right) holding the watering can.
  ctx.strokeStyle = '#e8b98a';
  ctx.beginPath();
  ctx.moveTo(11 * s, -32 * s);
  ctx.lineTo(20 * s, -20 * s);
  ctx.stroke();
  // Watering can: body + spout + handle, in the right hand.
  ctx.fillStyle = '#7fb3d9';
  ctx.beginPath();
  ctx.moveTo(16 * s, -26 * s);
  ctx.lineTo(30 * s, -26 * s);
  ctx.lineTo(28 * s, -12 * s);
  ctx.lineTo(18 * s, -12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d8aa8';
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.moveTo(30 * s, -22 * s);
  ctx.lineTo(38 * s, -28 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(38 * s, -28 * s, 2 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#5d8aa8';
  ctx.fill();
  ctx.strokeStyle = '#5d8aa8';
  ctx.beginPath();
  ctx.arc(16 * s, -19 * s, 5 * s, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 18 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
