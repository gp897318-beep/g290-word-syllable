// The screenshot scenes behind ?shot=start|play|play2|end. Each one plays the real rules
// forward from a fresh world, steered by a simple autopilot: catch the tiles the target
// word needs, in order, and build it — so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Catch every flying tile whose syllable the target word still needs, then build it. */
function autopilot(world) {
  const state = world.state;
  if (state.over) return;
  // Catch needed tiles, in the order the target word wants them.
  for (const part of state.target.parts) {
    const held = [...state.rack.map((t) => t.part), ...state.build.map((t) => t.part)];
    if (held.includes(part)) continue;
    const tile = state.tiles.find((t) => t.part === part);
    if (tile) world.catchTile(tile.id);
  }
  // Move the rack tiles into the build in target order, then submit.
  for (const part of state.target.parts) {
    const index = state.rack.findIndex((t) => t.part === part);
    if (index !== -1) world.addToBuild(index);
  }
  if (state.build.length === state.target.parts.length) world.submitBuild();
}

/** Play the world forward `seconds`, running the autopilot every `every` seconds. */
function playFor(world, seconds, every) {
  let since = 0;
  for (let t = 0; t < seconds; t += STEP) {
    since += STEP;
    if (since >= every) {
      since = 0;
      autopilot(world);
    }
    world.step(STEP);
    if (world.state.over) break;
  }
}

/**
 * Set `world` to the named scene (start, play, play2 or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'play2' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Early round: one word built, a second half-caught, wind about to shift.
    playFor(world, 12, 1.5);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'play2') {
    // Mid round after a wind shift: two words built, a golden tile in the rack.
    playFor(world, 34, 1.5);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // End: play the whole round out; the clock runs to zero.
  playFor(world, 120, 1.5);
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
