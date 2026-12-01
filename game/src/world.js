// The world: Emberlight Isle, a volcanic island dealt from one seed. Trees,
// berry bushes, stones and resin trees are scattered by the seeded random, so
// the same seed always deals the same island. One step advances the day, the
// player, the wolves and the deer, and returns the events the frame announces.
import { WORLD_W, WORLD_H, STEP, DAY_LENGTH } from './config.js';
import { createPlayer, movePlayer, gather, thrustSpear, drainHunger } from './player.js';
import { spawnWolfPack, spawnDeer, updateWolves, updateDeer } from './creatures.js';
import { spawnBear, updateBears } from './boss.js';
import { advanceDayNight, isNight, isDusk } from './daynight.js';
import { craftRecipe, eatFood, healWound } from './craft.js';
import { checkWin } from './quests.js';

export function createWorld(random) {
  const state = {
    // v2 fix (found by the live keypress play-test): timeOfDay is DERIVED
    // from time by advanceDayNight, so time must start at 0.32 of a day.
    // v1 set time: 0 with timeOfDay: 0.32, and the first step overwrote the
    // clock to ~0.00 — which isNight() counts as NIGHT — so every run
    // opened with 2 wolves hunting for ~11 s while the HUD said "Dawn".
    random, time: 0.32 * DAY_LENGTH, timeOfDay: 0.32, day: 1, score: 0, events: 0,
    player: createPlayer(WORLD_W / 2, WORLD_H / 2 + 120),
    inv: { wood: 0, stone: 0, berry: 0, resin: 0, torch: 0, spear: 0, meat: 0, cooked: 0, bandage: 0 },
    trees: [], bushes: [], stones: [], ponds: [], wolves: [], deer: [], walls: [], bears: [],
    campfire: { x: WORLD_W / 2, y: WORLD_H / 2, lit: true, fuel: 100 },
    torches: [], particles: [], floats: [],
    gameOver: false, won: false, message: '', messageTime: 0, craftOpen: false,
    wasNight: false, duskWarned: false, audio: null, nightSpawned: 0, bearSpawned: 0,
  };
  dealIsland(state, random);
  return { state, reset, step };

  function dealIsland(s, rnd) {
    s.trees = [];
    s.bushes = [];
    s.stones = [];
    for (let i = 0; i < 42; i += 1) {
      s.trees.push({ x: rnd.range(120, WORLD_W - 120), y: rnd.range(120, WORLD_H - 120), hp: 3, hasResin: rnd.next() < 0.35, size: rnd.range(0.85, 1.2) });
    }
    // Palm trees on the beach ring: the lagoon biome's second tree, so the
    // shore reads as a shore and not just a green field.
    for (let i = 0; i < 8; i += 1) {
      const edge = rnd.pick(['top', 'bottom', 'left', 'right']);
      let x = rnd.range(200, WORLD_W - 200);
      let y = rnd.range(200, WORLD_H - 200);
      if (edge === 'top') y = rnd.range(80, 150);
      else if (edge === 'bottom') y = rnd.range(WORLD_H - 150, WORLD_H - 80);
      else if (edge === 'left') x = rnd.range(80, 150);
      else x = rnd.range(WORLD_W - 150, WORLD_W - 80);
      s.trees.push({ x, y, hp: 3, hasResin: false, size: rnd.range(0.9, 1.1), palm: true });
    }
    for (let i = 0; i < 20; i += 1) {
      s.bushes.push({ x: rnd.range(120, WORLD_W - 120), y: rnd.range(120, WORLD_H - 120), berries: 3 });
    }
    for (let i = 0; i < 26; i += 1) {
      s.stones.push({ x: rnd.range(120, WORLD_W - 120), y: rnd.range(120, WORLD_H - 120), hp: 2 });
    }
    // Lagoon ponds inside the grass: teal water the cover can show, so the
    // lagoon theme reads even where the camera never reaches the shore.
    s.ponds = [];
    for (let i = 0; i < 4; i += 1) {
      let px = rnd.range(300, WORLD_W - 300);
      let py = rnd.range(300, WORLD_H - 300);
      if (Math.hypot(px - WORLD_W / 2, py - WORLD_H / 2) < 320) {
        px = WORLD_W / 2 + 420;
        py = WORLD_H / 2 + 260;
      }
      s.ponds.push({ x: px, y: py, rx: rnd.range(90, 150), ry: rnd.range(55, 85) });
    }
    spawnDeer(s, rnd, 5);
  }

  function reset() {
    // Same clock fix as createWorld: time must start at 0.32 of a day so
    // the derived timeOfDay is the intended dawn, not the night window.
    state.time = 0.32 * DAY_LENGTH;
    state.timeOfDay = 0.32;
    state.day = 1;
    state.score = 0;
    state.events = 0;
    state.player = createPlayer(WORLD_W / 2, WORLD_H / 2 + 120);
    state.inv = { wood: 0, stone: 0, berry: 0, resin: 0, torch: 0, spear: 0, meat: 0, cooked: 0, bandage: 0 };
    state.wolves = [];
    state.bears = [];
    state.walls = [];
    state.torches = [];
    state.particles = [];
    state.floats = [];
    state.gameOver = false;
    state.won = false;
    state.message = '';
    state.messageTime = 0;
    state.craftOpen = false;
    state.wasNight = false;
    state.duskWarned = false;
    state.nightSpawned = 0;
    state.bearSpawned = 0;
    dealIsland(state, random);
  }

  function step(dt, input, isTitle) {
    state.events = 0;
    if (state.gameOver) return state.events;
    advanceDayNight(state, dt, random);
    const night = isNight(state);
    if (night && state.nightSpawned < state.day) {
      state.nightSpawned = state.day;
      spawnWolfPack(state, random, 2 + Math.min(2, state.day - 1));
    }
    if (night && state.day >= 3 && state.bearSpawned < state.day) {
      // The boss arrives from night 3 on: one bear a night, never two.
      state.bearSpawned = state.day;
      spawnBear(state, random);
      state.message = 'A bear lumbers out of the dark — it fears no torch!';
      state.messageTime = 4;
    }
    if (!night && !isDusk(state) && (state.wolves.length > 0 || state.bears.length > 0)) {
      // The pack — and the bear — retreat at dawn: they hunt only from dusk to night.
      state.wolves = [];
      state.bears = [];
    }
    if (checkWin(state)) {
      state.won = true;
      state.gameOver = true;
      state.score += 500;
      state.events |= 4;
      return state.events;
    }
    if (!isTitle) {
      movePlayer(state, dt, input.dir);
      if (input.actions & 4) gather(state);
      if (input.actions & 8) {
        if (eatFood(state)) {
          state.events |= 1;
          if (state.audio) state.audio.eat();
        }
      }
      if (input.actions & 16) thrustSpear(state);
      if (input.actions & 32) state.craftOpen = !state.craftOpen;
      if (input.actions & 64) {
        if (healWound(state)) {
          state.events |= 1;
          if (state.audio) state.audio.eat();
        }
      }
      const craftKey = input.craftKey || 0;
      if (craftKey > 0 && state.craftOpen) {
        if (craftRecipe(state, craftKey)) {
          state.events |= 8;
          if (state.audio) state.audio.craft();
        }
      }
      drainHunger(state, dt, night);
    }
    updateWolves(state, dt, random);
    updateBears(state, dt);
    updateDeer(state, dt, random);
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      const f = state.floats[i];
      f.y -= 26 * dt;
      f.life -= dt;
      if (f.life <= 0) state.floats.splice(i, 1);
    }
    if (state.messageTime > 0) state.messageTime -= dt;
    return state.events;
  }
}

export { STEP };
