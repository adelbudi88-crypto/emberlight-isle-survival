// Emberlight Isle — shared tuning: view, world, day length, costs, palette.
// One place holds every number the other modules read, so a balance change is one edit.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2400;
export const WORLD_H = 1600;
export const STEP = 1 / 60;
export const DAY_LENGTH = 180;
export const PLAYER_SPEED = 240;
export const PLAYER_RADIUS = 20;
export const GATHER_RANGE = 64;
export const WOLF_SPEED = 150;
export const TORCH_LIGHT = 230;
export const CAMPFIRE_LIGHT = 300;
export const COST_TORCH = { wood: 2, resin: 1 };
export const COST_WALL = { wood: 4 };
export const COST_SPEAR = { wood: 2, stone: 1 };
export const EVENT_PICKUP = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_CRAFT = 8;
export const EVENT_WOLF_DOWN = 16;
export const BEST_KEY = 'emberlight-isle-best';
export const PALETTE = {
  skyDayTop: '#7ec8e3',
  skyDayBottom: '#cfeeda',
  skyDuskTop: '#3d2766',
  skyDuskBottom: '#ff7a3d',
  skyNightTop: '#060a24',
  skyNightBottom: '#16204d',
  grass: '#35805e',
  grassLight: '#47966c',
  sand: '#d9b380',
  water: '#1d5f7a',
  wood: '#8a5a2b',
  leaf: '#2f7a3d',
  berry: '#e5484d',
  stone: '#9aa3ad',
  hudBg: 'rgba(12, 16, 28, 0.78)',
  hudText: '#ffe9c4',
  hudAccent: '#ffb347',
  health: '#e5484d',
  hunger: '#ffb347',
};
