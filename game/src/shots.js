// The screenshot scenes behind ?shot=cover|day|night|craft. Each one plays the
// real rules forward from a fresh world with a scripted autopilot — walk to a
// tree, chop it, craft a torch, build a wall — then freezes the clock at the
// scene's time of day, so the frame is what a short real game looks like and
// the same seed always gives the same frame.
import { STEP, GATHER_RANGE } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { spawnWolfPack } from './creatures.js';
import { isNight } from './daynight.js';

const SAMPLE = STEP;

/** Drive the player toward (x, y); gather when close to the target tree. */
function autopilotTo(state, tx, ty, gather) {
  const p = state.player;
  const dx = tx - p.x;
  const dy = ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 50) {
    return { dir: { x: 0, y: 0 }, actions: gather ? 4 : 0, craftKey: 0 };
  }
  return { dir: { x: dx / dist, y: dy / dist }, actions: 0, craftKey: 0 };
}

function nearestTree(state, wantResin) {
  let best = null;
  let bestDist = Infinity;
  for (const tree of state.trees) {
    if (tree.hp <= 0) continue;
    if (wantResin && !tree.hasResin) continue;
    const d = Math.hypot(tree.x - state.player.x, tree.y - state.player.y);
    if (d < bestDist) {
      bestDist = d;
      best = tree;
    }
  }
  return best;
}

function runSteps(world, count, inputFn) {
  for (let i = 0; i < count; i += 1) {
    world.step(STEP, inputFn(world.state), false);
    if (world.state.gameOver) break;
  }
}

/** Gather `wood` pieces of wood, preferring a resin tree when resin is needed. */
function gatherWood(world, wood, needResin) {
  const state = world.state;
  let guard = 0;
  while ((state.inv.wood || 0) < wood && guard < 6000) {
    guard += 1;
    const tree = nearestTree(state, needResin && (state.inv.resin || 0) < 1);
    if (!tree) break;
    world.step(STEP, autopilotTo(state, tree.x, tree.y, true), false);
    if (state.gameOver) break;
  }
}

function craftKeyStep(world, key) {
  world.state.craftOpen = true;
  world.step(STEP, { dir: { x: 0, y: 0 }, actions: 0, craftKey: key }, false);
  world.state.craftOpen = false;
}

function walkTo(world, tx, ty) {
  const state = world.state;
  let guard = 0;
  while (Math.hypot(tx - state.player.x, ty - state.player.y) > 40 && guard < 3000) {
    guard += 1;
    world.step(STEP, autopilotTo(state, tx, ty, false), false);
    if (state.gameOver) break;
  }
}

function setClock(state, timeOfDay) {
  state.time = timeOfDay * 180 + (state.day - 1) * 180;
  state.timeOfDay = timeOfDay;
}

function setCoverDressing(state) {
  // The hero frame's dressing is real game state: a wood pile by the fire,
  // berries in hand, two walls already built, and the pack closing in.
  state.inv.wood = 8;
  state.inv.stone = 5;
  state.inv.berry = 3;
  state.inv.resin = 1;
  state.inv.torch = 1;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any other name stages the title scene.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'day') {
    gatherWood(world, 3, false);
    setClock(state, 0.3);
    runSteps(world, 30, () => ({ dir: { x: 0, y: 0 }, actions: 0, craftKey: 0 }));
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'night') {
    gatherWood(world, 10, true);
    craftKeyStep(world, 1);
    craftKeyStep(world, 2);
    walkTo(world, state.campfire.x, state.campfire.y + 90);
    setClock(state, 0.8);
    spawnWolfPack(state, state.random, 3);
    runSteps(world, 360, () => ({ dir: { x: 0, y: 0 }, actions: 0, craftKey: 0 }));
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'craft') {
    gatherWood(world, 8, true);
    walkTo(world, state.campfire.x, state.campfire.y + 90);
    setClock(state, 0.5);
    state.craftOpen = true;
    runSteps(world, 30, () => ({ dir: { x: 0, y: 0 }, actions: 0, craftKey: 0 }));
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // Cover: dusk, torch lit, walls built by the fire, wood and berries
  // gathered, wolves near. Walls are crafted AFTER walking to the campfire,
  // so they stand in the frame beside it.
  gatherWood(world, 10, true);
  craftKeyStep(world, 1);
  walkTo(world, state.campfire.x - 40, state.campfire.y + 110);
  craftKeyStep(world, 2);
  walkTo(world, state.player.x + 70, state.player.y);
  craftKeyStep(world, 2);
  setClock(state, 0.52);
  setCoverDressing(state);
  spawnWolfPack(state, state.random, 2);
  runSteps(world, 300, () => ({ dir: { x: 0, y: 0 }, actions: 0, craftKey: 0 }));
  // v2: pin the pack to the frame's sides — one closing in from the right,
  // one from the lower left — so neither sits on the campfire or on a
  // tree's label, and the threat reads at a glance. A few steps let them
  // turn to face the player.
  if (state.wolves.length >= 2) {
    state.wolves[0].x = state.player.x + 200;
    state.wolves[0].y = state.player.y + 20;
    state.wolves[1].x = state.player.x - 210;
    state.wolves[1].y = state.player.y + 110;
  }
  runSteps(world, 6, () => ({ dir: { x: 0, y: 0 }, actions: 0, craftKey: 0 }));
  return { screen: SCREEN_PLAY, best: 0 };
}

export { SAMPLE, GATHER_RANGE, isNight, SCREEN_TITLE };
