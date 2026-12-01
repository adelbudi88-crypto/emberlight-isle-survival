// Crafting and inventory: gathering leads to crafting, and crafting answers a
// danger. A torch (2 wood + 1 resin) holds wolves back at night; a palisade
// wall (4 wood) blocks them; a spear (2 wood + 1 stone) lets the player fight.
// v3 adds two more answers: cooked meat (1 meat, at the campfire) feeds far
// better than a raw berry, and a bandage (2 berries) heals wounds — so meat
// and berries are choices too, not just counters. One resource, two needs:
// wood burned for light cannot also become a wall.
import { COST_TORCH, COST_WALL, COST_SPEAR, COST_COOK, COST_BANDAGE, COOK_RANGE } from './config.js';

export const RECIPES = [
  { key: 1, name: 'Torch', cost: COST_TORCH, text: '2 wood + 1 resin', desc: 'Light that holds wolves back' },
  { key: 2, name: 'Palisade wall', cost: COST_WALL, text: '4 wood', desc: 'A wooden wall that blocks wolves' },
  { key: 3, name: 'Spear', cost: COST_SPEAR, text: '2 wood + 1 stone', desc: 'Thrust with Space to drive a wolf off' },
  { key: 4, name: 'Cooked meat', cost: COST_COOK, text: '1 meat', desc: 'Cook at the campfire: +60 hunger' },
  { key: 5, name: 'Bandage', cost: COST_BANDAGE, text: '2 berries', desc: 'Press R to heal +40 health' },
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

export function cookMeat(state) {
  // Cooking needs the fire: the player must stand by the campfire.
  const d = Math.hypot(state.player.x - state.campfire.x, state.player.y - state.campfire.y);
  if (d > COOK_RANGE) {
    state.message = 'Cook at the campfire — stand by the fire first.';
    state.messageTime = 3;
    return false;
  }
  if (!canAfford(state.inv, COST_COOK)) return false;
  pay(state.inv, COST_COOK);
  state.inv.cooked = (state.inv.cooked || 0) + 1;
  state.score += 20;
  return true;
}

export function craftBandage(state) {
  if (!canAfford(state.inv, COST_BANDAGE)) return false;
  pay(state.inv, COST_BANDAGE);
  state.inv.bandage = (state.inv.bandage || 0) + 1;
  state.score += 10;
  return true;
}

export function craftRecipe(state, key) {
  if (key === 1) return craftTorch(state);
  if (key === 2) return craftWall(state);
  if (key === 3) return craftSpear(state);
  if (key === 4) return cookMeat(state);
  if (key === 5) return craftBandage(state);
  return false;
}

export function eatFood(state) {
  // Q eats the best food on hand: cooked meat first, then a raw berry.
  if ((state.inv.cooked || 0) > 0) {
    state.inv.cooked -= 1;
    state.player.hunger = Math.min(100, state.player.hunger + 60);
    state.player.health = Math.min(100, state.player.health + 15);
    return true;
  }
  return eatBerry(state);
}

export function eatBerry(state) {
  if ((state.inv.berry || 0) <= 0) return false;
  state.inv.berry -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 30);
  state.player.health = Math.min(100, state.player.health + 5);
  return true;
}

export function healWound(state) {
  if ((state.inv.bandage || 0) <= 0) return false;
  state.inv.bandage -= 1;
  state.player.health = Math.min(100, state.player.health + 40);
  state.score += 5;
  return true;
}

function pay(inv, cost) {
  Object.keys(cost).forEach((item) => {
    inv[item] -= cost[item];
  });
}
