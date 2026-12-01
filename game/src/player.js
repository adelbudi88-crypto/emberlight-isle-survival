// The player: a castaway on Emberlight Isle. Walks with WASD or arrows, gathers
// with E, eats a berry with Q, thrusts the spear with Space. Gathering is the
// loop's first half: wood, stone, berries and resin are what crafting spends.
import { PLAYER_SPEED, PLAYER_RADIUS, GATHER_RANGE, WORLD_W, WORLD_H } from './config.js';

export function createPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, dir: { x: 1, y: 0 },
    health: 100, hunger: 100, anim: 0, moving: false,
    hasTorch: false, hasSpear: false, thrust: 0, gatherAnim: 0,
  };
}

export function movePlayer(state, dt, dir) {
  const p = state.player;
  p.vx *= 0.8;
  p.vy *= 0.8;
  p.x += dir.x * PLAYER_SPEED * dt + p.vx * dt;
  p.y += dir.y * PLAYER_SPEED * dt + p.vy * dt;
  p.x = Math.max(PLAYER_RADIUS, Math.min(WORLD_W - PLAYER_RADIUS, p.x));
  p.y = Math.max(PLAYER_RADIUS, Math.min(WORLD_H - PLAYER_RADIUS, p.y));
  p.moving = dir.x !== 0 || dir.y !== 0;
  if (p.moving) {
    p.dir = dir;
    p.anim += dt * 10;
  }
  if (p.thrust > 0) p.thrust -= dt;
  if (p.gatherAnim > 0) p.gatherAnim -= dt;
}

export function nearestGatherable(state) {
  const p = state.player;
  let best = null;
  let bestDist = GATHER_RANGE + 40;
  function consider(list, kind) {
    for (const item of list) {
      if (item.hp <= 0 || (kind === 'bush' && item.berries <= 0)) continue;
      const d = Math.hypot(item.x - p.x, item.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = { kind, item };
      }
    }
  }
  consider(state.trees, 'tree');
  consider(state.bushes, 'bush');
  consider(state.stones, 'stone');
  return best;
}

export function gather(state) {
  const target = nearestGatherable(state);
  if (!target) return false;
  const p = state.player;
  p.gatherAnim = 0.35;
  const { kind, item } = target;
  if (kind === 'tree') {
    item.hp -= 1;
    state.inv.wood = (state.inv.wood || 0) + 1;
    if (item.hasResin) {
      item.hasResin = false;
      state.inv.resin = (state.inv.resin || 0) + 1;
      addFloat(state, item.x, item.y - 40, '+1 wood  +1 resin', '#ffd27a');
    } else {
      addFloat(state, item.x, item.y - 40, '+1 wood', '#ffd27a');
    }
    state.score += 5;
    if (item.hp <= 0) state.score += 5;
  } else if (kind === 'bush') {
    item.berries -= 1;
    state.inv.berry = (state.inv.berry || 0) + 1;
    addFloat(state, item.x, item.y - 30, '+1 berry', '#e5484d');
    state.score += 5;
  } else {
    item.hp -= 1;
    state.inv.stone = (state.inv.stone || 0) + 1;
    addFloat(state, item.x, item.y - 30, '+1 stone', '#cfd6dd');
    state.score += 5;
  }
  state.events |= 1;
  if (state.audio) state.audio.chop();
  return true;
}

export function thrustSpear(state) {
  const p = state.player;
  if (!p.hasSpear || p.thrust > 0) return false;
  p.thrust = 0.35;
  let hitAny = false;
  for (const w of state.wolves) {
    const dx = w.x - p.x;
    const dy = w.y - p.y;
    const dist = Math.hypot(dx, dy);
    const facing = dx * p.dir.x + dy * p.dir.y;
    if (dist < 110 && facing > 0) {
      w.hp -= 34;
      w.x += (dx / (dist || 1)) * 70;
      w.y += (dy / (dist || 1)) * 70;
      hitAny = true;
    }
  }
  for (const b of state.bears) {
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const dist = Math.hypot(dx, dy);
    const facing = dx * p.dir.x + dy * p.dir.y;
    if (dist < 130 && facing > 0) {
      b.hp -= 34;
      b.x += (dx / (dist || 1)) * 40;
      b.y += (dy / (dist || 1)) * 40;
      hitAny = true;
    }
  }
  return hitAny;
}

export function drainHunger(state, dt, night) {
  const p = state.player;
  p.hunger -= dt * (night ? 0.5 : 0.33);
  if (p.hunger <= 0) {
    p.hunger = 0;
    p.health -= dt * 1;
    if (p.health <= 0) {
      p.health = 0;
      state.gameOver = true;
      state.events |= 4;
    }
  }
}

function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, life: 1.2, color });
}
