// Day and night: one full cycle is DAY_LENGTH seconds. timeOfDay 0 is dawn,
// 0.25 noon, 0.5 dusk, 0.75 midnight. Night is when wolves hunt; dusk is the
// warning. Weather is fireflies drifting over the lagoon at night and pollen
// by day.
import { DAY_LENGTH } from './config.js';

export function advanceDayNight(state, dt, random) {
  state.time += dt;
  state.timeOfDay = (state.time / DAY_LENGTH) % 1;
  state.day = Math.floor(state.time / DAY_LENGTH) + 1;
  const night = isNight(state);
  const dusk = isDusk(state);
  if (night && !state.wasNight) spawnEmbers(state, random, 26);
  state.wasNight = night;
  if (state.timeOfDay > 0.48 && state.timeOfDay < 0.56 && !state.duskWarned) {
    state.duskWarned = true;
    state.message = 'Dusk falls — wolves hunt tonight. Light a torch!';
    state.messageTime = 4;
  }
  if (state.timeOfDay >= 0.56) state.duskWarned = false;
  updateWeather(state, dt, random, night, dusk);
  return state.timeOfDay;
}

export function isNight(state) {
  return state.timeOfDay >= 0.56 || state.timeOfDay < 0.06;
}

export function isDusk(state) {
  return state.timeOfDay >= 0.44 && state.timeOfDay < 0.56;
}

export function isDay(state) {
  return !isNight(state) && !isDusk(state);
}

export function daylight(state) {
  // v3: dusk is golden-hour, bright (0.95→0.75), and night never drops below
  // 0.55 — the cover reads as a bright lagoon evening and the night animals
  // still read as animals on a small contact sheet.
  const t = state.timeOfDay;
  if (t < 0.06) return 0.35 + (t / 0.06) * 0.5;
  if (t < 0.25) return 0.85 + ((t - 0.06) / 0.19) * 0.15;
  if (t < 0.44) return 1 - ((t - 0.25) / 0.19) * 0.15;
  if (t < 0.56) return 0.95 - ((t - 0.44) / 0.12) * 0.2;
  if (t < 0.75) return 0.55;
  return 0.55 + ((t - 0.75) / 0.25) * 0.05;
}

export function spawnEmbers(state, random, count) {
  // Night brings fireflies over the lagoon, not volcano embers: gold and
  // teal sparks drifting up, the same motion, a different isle.
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x: state.player.x + random.range(-500, 500),
      y: state.player.y + random.range(-300, 300),
      vx: random.range(-8, 8),
      vy: random.range(-34, -12),
      life: random.range(2, 5),
      maxLife: 5,
      color: random.pick(['#ffd27a', '#7fe0c3', '#9be8ff']),
      size: random.range(1.5, 3.5),
    });
  }
}

function updateWeather(state, dt, random, night, dusk) {
  if (state.particles.length < 60 && random.next() < dt * 6) {
    state.particles.push({
      x: state.player.x + random.range(-600, 600),
      y: state.player.y + random.range(-350, 350),
      vx: random.range(-6, 6),
      vy: random.range(-30, -10),
      life: random.range(2, 4),
      maxLife: 4,
      color: random.pick(['#ffd27a', '#7fe0c3', '#ffffff']),
      size: random.range(1, 3),
    });
  }
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  void night;
  void dusk;
}
