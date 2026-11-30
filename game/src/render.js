// The renderer: a camera that follows the player and shows the danger before
// it arrives, a sky that moves from dawn blue through dusk orange to night,
// and every creature drawn as a readable silhouette with a light of its own.
// At night the world darkens and only firelight — campfire, torches, the
// player's torch — cuts through it.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PALETTE, CAMPFIRE_LIGHT, TORCH_LIGHT } from './config.js';
import { daylight, isNight, isDusk } from './daynight.js';
import { drawHud, timeLabel } from './hud.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

export function createRenderer(canvas) {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  function draw(state, screen, best) {
    const cam = camera(state);
    drawSky(ctx, state);
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    drawGround(ctx, state);
    drawCampfire(ctx, state);
    for (const wall of state.walls) drawWall(ctx, wall);
    for (const tree of state.trees) if (tree.hp > 0) drawTree(ctx, tree);
    for (const bush of state.bushes) drawBush(ctx, bush);
    for (const stone of state.stones) if (stone.hp > 0) drawStone(ctx, stone);
    for (const deer of state.deer) drawDeer(ctx, deer);
    for (const wolf of state.wolves) drawWolf(ctx, wolf);
    drawPlayer(ctx, state);
    drawParticles(ctx, state);
    drawFloats(ctx, state);
    ctx.restore();
    drawNight(ctx, state, cam);
    drawCelestial(ctx, state);
    drawThreatArrows(ctx, state, cam);
    drawHud(ctx, state);
    if (screen === SCREEN_TITLE) drawTitle(ctx, state);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    else if (screen === SCREEN_OVER) drawOver(ctx, state, best);
  }
  return { draw };
}

function camera(state) {
  const p = state.player;
  return {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2)),
  };
}

function drawSky(ctx, state) {
  const t = state.timeOfDay;
  let top;
  let bottom;
  if (t < 0.25) {
    top = PALETTE.skyDayTop;
    bottom = PALETTE.skyDayBottom;
  } else if (t < 0.44) {
    top = PALETTE.skyDayTop;
    bottom = PALETTE.skyDayBottom;
  } else if (t < 0.56) {
    top = PALETTE.skyDuskTop;
    bottom = PALETTE.skyDuskBottom;
  } else {
    top = PALETTE.skyNightTop;
    bottom = PALETTE.skyNightBottom;
  }
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun low at dusk, moon rising at night — the day/night rhythm, visible.
  if (t >= 0.44 && t < 0.6) {
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(VIEW_W * 0.78, 150, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 210, 122, 0.35)';
    ctx.beginPath();
    ctx.arc(VIEW_W * 0.78, 150, 70, 0, Math.PI * 2);
    ctx.fill();
  }
  if (t >= 0.56 || t < 0.06) {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.arc(VIEW_W * 0.2, 110, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 40; i += 1) {
      const sx = (i * 173) % VIEW_W;
      const sy = (i * 97) % 220;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
}

function drawGround(ctx, state) {
  // The island floor: grass with a sandy beach ring and dark water beyond.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.roundRect(60, 60, WORLD_W - 120, WORLD_H - 120, 80);
  ctx.stroke();
  ctx.lineWidth = 26;
  ctx.strokeStyle = PALETTE.sand;
  ctx.stroke();
  ctx.fillStyle = PALETTE.grassLight;
  for (let i = 0; i < 260; i += 1) {
    const gx = ((i * 211) % WORLD_W) + 20;
    const gy = ((i * 137) % WORLD_H) + 20;
    ctx.beginPath();
    ctx.arc(gx, gy, 5 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  // Volcano at the north edge, smoking: the isle's mood.
  ctx.fillStyle = '#4a3b52';
  ctx.beginPath();
  ctx.moveTo(WORLD_W / 2 - 160, 90);
  ctx.lineTo(WORLD_W / 2, -40);
  ctx.lineTo(WORLD_W / 2 + 160, 90);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff7a3d';
  ctx.beginPath();
  ctx.moveTo(WORLD_W / 2 - 40, 30);
  ctx.lineTo(WORLD_W / 2, -40);
  ctx.lineTo(WORLD_W / 2 + 40, 30);
  ctx.closePath();
  ctx.fill();
  void state;
}

function drawTree(ctx, tree) {
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(tree.x - 6, tree.y - 10, 12, 34);
  ctx.fillStyle = tree.hasResin ? '#2f8a4d' : PALETTE.leaf;
  ctx.beginPath();
  ctx.arc(tree.x, tree.y - 26, 26 * tree.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(tree.x - 16, tree.y - 12, 16 * tree.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(tree.x + 16, tree.y - 12, 16 * tree.size, 0, Math.PI * 2);
  ctx.fill();
  if (tree.hasResin) {
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(tree.x + 8, tree.y - 6, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (tree.hp < 3) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`${tree.hp}/3`, tree.x - 10, tree.y - 52);
  }
}

function drawBush(ctx, bush) {
  ctx.fillStyle = '#256b33';
  ctx.beginPath();
  ctx.arc(bush.x, bush.y, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bush.x - 14, bush.y + 6, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bush.x + 14, bush.y + 6, 14, 0, Math.PI * 2);
  ctx.fill();
  if (bush.berries > 0) {
    ctx.fillStyle = PALETTE.berry;
    for (let i = 0; i < bush.berries; i += 1) {
      ctx.beginPath();
      ctx.arc(bush.x - 10 + i * 10, bush.y - 8, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStone(ctx, stone) {
  ctx.fillStyle = PALETTE.stone;
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7c8794';
  ctx.beginPath();
  ctx.arc(stone.x - 6, stone.y - 4, 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawCampfire(ctx, state) {
  const f = state.campfire;
  ctx.fillStyle = '#7c8794';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(f.x + Math.cos(a) * 26, f.y + Math.sin(a) * 26, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  if (f.lit) {
    const flick = Math.sin(state.time * 9) * 4;
    ctx.fillStyle = '#ff7a3d';
    ctx.beginPath();
    ctx.moveTo(f.x - 16, f.y + 8);
    ctx.quadraticCurveTo(f.x - 6, f.y - 34 - flick, f.x, f.y - 44 - flick);
    ctx.quadraticCurveTo(f.x + 6, f.y - 34 - flick, f.x + 16, f.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.moveTo(f.x - 9, f.y + 8);
    ctx.quadraticCurveTo(f.x, f.y - 22 - flick, f.x + 9, f.y + 8);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWall(ctx, wall) {
  ctx.fillStyle = '#8a5a2b';
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(wall.x + i * 14 - 7, wall.y + 18);
    ctx.lineTo(wall.x + i * 14, wall.y - 22);
    ctx.lineTo(wall.x + i * 14 + 7, wall.y + 18);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPlayer(ctx, state) {
  const p = state.player;
  const bob = p.moving ? Math.sin(p.anim) * 3 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 22, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: warm orange tunic, big and readable at small size.
  ctx.fillStyle = '#e8722a';
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4c95d';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 16 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  // Eyes look where the player faces.
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(p.x + p.dir.x * 5 - 4, p.y - 18 + bob, 2.5, 0, Math.PI * 2);
  ctx.arc(p.x + p.dir.x * 5 + 4, p.y - 18 + bob, 2.5, 0, Math.PI * 2);
  ctx.fill();
  if (p.hasTorch) {
    const tx = p.x + p.dir.x * 30;
    const ty = p.y - 6 + bob;
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(p.x + p.dir.x * 16, p.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = '#ff7a3d';
    ctx.beginPath();
    ctx.arc(tx, ty - 6, 10 + Math.sin(state.time * 10) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(tx, ty - 6, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.hasSpear) {
    ctx.strokeStyle = '#9aa3ad';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x - p.dir.x * 10, p.y + 10);
    ctx.lineTo(p.x - p.dir.x * 34, p.y - 26);
    ctx.stroke();
  }
  if (p.thrust > 0) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x + p.dir.x * 60, p.y, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (p.gatherAnim > 0) {
    ctx.fillStyle = 'rgba(255, 210, 122, 0.9)';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('...', p.x - 10, p.y - 40);
  }
}

function drawWolf(ctx, wolf) {
  // Dark slate body, glowing amber eyes: unmistakable at a glance.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(wolf.x, wolf.y + 16, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d4457';
  ctx.beginPath();
  ctx.ellipse(wolf.x, wolf.y, 30, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(wolf.x + wolf.dir * 28, wolf.y - 6, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(wolf.x + wolf.dir * 22, wolf.y - 16);
  ctx.lineTo(wolf.x + wolf.dir * 26, wolf.y - 28);
  ctx.lineTo(wolf.x + wolf.dir * 32, wolf.y - 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(wolf.x + wolf.dir * 32, wolf.y - 8, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(wolf.x + wolf.dir * 32, wolf.y - 8, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawDeer(ctx, deer) {
  ctx.fillStyle = '#c9a06a';
  ctx.beginPath();
  ctx.ellipse(deer.x, deer.y, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(deer.x + deer.dir * 20, deer.y - 8, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(deer.x + deer.dir * 18, deer.y - 14);
  ctx.lineTo(deer.x + deer.dir * 14, deer.y - 30);
  ctx.moveTo(deer.x + deer.dir * 22, deer.y - 14);
  ctx.lineTo(deer.x + deer.dir * 26, deer.y - 30);
  ctx.stroke();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, state) {
  ctx.font = 'bold 20px sans-serif';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - 20, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawCelestial(ctx, state) {
  // The sun and moon live in screen space, above the ground: the day/night
  // rhythm must be visible in the world, not only in the HUD's label.
  const t = state.timeOfDay;
  if (t >= 0.44 && t < 0.6) {
    const grad = ctx.createLinearGradient(0, 0, 0, 260);
    grad.addColorStop(0, 'rgba(255, 122, 61, 0.30)');
    grad.addColorStop(1, 'rgba(255, 122, 61, 0)');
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

function drawNight(ctx, state, cam) {
  const light = daylight(state);
  if (light >= 0.95) return;
  const alpha = Math.min(0.72, (1 - light) * 0.8);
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
    grad.addColorStop(0, 'rgba(255, 170, 60, 0.35)');
    grad.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2);
  }
  ctx.restore();
}

function drawThreatArrows(ctx, state, cam) {
  // Wolves off-screen get a red arrow at the screen's edge: the camera shows
  // the danger before it arrives.
  const p = state.player;
  for (const w of state.wolves) {
    const sx = w.x - cam.x;
    const sy = w.y - cam.y;
    if (sx > -20 && sx < VIEW_W + 20 && sy > -20 && sy < VIEW_H + 20) continue;
    const cx = Math.max(30, Math.min(VIEW_W - 30, sx));
    const cy = Math.max(30, Math.min(VIEW_H - 30, sy));
    const angle = Math.atan2(w.y - p.y, w.x - p.x);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -12);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8, 10, 36, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffe9c4';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Emberlight Isle', VIEW_W / 2, 220);
  ctx.font = '28px sans-serif';
  ctx.fillText('Gather by day. Craft by dusk. Survive the wolves by night.', VIEW_W / 2, 272);
  ctx.font = '22px sans-serif';
  ctx.fillText('WASD move · E gather · Q eat berry · C craft · Space spear', VIEW_W / 2, 330);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Press Space or click to start', VIEW_W / 2, 400);
  ctx.textAlign = 'left';
  void state;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 10, 36, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffe9c4';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused', VIEW_W / 2, VIEW_H / 2);
  ctx.textAlign = 'left';
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(8, 10, 36, 0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffe9c4';
  ctx.font = 'bold 56px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.player.health <= 0 ? 'The isle claims you…' : 'You survived!', VIEW_W / 2, 280);
  ctx.font = '28px sans-serif';
  ctx.fillText(`Score ${state.score} · Days survived ${state.day} · Best ${best}`, VIEW_W / 2, 340);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Press Space to play again', VIEW_W / 2, 400);
  ctx.textAlign = 'left';
}
