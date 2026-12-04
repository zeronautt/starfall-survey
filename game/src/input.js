// Starfall Survey: keyboard input. Arrows or WASD to fly, P to pause,
// R to restart once the survey is done, M to mute the beeps.

export function createInput() {
  const keys = new Set();
  const pressed = new Set();

  function keyName(e) {
    return e.key.toLowerCase();
  }

  function onDown(e) {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(k);
    keys.add(k);
  }

  function onUp(e) {
    keys.delete(keyName(e));
  }

  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', () => keys.clear());

  return {
    get up() { return keys.has('arrowup') || keys.has('w'); },
    get down() { return keys.has('arrowdown') || keys.has('s'); },
    get left() { return keys.has('arrowleft') || keys.has('a'); },
    get right() { return keys.has('arrowright') || keys.has('d'); },
    // True once for the frame the key went down, then clears.
    wasPressed(name) {
      if (pressed.has(name)) {
        pressed.delete(name);
        return true;
      }
      return false;
    },
    consumeAll() {
      pressed.clear();
    },
  };
}
