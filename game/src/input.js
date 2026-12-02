// Keyboard and pointer input. One-shot presses (start, pause, submit, take back, clear)
// are queued as bit flags and taken once by the loop, so a press between two frames is
// never lost and never counted twice. Pointer clicks are queued with their canvas
// coordinates so the loop can test them against the renderer's hit boxes.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SUBMIT = 4;
export const ACTION_TAKEBACK = 8;
export const ACTION_CLEAR = 16;

const CONFIRM = new Set(['Space']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SUBMIT = new Set(['Enter']);
const TAKEBACK = new Set(['Backspace']);
const CLEAR = new Set(['KeyC']);

export function createInput(target) {
  let actions = 0;
  const clicks = [];

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (SUBMIT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SUBMIT;
    } else if (TAKEBACK.has(event.code)) {
      if (!event.repeat) actions |= ACTION_TAKEBACK;
    } else if (CLEAR.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CLEAR;
    } else return;
    event.preventDefault();
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    clicks.push({ x: event.clientX - rect.left, y: event.clientY - rect.top });
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The clicks since the last call, in canvas CSS pixels. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
