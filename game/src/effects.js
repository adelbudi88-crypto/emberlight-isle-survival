// Effects and screen-space overlays: particles, floating pickup text, the
// sun and moon, the night darkening with firelight cutting through it,
// off-screen threat arrows, and the "Wood n/3" labels on chopped trees.
// Split out of render.js (v3) so the renderer holds only the world drawing.
import { VIEW_W, VIEW_H, CAMPFIRE_LIGHT, TORCH_LIGHT } from './config.js';
import { daylight } from './daynight.js';

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawFloats(ctx, state) {
  ctx.font = 'bold 28px sans-serif';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.lineWidth = 5;
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.strokeText(f.text, f.x - 20, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - 20, f.y);
  }
  ctx.globalAlpha = 1;
}

export function drawCelestial(ctx, state) {
  // The sun and moon live in screen space, above the ground: the day/night
  // rhythm must be visible in the world, not only in the HUD's label.
  const t = state.timeOfDay;
  if (t >= 0.44 && t < 0.6) {
    const grad = ctx.createLinearGradient(0, 0, 0, 260);
    grad.addColorStop(0, 'rgba(255, 178, 71, 0.30)');
    grad.addColorStop(1, 'rgba(255, 178, 71, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, 260);
    ctx.fillStyle = 'rgba(255, 210, 122, 0.30)';
    ctx.beginPath();
    ctx.arc(VIEW_W * 0.8, 150, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(VIEW_W * 0.8, 150, 44, 0, Math.PI * 2);
    ctx.fill();
  }
  if (t >= 0.56 || t < 0.06) {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.arc(VIEW_W * 0.62, 96, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c8c4a8';
    ctx.beginPath();
    ctx.arc(VIEW_W * 0.62 - 10, 96 - 6, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (let i = 0; i < 48; i += 1) {
      const sx = (i * 173) % VIEW_W;
      const sy = (i * 97) % 200;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
}

export function drawNight(ctx, state, cam) {
  const light = daylight(state);
  if (light >= 0.95) return;
  // v3: cap the dark overlay at 0.45 (was 0.55) — night stays night, but the
  // wolves and the bear still read as animals on a small contact sheet.
  const alpha = Math.min(0.45, (1 - light) * 0.8);
  ctx.fillStyle = `rgba(8, 10, 36, ${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Firelight cuts the dark: additive glows around every flame.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glows = [];
  if (state.campfire.lit) glows.push({ x: state.campfire.x - cam.x, y: state.campfire.y - cam.y, r: CAMPFIRE_LIGHT });
  for (const t of state.torches) glows.push({ x: t.x - cam.x, y: t.y - cam.y, r: TORCH_LIGHT });
  if (state.player.hasTorch) glows.push({ x: state.player.x - cam.x, y: state.player.y - cam.y, r: TORCH_LIGHT });
  for (const g of glows) {
    const grad = ctx.createRadialGradient(g.x, g.y, 10, g.x, g.y, g.r);
    grad.addColorStop(0, 'rgba(255, 170, 60, 0.32)');
    grad.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2);
  }
  ctx.restore();
}

export function drawThreatArrows(ctx, state, cam) {
  // Wolves — and the bear — off-screen get an arrow at the screen's edge:
  // the camera shows the danger before it arrives.
  const p = state.player;
  function arrow(x, y, size, color) {
    const sx = x - cam.x;
    const sy = y - cam.y;
    if (sx > -20 && sx < VIEW_W + 20 && sy > -20 && sy < VIEW_H + 20) return;
    const cx = Math.max(30, Math.min(VIEW_W - 30, sx));
    const cy = Math.max(30, Math.min(VIEW_H - 30, sy));
    const angle = Math.atan2(y - p.y, x - p.x);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.55, -size * 0.66);
    ctx.lineTo(-size * 0.55, size * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const w of state.wolves) arrow(w.x, w.y, 18, '#e5484d');
  for (const b of state.bears) arrow(b.x, b.y, 26, '#ff7a3d');
}

export function drawTreeLabels(ctx, state, cam) {
  // Chopped trees carry a "Wood n/3" pill, drawn last in screen space so
  // nothing occludes it — and skipped outright where a HUD panel sits,
  // so no label ever hides behind the inventory, the craft menu or a banner.
  // v3: the craft menu is full-screen, so no labels at all while it is open.
  if (state.craftOpen) return;
  ctx.font = 'bold 15px sans-serif';
  ctx.textBaseline = 'alphabetic';
  const blocked = [
    { x: 16, y: 14, w: 400, h: 160 },
    { x: 430, y: 14, w: 420, h: 86 },
    { x: 964, y: 14, w: 300, h: 78 },
    { x: 148, y: 594, w: 984, h: 110 },
    { x: 16, y: 686, w: 650, h: 28 },
  ];
  if (state.messageTime > 0 && state.message) {
    ctx.font = 'bold 22px sans-serif';
    const mw = ctx.measureText(state.message).width;
    blocked.push({ x: (VIEW_W - mw) / 2 - 16, y: 140, w: mw + 32, h: 44 });
    ctx.font = 'bold 15px sans-serif';
  }
  for (const tree of state.trees) {
    if (tree.hp >= 3 || tree.hp <= 0) continue;
    const label = `Wood ${tree.hp}/3`;
    const w = ctx.measureText(label).width;
    const rx = tree.x - cam.x - w / 2 - 8;
    const ry = tree.y - cam.y - 74;
    const rw = w + 16;
    const rh = 24;
    let hidden = false;
    for (const b of blocked) {
      if (rx < b.x + b.w && rx + rw > b.x && ry < b.y + b.h && ry + rh > b.y) {
        hidden = true;
        break;
      }
    }
    if (hidden) continue;
    ctx.fillStyle = 'rgba(12, 16, 28, 0.8)';
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, tree.x - cam.x - w / 2, tree.y - cam.y - 57);
  }
}
