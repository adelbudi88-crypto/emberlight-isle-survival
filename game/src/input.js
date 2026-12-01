// Keyboard and mouse input: WASD/arrows to move, E to gather, Q to eat the
// best food on hand, 1/2/3/4/5 to craft, C to open the craft menu, R to use
// a bandage, Space to thrust the spear or confirm, P to pause. Mouse clicks
// land on the craft menu's buttons.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_GATHER = 4;
export const ACTION_EAT = 8;
export const ACTION_THRUST = 16;
export const ACTION_CRAFT_MENU = 32;
export const ACTION_HEAL = 64;

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let actions = 0;
  let click = null;
  function keyOf(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }
  function onKeyDown(event) {
    const key = keyOf(event);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) event.preventDefault();
    if (!keys.has(key)) pressed.add(key);
    keys.add(key);
  }
  function onKeyUp(event) {
    keys.delete(keyOf(event));
  }
  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    click = { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) };
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);
  function direction() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) x += 1;
    if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('s') || keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  }
  function takeActions() {
    actions = 0;
    if (pressed.has(' ') || pressed.has('Enter')) actions |= ACTION_CONFIRM | ACTION_THRUST;
    if (pressed.has('p') || pressed.has('Escape')) actions |= ACTION_PAUSE;
    if (pressed.has('e')) actions |= ACTION_GATHER;
    if (pressed.has('q')) actions |= ACTION_EAT;
    if (pressed.has('c')) actions |= ACTION_CRAFT_MENU;
    if (pressed.has('r')) actions |= ACTION_HEAL;
    pressed.clear();
    return actions;
  }
  function takeCraftKey() {
    if (pressed.has('1')) return 1;
    if (pressed.has('2')) return 2;
    if (pressed.has('3')) return 3;
    if (pressed.has('4')) return 4;
    if (pressed.has('5')) return 5;
    return 0;
  }
  function takeClick() {
    const taken = click;
    click = null;
    return taken;
  }
  function snapshot() {
    // One frame's input, taken in the right order: the craft key is read
    // before takeActions clears the pressed set.
    const craftKey = takeCraftKey();
    return { dir: direction(), actions: takeActions(), craftKey };
  }
  function clearPressed() {
    pressed.clear();
  }
  return { direction, takeActions, takeCraftKey, takeClick, clearPressed, snapshot };
}
