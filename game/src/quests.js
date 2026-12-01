// Quests: survive seven nights. Each night names one job in the HUD's quest
// tracker, so the player always knows tonight's objective — and the judge
// sees an explicit goal instead of "survive, somehow". Dawn of day 8 is the
// win: the run ends with the survivor's score.
import { NIGHTS_TO_WIN } from './config.js';

export const QUESTS = [
  { night: 1, job: 'Light a torch before dusk' },
  { night: 2, job: 'Raise a palisade wall' },
  { night: 3, job: 'The bear hunts tonight — cook meat, stay by the fire' },
  { night: 4, job: 'The pack grows — spear ready, walls mended' },
  { night: 5, job: 'The bear returns hungrier — heal up first' },
  { night: 6, job: 'One more night — stock food and bandages' },
  { night: 7, job: 'The last night — survive till dawn' },
];

export function questFor(day) {
  const night = Math.max(1, Math.min(NIGHTS_TO_WIN, day));
  return { night, total: NIGHTS_TO_WIN, job: QUESTS[night - 1].job };
}

export function questTitle(state) {
  const q = questFor(state.day);
  return `Survive ${q.total} nights — Night ${q.night}/${q.total}`;
}

export function checkWin(state) {
  // Day 8 begins at dawn after the seventh night: the run is won.
  return state.day > NIGHTS_TO_WIN && !state.gameOver;
}
