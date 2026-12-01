// Creatures: wolves hunt at night, deer wander by day. A wolf keeps its
// distance from lit torches and the campfire, circles, then lunges when the
// light is gone. A spear thrust drives it off; two thrusts kill it. Deer flee
// the player and are never a threat — the two are easy to tell apart.
import { WORLD_W, WORLD_H, WOLF_SPEED, TORCH_LIGHT, CAMPFIRE_LIGHT } from './config.js';

export function spawnWolfPack(state, random, count) {
  for (let i = 0; i < count; i += 1) {
    const side = random.pick(['left', 'right', 'top', 'bottom']);
    let x = state.player.x;
    let y = state.player.y;
    if (side === 'left') {
      x = state.player.x - 620;
      y = state.player.y + random.range(-260, 260);
    } else if (side === 'right') {
      x = state.player.x + 620;
      y = state.player.y + random.range(-260, 260);
    } else if (side === 'top') {
      x = state.player.x + random.range(-420, 420);
      y = state.player.y - 380;
    } else {
      x = state.player.x + random.range(-420, 420);
      y = state.player.y + 380;
    }
    x = Math.max(60, Math.min(WORLD_W - 60, x));
    y = Math.max(60, Math.min(WORLD_H - 60, y));
    state.wolves.push({ x, y, hp: 60, bite: 0, lunge: 0, dir: 1, howled: false });
  }
}

export function spawnDeer(state, random, count) {
  for (let i = 0; i < count; i += 1) {
    state.deer.push({
      x: random.range(200, WORLD_W - 200),
      y: random.range(200, WORLD_H - 200),
      dir: random.pick([-1, 1]),
      graze: random.range(0, 4),
      speed: random.range(14, 26),
    });
  }
}

export function updateWolves(state, dt, random) {
  const p = state.player;
  for (let i = state.wolves.length - 1; i >= 0; i -= 1) {
    const w = state.wolves[i];
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    const lit = nearestLightDistance(state, w.x, w.y);
    w.bite -= dt;
    w.lunge -= dt;
    if (w.hp <= 0) {
      state.wolves.splice(i, 1);
      state.inv.meat = (state.inv.meat || 0) + 1;
      state.score += 40;
      state.events |= 16;
      addFloat(state, w.x, w.y, '+1 meat', '#ffd27a');
      continue;
    }
    if (lit < TORCH_LIGHT && dist > 90) {
      // Light holds the pack back: it circles just outside the glow, close
      // enough to loom in the frame (v2: 110, was 150).
      const tx = p.x - (dx / dist) * 110;
      const ty = p.y - (dy / dist) * 110;
      moveToward(w, tx, ty, WOLF_SPEED * 0.55 * dt);
    } else if (dist > 64) {
      if (!chewWall(state, w, dt)) moveToward(w, p.x, p.y, WOLF_SPEED * dt);
    } else if (w.bite <= 0) {
      w.bite = 1.2;
      p.health -= 12;
      p.vx = (dx / dist) * -260;
      p.vy = (dy / dist) * -260;
      state.events |= 2;
      addFloat(state, p.x, p.y - 30, '-12', '#e5484d');
      if (p.health <= 0) {
        p.health = 0;
        state.gameOver = true;
        state.events |= 4;
      }
    }
    w.dir = dx >= 0 ? 1 : -1;
    if (!w.howled && dist < 420) {
      w.howled = true;
      if (state.audio) state.audio.howl();
    }
  }
  void random;
}

export function updateDeer(state, dt, random) {
  const p = state.player;
  for (const d of state.deer) {
    d.graze -= dt;
    const dist = Math.hypot(p.x - d.x, p.y - d.y);
    if (dist < 150) {
      d.x += ((d.x - p.x) / (dist || 1)) * 90 * dt;
      d.y += ((d.y - p.y) / (dist || 1)) * 90 * dt;
      d.dir = d.x >= p.x ? 1 : -1;
    } else if (d.graze <= 0) {
      d.x += d.dir * d.speed * dt;
      if (random.next() < dt * 0.2) d.dir *= -1;
      if (random.next() < dt * 0.1) d.graze = random.range(2, 5);
    }
    d.x = Math.max(40, Math.min(WORLD_W - 40, d.x));
    d.y = Math.max(40, Math.min(WORLD_H - 40, d.y));
  }
}

export function nearestLightDistance(state, x, y) {
  let best = Infinity;
  if (state.campfire.lit) best = Math.min(best, Math.hypot(x - state.campfire.x, y - state.campfire.y) - CAMPFIRE_LIGHT);
  for (const t of state.torches) best = Math.min(best, Math.hypot(x - t.x, y - t.y) - TORCH_LIGHT);
  if (state.player.hasTorch) best = Math.min(best, Math.hypot(x - state.player.x, y - state.player.y) - TORCH_LIGHT);
  return best;
}

function moveToward(w, tx, ty, step) {
  const dx = tx - w.x;
  const dy = ty - w.y;
  const dist = Math.hypot(dx, dy) || 1;
  const move = Math.min(step, dist);
  w.x += (dx / dist) * move;
  w.y += (dy / dist) * move;
}

/** A palisade wall in the wolf's way gets chewed, not walked through. */
function chewWall(state, w, dt) {
  for (let i = state.walls.length - 1; i >= 0; i -= 1) {
    const wall = state.walls[i];
    if (Math.hypot(wall.x - w.x, wall.y - w.y) < 48) {
      wall.hp -= 25 * dt;
      if (wall.hp <= 0) {
        state.walls.splice(i, 1);
        addFloat(state, wall.x, wall.y - 20, 'wall broken!', '#e5484d');
      }
      return true;
    }
  }
  return false;
}

function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, life: 1.2, color });
}
