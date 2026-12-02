// The game's rules and state, with no drawing and no browser in it: syllable tiles blown
// across the sky by a shifting wind, the rack of caught tiles, the word being built, the
// storm meter that scatters the rack when it fills, score and combo. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react without the
// world knowing about screens or sound.
import { FIELD, POINTS_PER_LETTER, RACK_MAX, ROUND_SECONDS, STORM_FILL_PER_SECOND, TILE_COUNT, TILE_DRIFT, WIND_SHIFT_SECONDS } from './config.js';
import { DECOYS, GOLDEN_PARTS, TARGETS } from './words.js';

export const EVENT_CATCH = 1;
export const EVENT_BUILD = 2;
export const EVENT_GUST = 4;
export const EVENT_WIND = 8;
export const EVENT_OVER = 16;

const WIND_NAMES = ['NORTHERLY', 'EASTERLY', 'SOUTHERLY', 'WESTERLY', 'NOR’EASTER', 'SOU’WESTER'];
const SKY_TOP = 76;
const SKY_BOTTOM = 520;

function windVector(angle, speed) {
  return { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed * 0.4 };
}

export function createWorld(random) {
  const state = {
    tiles: [],
    rack: [],
    build: [],
    targetIndex: 0,
    target: TARGETS[0],
    builtWords: [],
    score: 0,
    combo: 0,
    bestCombo: 0,
    timeLeft: ROUND_SECONDS,
    elapsed: 0,
    windAngle: -0.4,
    windSpeed: 60,
    windName: 'NORTHERLY',
    windTimer: WIND_SHIFT_SECONDS,
    storm: 0,
    caught: 0,
    goldenCaught: 0,
    lost: 0,
    wordsBuilt: 0,
    over: false,
    moment: '',
    momentTime: 0,
    lastWord: '',
    lastPoints: 0,
  };
  let nextTileId = 1;

  function neededParts() {
    const held = [...state.rack.map((t) => t.part), ...state.build.map((t) => t.part)];
    return state.target.parts.filter((p) => !held.includes(p));
  }

  function spawnTile() {
    const needed = neededParts();
    let part;
    let golden = false;
    if (needed.length > 0 && random() < 0.35) {
      part = needed[Math.floor(random() * needed.length)];
    } else if (random() < 0.3) {
      part = DECOYS[Math.floor(random() * DECOYS.length)];
    } else if (needed.length > 0) {
      part = needed[Math.floor(random() * needed.length)];
    } else {
      part = DECOYS[Math.floor(random() * DECOYS.length)];
    }
    golden = GOLDEN_PARTS.includes(part) && random() < 0.35;
    const fromLeft = random() < 0.5;
    state.tiles.push({
      id: nextTileId,
      part,
      golden,
      x: fromLeft ? -60 : 260 + random() * 760,
      y: SKY_TOP + 20 + random() * (SKY_BOTTOM - SKY_TOP - 70),
      vx: 0,
      vy: (random() - 0.5) * 20,
    });
    nextTileId += 1;
  }

  function reset() {
    state.tiles = [];
    state.rack = [];
    state.build = [];
    state.targetIndex = 0;
    state.target = TARGETS[0];
    state.builtWords = [];
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.timeLeft = ROUND_SECONDS;
    state.elapsed = 0;
    state.windAngle = -0.4;
    state.windSpeed = 60;
    state.windName = 'NORTHERLY';
    state.windTimer = WIND_SHIFT_SECONDS;
    state.storm = 0;
    state.caught = 0;
    state.goldenCaught = 0;
    state.lost = 0;
    state.wordsBuilt = 0;
    state.over = false;
    state.moment = 'CATCH THE SYLLABLES — BUILD THE WORD!';
    state.momentTime = 3;
    state.lastWord = '';
    state.lastPoints = 0;
    nextTileId = 1;
    for (let i = 0; i < TILE_COUNT; i += 1) spawnTile();
  }

  /** Catch a flying tile into the rack; returns false when the rack is full. */
  function catchTile(id) {
    const index = state.tiles.findIndex((t) => t.id === id);
    if (index === -1 || state.rack.length >= RACK_MAX || state.over) return false;
    const tile = state.tiles[index];
    state.tiles.splice(index, 1);
    state.rack.push({ part: tile.part, golden: tile.golden });
    state.caught += 1;
    if (tile.golden) {
      state.goldenCaught += 1;
      state.moment = `GOLDEN ${tile.part}! That word pays double.`;
      state.momentTime = 2.2;
    }
    spawnTile();
    return true;
  }

  /** Move a rack tile into the word being built. */
  function addToBuild(rackIndex) {
    if (rackIndex < 0 || rackIndex >= state.rack.length || state.over) return false;
    state.build.push(state.rack[rackIndex]);
    state.rack.splice(rackIndex, 1);
    return true;
  }

  /** Take the last tile of the built word back into the rack. */
  function takeBack() {
    if (state.build.length === 0 || state.rack.length >= RACK_MAX) return false;
    state.rack.push(state.build.pop());
    return true;
  }

  /** Clear the built word back into the rack. */
  function clearBuild() {
    while (state.build.length > 0 && state.rack.length < RACK_MAX) state.rack.push(state.build.pop());
    return true;
  }

  /** Submit the built word: true when it is the target word. */
  function submitBuild() {
    if (state.over) return false;
    const built = state.build.map((t) => t.part).join('');
    const golden = state.build.some((t) => t.golden);
    state.build = [];
    if (built === state.target.word) {
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      // Ten points a letter, plus a combo bonus that caps at x4 — long streaks pay,
      // but no single word should be worth a whole round on its own.
      const mult = Math.min(state.combo, 4);
      let points = built.length * POINTS_PER_LETTER + (mult - 1) * 20;
      if (golden) points *= 2;
      state.score += points;
      state.wordsBuilt += 1;
      state.lastWord = built;
      state.lastPoints = points;
      state.builtWords.push(built);
      state.moment = `${built}! +${points}${golden ? ' — GOLDEN x2!' : ''}  ·  COMBO x${state.combo}`;
      state.momentTime = 2.5;
      state.targetIndex = (state.targetIndex + 1) % TARGETS.length;
      state.target = TARGETS[state.targetIndex];
      return true;
    }
    state.combo = 0;
    state.moment = built ? `"${built}" is not ${state.target.word} — combo lost.` : 'Build the word first!';
    state.momentTime = 2;
    return false;
  }

  function shiftWind() {
    state.windAngle = (random() * Math.PI * 2);
    state.windSpeed = 40 + random() * 90;
    state.windName = WIND_NAMES[Math.floor(random() * WIND_NAMES.length)];
    state.windTimer = WIND_SHIFT_SECONDS;
    state.moment = `WIND SHIFT! ${state.windName} at ${Math.round(state.windSpeed)} — tiles veer.`;
    state.momentTime = 2.5;
  }

  function gust() {
    state.storm = 30;
    const scattered = state.rack.length;
    state.rack = [];
    state.moment = `GUST! The storm scattered ${scattered} caught tile${scattered === 1 ? '' : 's'}!`;
    state.momentTime = 2.5;
    for (let i = 0; i < Math.min(scattered, 3); i += 1) spawnTile();
  }

  /** One fixed step: the clock runs, the wind blows the tiles, the storm fills. */
  function step(dt) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.momentTime > 0) state.momentTime -= dt;
    state.windTimer -= dt;
    if (state.windTimer <= 0) {
      shiftWind();
      events |= EVENT_WIND;
    }
    state.storm = Math.min(100, state.storm + STORM_FILL_PER_SECOND * dt);
    if (state.storm >= 100) {
      gust();
      events |= EVENT_GUST;
    }
    const wind = windVector(state.windAngle, state.windSpeed);
    for (let i = state.tiles.length - 1; i >= 0; i -= 1) {
      const tile = state.tiles[i];
      tile.x += (wind.x + TILE_DRIFT * Math.sin(state.elapsed + tile.id)) * dt;
      tile.y += (wind.y + tile.vy) * dt;
      if (tile.y < SKY_TOP) tile.y = SKY_TOP;
      if (tile.y > SKY_BOTTOM) tile.y = SKY_BOTTOM;
      if (tile.x > FIELD.width + 70 || tile.x < -140) {
        state.tiles.splice(i, 1);
        state.lost += 1;
        spawnTile();
      }
    }
    if (state.timeLeft <= 0) {
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, catchTile, addToBuild, takeBack, clearBuild, submitBuild };
}
