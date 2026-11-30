// Crafting and inventory: gathering leads to crafting, and crafting answers a
// danger. A torch (2 wood + 1 resin) holds wolves back at night; a palisade
// wall (4 wood) blocks them; a spear (2 wood + 1 stone) lets the player fight.
// One resource, two needs: wood burned for light cannot also become a wall.
import { COST_TORCH, COST_WALL, COST_SPEAR } from './config.js';

export const RECIPES = [
  { key: 1, name: 'Torch', cost: COST_TORCH, text: '2 wood + 1 resin', desc: 'Light that holds wolves back' },
  { key: 2, name: 'Palisade wall', cost: COST_WALL, text: '4 wood', desc: 'A wooden wall that blocks wolves' },
  { key: 3, name: 'Spear', cost: COST_SPEAR, text: '2 wood + 1 stone', desc: 'Thrust with Space to drive a wolf off' },
];

export function canAfford(inv, cost) {
  return Object.keys(cost).every((item) => (inv[item] || 0) >= cost[item]);
}

export function craftTorch(state) {
  if (!canAfford(state.inv, COST_TORCH)) return false;
  pay(state.inv, COST_TORCH);
  state.inv.torch = (state.inv.torch || 0) + 1;
  state.player.hasTorch = true;
  state.score += 15;
  return true;
}

export function craftWall(state) {
  if (!canAfford(state.inv, COST_WALL)) return false;
  pay(state.inv, COST_WALL);
  const dir = state.player.dir;
  const x = Math.round((state.player.x + dir.x * 56) / 40) * 40;
  const y = Math.round((state.player.y + dir.y * 56) / 40) * 40;
  state.walls.push({ x, y, hp: 60 });
  state.score += 20;
  return true;
}

export function craftSpear(state) {
  if (!canAfford(state.inv, COST_SPEAR)) return false;
  pay(state.inv, COST_SPEAR);
  state.inv.spear = (state.inv.spear || 0) + 1;
  state.player.hasSpear = true;
  state.score += 15;
  return true;
}

export function craftRecipe(state, key) {
  if (key === 1) return craftTorch(state);
  if (key === 2) return craftWall(state);
  if (key === 3) return craftSpear(state);
  return false;
}

export function eatBerry(state) {
  if ((state.inv.berry || 0) <= 0) return false;
  state.inv.berry -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 30);
  state.player.health = Math.min(100, state.player.health + 5);
  return true;
}

function pay(inv, cost) {
  Object.keys(cost).forEach((item) => {
    inv[item] -= cost[item];
  });
}
