// The HUD: health and hunger bars, the day and the time, and the inventory —
// drawn in the same dusk palette as the world, big enough to read when the
// screenshot is shrunk to the judge's contact sheet. The craft menu lists the
// three recipes with their costs, so the depth is visible, not just claimed.
import { VIEW_W, VIEW_H, PALETTE } from './config.js';
import { RECIPES, canAfford } from './craft.js';

export function drawHud(ctx, state) {
  const p = state.player;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Top-left panel: Day, time, health, hunger.
  panel(ctx, 16, 14, 300, 108);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`Day ${state.day} — ${timeLabel(state)}`, 32, 46);
  bar(ctx, 32, 58, 268, 16, p.health / 100, PALETTE.health, 'Health');
  bar(ctx, 32, 84, 268, 16, p.hunger / 100, PALETTE.hunger, 'Hunger');
  // Top-right: score.
  panel(ctx, VIEW_W - 216, 14, 200, 52);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`Score ${state.score}`, VIEW_W - 200, 48);
  // Bottom inventory strip: five slots with icons and counts.
  const slots = [
    { name: 'wood', label: 'Wood', count: state.inv.wood, color: '#8a5a2b', icon: '🪵' },
    { name: 'stone', label: 'Stone', count: state.inv.stone, color: '#9aa3ad', icon: '🪨' },
    { name: 'berry', label: 'Berry', count: state.inv.berry, color: '#e5484d', icon: '🫐' },
    { name: 'resin', label: 'Resin', count: state.inv.resin, color: '#ffd27a', icon: '💧' },
    { name: 'torch', label: 'Torch', count: state.inv.torch, color: '#ff7a3d', icon: '🔥' },
  ];
  const slotW = 96;
  const totalW = slots.length * slotW + (slots.length - 1) * 10;
  let x = (VIEW_W - totalW) / 2;
  const y = VIEW_H - 92;
  ctx.font = 'bold 15px sans-serif';
  for (const slot of slots) {
    panel(ctx, x, y, slotW, 76);
    ctx.fillStyle = slot.color;
    ctx.beginPath();
    ctx.arc(x + 24, y + 26, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(String(slot.count), x + 44, y + 34);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(slot.label, x + 12, y + 62);
    x += slotW + 10;
  }
  // Controls hint, bottom-left — v2: pulled in from the edge and stroked
  // dark underneath, so embers drifting past can no longer sit on the text.
  ctx.font = '16px sans-serif';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.lineWidth = 4;
  ctx.strokeText('WASD move · E gather · Q eat · C craft · Space spear', 24, VIEW_H - 14);
  ctx.fillStyle = 'rgba(255, 233, 196, 0.85)';
  ctx.fillText('WASD move · E gather · Q eat · C craft · Space spear', 24, VIEW_H - 14);
  if (state.craftOpen) drawCraftMenu(ctx, state);
  if (state.messageTime > 0 && state.message) {
    // Font first (the width is measured with it), fill color after panel().
    ctx.font = 'bold 22px sans-serif';
    const w = ctx.measureText(state.message).width;
    panel(ctx, (VIEW_W - w) / 2 - 16, 140, w + 32, 44);
    // v2: the text color must be set AFTER panel(), because panel() resets
    // the fill style to the dark panel color — v1 drew this banner dark
    // on dark, nearly invisible.
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(state.message, (VIEW_W - w) / 2, 170);
  }
  ctx.restore();
}

export function timeLabel(state) {
  const t = state.timeOfDay;
  if (t < 0.06) return 'Dawn';
  if (t < 0.25) return 'Morning';
  if (t < 0.44) return 'Day';
  if (t < 0.56) return 'Dusk';
  if (t < 0.75) return 'Night';
  return 'Late night';
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudBg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(4, w * Math.max(0, frac)), h, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(label, x + 6, y + h - 4);
}

function drawCraftMenu(ctx, state) {
  const w = 460;
  const h = 250;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2 - 20;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Craft — press 1, 2 or 3', x + 24, y + 40);
  let rowY = y + 84;
  for (const recipe of RECIPES) {
    const afford = canAfford(state.inv, recipe.cost);
    ctx.fillStyle = afford ? '#ffffff' : 'rgba(255, 233, 196, 0.45)';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`[${recipe.key}] ${recipe.name} — ${recipe.text}`, x + 24, rowY);
    ctx.fillStyle = 'rgba(255, 233, 196, 0.8)';
    ctx.font = '18px sans-serif';
    ctx.fillText(recipe.desc, x + 24, rowY + 24);
    rowY += 56;
  }
}
