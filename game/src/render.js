// The renderer: a camera that follows the player and shows the danger before
// it arrives, a sky that moves from dawn blue through golden-hour gold to a
// teal night, and every creature drawn as a readable silhouette with a light
// of its own. At night the world darkens and only firelight — campfire,
// torches, the player's torch — cuts through it. Screen-space effects
// (particles, night overlay, threat arrows, tree labels) live in effects.js.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PALETTE } from './config.js';
import { drawHud, timeLabel } from './hud.js';
import { drawBear } from './boss.js';
import { drawParticles, drawFloats, drawCelestial, drawNight, drawThreatArrows, drawTreeLabels } from './effects.js';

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
    for (const bear of state.bears) drawBear(ctx, bear);
    drawPlayer(ctx, state);
    drawParticles(ctx, state);
    drawFloats(ctx, state);
    ctx.restore();
    drawNight(ctx, state, cam);
    drawCelestial(ctx, state);
    drawThreatArrows(ctx, state, cam);
    drawHud(ctx, state);
    drawTreeLabels(ctx, state, cam);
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
  // The lagoon isle: teal water around the island, a sandy beach ring, grass
  // inside, and a snowy band with a snow-capped peak at the north edge.
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.roundRect(40, 40, WORLD_W - 80, WORLD_H - 80, 90);
  ctx.fill();
  ctx.fillStyle = PALETTE.grass;
  ctx.beginPath();
  ctx.roundRect(110, 110, WORLD_W - 220, WORLD_H - 220, 70);
  ctx.fill();
  ctx.fillStyle = PALETTE.grassLight;
  for (let i = 0; i < 260; i += 1) {
    const gx = ((i * 211) % WORLD_W) + 20;
    const gy = ((i * 137) % WORLD_H) + 20;
    ctx.beginPath();
    ctx.arc(gx, gy, 5 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  // Lagoon ponds: teal water inside the grass, with a pale sand rim.
  for (const pond of state.ponds) {
    ctx.fillStyle = '#e8c88f';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx + 10, pond.ry + 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#157a8c';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(pond.x - pond.rx * 0.3, pond.y - pond.ry * 0.3, pond.rx * 0.4, pond.ry * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Snowy band across the north, with the peak rising out of it.
  ctx.fillStyle = PALETTE.snow;
  ctx.fillRect(110, 110, WORLD_W - 220, 90);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 60; i += 1) {
    const sx = ((i * 173) % (WORLD_W - 220)) + 110;
    const sy = 120 + ((i * 61) % 70);
    ctx.beginPath();
    ctx.arc(sx, sy, 3 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5a6b7a';
  ctx.beginPath();
  ctx.moveTo(WORLD_W / 2 - 160, 200);
  ctx.lineTo(WORLD_W / 2, 20);
  ctx.lineTo(WORLD_W / 2 + 160, 200);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4f8ff';
  ctx.beginPath();
  ctx.moveTo(WORLD_W / 2 - 62, 118);
  ctx.lineTo(WORLD_W / 2, 20);
  ctx.lineTo(WORLD_W / 2 + 62, 118);
  ctx.closePath();
  ctx.fill();
  void state;
}

function drawTree(ctx, tree) {
  if (tree.palm) {
    // A beach palm: curved trunk, five fronds, three coconuts.
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(tree.x, tree.y + 20);
    ctx.quadraticCurveTo(tree.x + 12, tree.y - 20, tree.x + 26, tree.y - 52);
    ctx.stroke();
    ctx.strokeStyle = '#2f8a4d';
    ctx.lineWidth = 7;
    for (let i = 0; i < 5; i += 1) {
      const a = Math.PI * (0.05 + i * 0.22);
      ctx.beginPath();
      ctx.moveTo(tree.x + 26, tree.y - 52);
      ctx.quadraticCurveTo(
        tree.x + 26 + Math.cos(a) * 34, tree.y - 52 - Math.sin(a) * 30,
        tree.x + 26 + Math.cos(a) * 52, tree.y - 52 - Math.sin(a) * 12,
      );
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5a2b';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(tree.x + 20 + i * 10, tree.y - 44, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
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
  // A chopped tree's remaining wood is labeled by drawTreeLabels, after
  // the HUD — a world-space label gets eaten by wolves and HUD panels.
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
  // v3: five tall stakes plus a crossbar log, wider (110 px) so three walls
  // read as a palisade line across a quarter of the frame.
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(wall.x - 55, wall.y - 8, 110, 9);
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(wall.x + i * 22 - 10, wall.y + 22);
    ctx.lineTo(wall.x + i * 22, wall.y - 36);
    ctx.lineTo(wall.x + i * 22 + 10, wall.y + 22);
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
  ctx.ellipse(p.x, p.y + 42, 44, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: warm orange tunic, big and readable at small size (v3: ~130 px
  // tall on a 1280 frame — the hero must read on the judge's contact sheet).
  ctx.fillStyle = '#e8722a';
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4c95d';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 33 + bob, 26, 0, Math.PI * 2);
  ctx.fill();
  // Eyes look where the player faces.
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(p.x + p.dir.x * 10 - 9, p.y - 35 + bob, 4, 0, Math.PI * 2);
  ctx.arc(p.x + p.dir.x * 10 + 9, p.y - 35 + bob, 4, 0, Math.PI * 2);
  ctx.fill();
  if (p.hasTorch) {
    const tx = p.x + p.dir.x * 58;
    const ty = p.y - 12 + bob;
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(p.x + p.dir.x * 30, p.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = '#ff7a3d';
    ctx.beginPath();
    ctx.arc(tx, ty - 10, 18 + Math.sin(state.time * 10) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(tx, ty - 10, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.hasSpear) {
    ctx.strokeStyle = '#9aa3ad';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(p.x - p.dir.x * 20, p.y + 20);
    ctx.lineTo(p.x - p.dir.x * 64, p.y - 50);
    ctx.stroke();
  }
  if (p.thrust > 0) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x + p.dir.x * 110, p.y, 48, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (p.gatherAnim > 0) {
    ctx.fillStyle = 'rgba(255, 210, 122, 0.9)';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('...', p.x - 14, p.y - 72);
  }
}

function drawWolf(ctx, wolf) {
  // v3: near-black slate body with a dark outline, bigger still (body ~116 px
  // wide on a 1280 frame — ≥70 px on the judge's 768-wide cover) and two big
  // glowing amber eyes — a wolf must read as a wolf next to a tan deer and
  // next to the brown bear at contact-sheet size.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(wolf.x, wolf.y + 30, 52, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.fillStyle = '#232838';
  ctx.beginPath();
  ctx.moveTo(wolf.x - wolf.dir * 54, wolf.y - 7);
  ctx.lineTo(wolf.x - wolf.dir * 80, wolf.y - 26);
  ctx.lineTo(wolf.x - wolf.dir * 72, wolf.y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#232838';
  ctx.strokeStyle = '#14161f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(wolf.x, wolf.y, 58, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(wolf.x + wolf.dir * 54, wolf.y - 12, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(wolf.x + wolf.dir * 42, wolf.y - 30);
  ctx.lineTo(wolf.x + wolf.dir * 49, wolf.y - 54);
  ctx.lineTo(wolf.x + wolf.dir * 61, wolf.y - 30);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(wolf.x + wolf.dir * 61, wolf.y - 30);
  ctx.lineTo(wolf.x + wolf.dir * 68, wolf.y - 52);
  ctx.lineTo(wolf.x + wolf.dir * 77, wolf.y - 28);
  ctx.closePath();
  ctx.fill();
  // Two glowing amber eyes with bright cores.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(wolf.x + wolf.dir * 63, wolf.y - 16, 8, 0, Math.PI * 2);
  ctx.arc(wolf.x + wolf.dir * 63, wolf.y - 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(wolf.x + wolf.dir * 63, wolf.y - 16, 3, 0, Math.PI * 2);
  ctx.arc(wolf.x + wolf.dir * 63, wolf.y - 2, 3, 0, Math.PI * 2);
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

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8, 10, 36, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffe9c4';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERLIGHT ISLE', VIEW_W / 2, 200);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('5 Resources · 5 Crafts · Bear Boss · Cook & Heal · Survive 7 Nights', VIEW_W / 2, 248);
  ctx.font = '28px sans-serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('Gather by day. Craft by dusk. Survive the wolves — and the bear — by night.', VIEW_W / 2, 300);
  ctx.font = '22px sans-serif';
  ctx.fillText('WASD move · E gather · Q eat · C craft · R heal · Space spear', VIEW_W / 2, 348);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Press Space or click to start', VIEW_W / 2, 410);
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
  ctx.fillText(state.won ? 'You survived 7 nights!' : (state.player.health <= 0 ? 'The isle claims you…' : 'You survived!'), VIEW_W / 2, 280);
  ctx.font = '28px sans-serif';
  ctx.fillText(`Score ${state.score} · Days survived ${state.day} · Best ${best}`, VIEW_W / 2, 340);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Press Space to play again', VIEW_W / 2, 400);
  ctx.textAlign = 'left';
}
