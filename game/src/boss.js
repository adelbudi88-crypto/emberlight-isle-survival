// The bear boss: one big brown bear hunts from night 3 on. Unlike wolves it
// ignores torchlight and the campfire — it walks straight at the player —
// so the nights escalate instead of repeating. A spear thrust hurts it like
// a wolf, but it takes five thrusts to bring down, and it drops three meat.
import { WORLD_W, WORLD_H, BEAR_SPEED, BEAR_HP, BEAR_BITE } from './config.js';

export function spawnBear(state, random) {
  const side = random.pick(['left', 'right', 'top', 'bottom']);
  let x = state.player.x;
  let y = state.player.y;
  if (side === 'left') {
    x = state.player.x - 560;
    y = state.player.y + random.range(-220, 220);
  } else if (side === 'right') {
    x = state.player.x + 560;
    y = state.player.y + random.range(-220, 220);
  } else if (side === 'top') {
    x = state.player.x + random.range(-360, 360);
    y = state.player.y - 340;
  } else {
    x = state.player.x + random.range(-360, 360);
    y = state.player.y + 340;
  }
  x = Math.max(80, Math.min(WORLD_W - 80, x));
  y = Math.max(80, Math.min(WORLD_H - 80, y));
  state.bears.push({ x, y, hp: BEAR_HP, bite: 0, dir: 1, roared: false });
}

export function updateBears(state, dt) {
  const p = state.player;
  for (let i = state.bears.length - 1; i >= 0; i -= 1) {
    const b = state.bears[i];
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const dist = Math.hypot(dx, dy) || 1;
    b.bite -= dt;
    if (b.hp <= 0) {
      state.bears.splice(i, 1);
      state.inv.meat = (state.inv.meat || 0) + 3;
      state.score += 150;
      state.events |= 32;
      state.floats.push({ x: b.x, y: b.y - 60, text: '+3 meat', life: 1.2, color: '#ffd27a' });
      state.message = 'The bear is down! +3 meat — cook it at the fire.';
      state.messageTime = 4;
      continue;
    }
    if (dist > 64) {
      // No circling, no fear of light: the boss walks straight in.
      b.x += (dx / dist) * BEAR_SPEED * dt;
      b.y += (dy / dist) * BEAR_SPEED * dt;
    } else if (b.bite <= 0) {
      b.bite = 1.5;
      p.health -= BEAR_BITE;
      p.vx = (dx / dist) * -320;
      p.vy = (dy / dist) * -320;
      state.events |= 2;
      state.floats.push({ x: p.x, y: p.y - 40, text: `-${BEAR_BITE}`, life: 1.2, color: '#e5484d' });
      if (p.health <= 0) {
        p.health = 0;
        state.gameOver = true;
        state.events |= 4;
      }
    }
    b.dir = dx >= 0 ? 1 : -1;
    if (!b.roared && dist < 480) {
      b.roared = true;
      if (state.audio) state.audio.howl();
    }
  }
}

export function drawBear(ctx, bear) {
  // Big and brown, twice a wolf's bulk, small round ears and a pale snout:
  // nothing like the near-black wolf beside it, so the boss reads as a boss
  // even at contact-sheet size.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(bear.x, bear.y + 44, 78, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d3a1a';
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(bear.x, bear.y, 95, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Lighter belly.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(bear.x, bear.y + 16, 62, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, round ears, pale snout.
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath();
  ctx.arc(bear.x + bear.dir * 88, bear.y - 18, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(bear.x + bear.dir * 72, bear.y - 48, 13, 0, Math.PI * 2);
  ctx.arc(bear.x + bear.dir * 100, bear.y - 48, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a06a';
  ctx.beginPath();
  ctx.ellipse(bear.x + bear.dir * 104, bear.y - 8, 18, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(bear.x + bear.dir * 116, bear.y - 10, 5, 0, Math.PI * 2);
  ctx.fill();
  // Angry amber eyes.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(bear.x + bear.dir * 96, bear.y - 28, 7, 0, Math.PI * 2);
  ctx.arc(bear.x + bear.dir * 96, bear.y - 12, 7, 0, Math.PI * 2);
  ctx.fill();
  // Claws on the near paws.
  ctx.strokeStyle = '#f4f1de';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bear.x - 40, bear.y + 44);
  ctx.lineTo(bear.x - 40, bear.y + 58);
  ctx.moveTo(bear.x + 40, bear.y + 44);
  ctx.lineTo(bear.x + 40, bear.y + 58);
  ctx.stroke();
}
