// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat rectangles and canvas text for the HUD and the panels. The cover frame must
// explain the whole game at a glance, so every panel is dense: the target word and its
// clue, the wind gauge with its next shift, the storm meter, the word list, the caught
// rack, the word being built, and the controls — on every gameplay frame.
import { FIELD, FONT, PALETTE } from './config.js';
import { TARGETS } from './words.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const W = FIELD.width;
const H = FIELD.height;
const SKY = { x: 252, y: 76, w: 1012, h: 444 };

export function tileSize(part) {
  return { w: 26 + part.length * 17, h: 46 };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let lastBoxes = { tiles: [], rack: [], buildBtn: null, clearBtn: null };

  function fit() {
    const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function box(x, y, w, h, fill, edge) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
  }

  function text(str, x, y, size, color, align = 'left', bold = false) {
    ctx.fillStyle = color;
    ctx.font = `${bold ? '700' : '400'} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function topBar(state, best) {
    box(0, 0, W, 64, PALETTE.panel, PALETTE.panelEdge);
    text('SYLLABLE STORM', 16, 40, 26, PALETTE.gold, 'left', true);
    const held = [...state.build.map((t) => t.part), ...state.rack.map((t) => t.part)];
    const slots = state.target.parts.map((p) => (held.includes(p) ? p : '___')).join(' · ');
    text(`TARGET ${state.targetIndex + 1}/12: ${state.target.word}  —  ${slots}`, 300, 34, 19, PALETTE.text, 'left', true);
    text(state.target.clue, 300, 56, 13, PALETTE.muted);
    const t = Math.max(0, Math.ceil(state.timeLeft));
    text(`⏱ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, 960, 42, 28, t <= 15 ? PALETTE.risky : PALETTE.text, 'left', true);
    text(`SCORE ${state.score}`, 1075, 30, 16, PALETTE.text, 'left', true);
    text(`COMBO x${state.combo} · BEST ${best}`, 1075, 52, 13, PALETTE.muted);
  }

  function leftPanel(state) {
    box(16, 76, 220, 540, PALETTE.panel, PALETTE.panelEdge);
    text('STORM WORDS', 28, 104, 16, PALETTE.gold, 'left', true);
    TARGETS.forEach((target, i) => {
      const y = 126 + i * 22;
      const built = state.builtWords.includes(target.word);
      const current = i === state.targetIndex;
      text(built ? '✓' : current ? '▶' : '·', 28, y, 15, built ? PALETTE.safe : current ? PALETTE.wind : PALETTE.muted, 'left', true);
      text(target.word, 52, y, 14, built ? PALETTE.muted : current ? PALETTE.text : PALETTE.muted, 'left', current);
    });
    text('— WIND —', 28, 414, 13, PALETTE.gold, 'left', true);
    // Compass: a circle with an arrow in the wind's direction.
    const cx = 68;
    const cy = 446;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.sky;
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    const ax = Math.cos(state.windAngle) * 20;
    const ay = Math.sin(state.windAngle) * 20;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + ax, cy + ay);
    ctx.strokeStyle = PALETTE.wind;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + ax, cy + ay, 4, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.wind;
    ctx.fill();
    text(state.windName, 104, 440, 15, PALETTE.wind, 'left', true);
    text(`${Math.round(state.windSpeed)} km/h`, 104, 460, 14, PALETTE.text);
    text(`shifts in ${Math.max(0, Math.ceil(state.windTimer))}s`, 104, 478, 12, PALETTE.muted);
    text('— STORM —', 28, 502, 13, PALETTE.gold, 'left', true);
    // Storm meter: fills to a gust at 100.
    box(28, 512, 196, 16, PALETTE.sky, PALETTE.panelEdge);
    box(28, 512, 196 * (state.storm / 100), 16, PALETTE.storm, null);
    text(`${Math.round(state.storm)}% — GUST AT 100!`, 28, 548, 12, PALETTE.muted);
    text('A gust scatters your rack.', 28, 566, 12, PALETTE.muted);
  }

  function skyField(state) {
    box(SKY.x, SKY.y, SKY.w, SKY.h, PALETTE.sky, PALETTE.panelEdge);
    // Wind streaks: faint lines along the wind direction.
    ctx.strokeStyle = 'rgba(79,195,247,0.18)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const y = SKY.y + 40 + i * 70;
      const x = SKY.x + ((state.elapsed * state.windSpeed * (0.3 + i * 0.1)) % (SKY.w + 200)) - 100;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 60, y + Math.sin(state.windAngle) * 24);
      ctx.stroke();
    }
    text('☁ THE SKY — CLICK A TILE TO CATCH IT BEFORE THE WIND TAKES IT', SKY.x + 12, SKY.y + 22, 13, PALETTE.muted, 'left', true);
    const boxes = [];
    for (const tile of state.tiles) {
      const size = tileSize(tile.part);
      const x = Math.max(SKY.x + 4, Math.min(SKY.x + SKY.w - size.w - 4, tile.x));
      const y = Math.max(SKY.y + 28, Math.min(SKY.y + SKY.h - size.h - 4, tile.y));
      box(x, y, size.w, size.h, tile.golden ? '#4a3a10' : PALETTE.tile, tile.golden ? PALETTE.gold : PALETTE.tileEdge);
      text((tile.golden ? '★ ' : '') + tile.part, x + size.w / 2, y + 31, 19, tile.golden ? PALETTE.gold : PALETTE.text, 'center', true);
      boxes.push({ id: tile.id, x, y, w: size.w, h: size.h });
    }
    lastBoxes.tiles = boxes;
  }

  function bottomBar(state) {
    // Rack of caught tiles.
    box(252, 532, 560, 84, PALETTE.panel, PALETTE.panelEdge);
    text('RACK — CLICK A TILE TO BUILD WITH IT', 264, 556, 13, PALETTE.gold, 'left', true);
    const rackBoxes = [];
    state.rack.forEach((tile, i) => {
      const size = tileSize(tile.part);
      const x = 264 + i * 66;
      const y = 564;
      box(x, y, Math.min(size.w, 60), 44, tile.golden ? '#4a3a10' : PALETTE.caught, tile.golden ? PALETTE.gold : PALETTE.tileEdge);
      text(tile.part, x + Math.min(size.w, 60) / 2, y + 29, 16, tile.golden ? PALETTE.gold : PALETTE.text, 'center', true);
      rackBoxes.push({ index: i, x, y, w: Math.min(size.w, 60), h: 44 });
    });
    if (state.rack.length === 0) text('empty — catch tiles from the sky', 264, 594, 14, PALETTE.muted);
    lastBoxes.rack = rackBoxes;
    // Word being built + BUILD / CLEAR.
    box(828, 532, 436, 84, PALETTE.panel, PALETTE.panelEdge);
    const built = state.build.map((t) => t.part).join('');
    text('BUILDING:', 840, 556, 13, PALETTE.gold, 'left', true);
    text(built || '—', 840, 592, 26, PALETTE.text, 'left', true);
    const buildBtn = { x: 1080, y: 544, w: 88, h: 60 };
    const clearBtn = { x: 1176, y: 544, w: 76, h: 60 };
    box(buildBtn.x, buildBtn.y, buildBtn.w, buildBtn.h, '#2c4a22', PALETTE.safe);
    text('BUILD', buildBtn.x + 44, buildBtn.y + 37, 16, PALETTE.safe, 'center', true);
    box(clearBtn.x, clearBtn.y, clearBtn.w, clearBtn.h, '#3a2a1e', PALETTE.panelEdge);
    text('CLEAR', clearBtn.x + 38, clearBtn.y + 37, 14, PALETTE.muted, 'center', true);
    lastBoxes.buildBtn = buildBtn;
    lastBoxes.clearBtn = clearBtn;
    text('CLICK tile to catch  ·  CLICK rack tile to build  ·  ENTER build  ·  BACKSPACE take back  ·  C clear  ·  P pause', 252, 640, 14, PALETTE.muted, 'left');
    text(`Caught ${state.caught}  ·  Golden ${state.goldenCaught}  ·  Lost to wind ${state.lost}  ·  Words ${state.wordsBuilt}`, 252, 664, 14, PALETTE.muted, 'left');
  }

  function momentBanner(state) {
    if (state.momentTime > 0 && state.moment) {
      ctx.globalAlpha = Math.min(1, state.momentTime);
      text(state.moment, 758, 300, 34, PALETTE.gold, 'center', true);
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, W, H);
    box(0, 0, W, 64, PALETTE.panel, PALETTE.panelEdge);
    text('SYLLABLE STORM', 16, 40, 26, PALETTE.gold, 'left', true);
    text('12 storm words · shifting wind · 90 seconds a round', 300, 40, 18, PALETTE.text, 'left', true);
    text('BEST ' + best, 1120, 40, 18, PALETTE.text, 'left', true);
    text('CATCH THE SYLLABLES. BUILD THE WORD BEFORE THE WIND TAKES IT.', 640, 120, 30, PALETTE.text, 'center', true);
    text('Tiles like THUN, LIGHT and NING fly across the sky on the wind.', 640, 154, 18, PALETTE.muted, 'center');
    box(140, 180, 1000, 250, PALETTE.panel, PALETTE.panelEdge);
    text('HOW TO PLAY — THE TWIST', 164, 212, 18, PALETTE.gold, 'left', true);
    text('CLICK a flying tile to catch it into your rack (8 slots). CLICK rack tiles in', 164, 242, 17, PALETTE.text);
    text('order to spell the target word, then BUILD (Enter). A right word scores', 164, 270, 17, PALETTE.text);
    text('10 points a letter × your combo. A wrong word breaks the combo.', 164, 298, 17, PALETTE.text);
    text('THE WIND shifts every 15 seconds — direction and strength change, and tiles', 164, 326, 17, PALETTE.wind, 'left', true);
    text('veer with it. Tiles blown off the sky are lost. GOLDEN tiles (★) double a word.', 164, 354, 17, PALETTE.gold, 'left', true);
    text('THE STORM meter fills; at 100% a gust scatters your whole rack. Build fast.', 164, 382, 17, PALETTE.storm, 'left', true);
    box(140, 446, 490, 150, PALETTE.panel, PALETTE.panelEdge);
    text('THE 12 STORM WORDS', 164, 478, 16, PALETTE.gold, 'left', true);
    text('THUNDER · LIGHTNING · TEMPEST · WHIRLWIND', 164, 506, 15, PALETTE.text);
    text('RAINBOW · TORNADO · HURRICANE · BLIZZARD', 164, 532, 15, PALETTE.text);
    text('CYCLONE · GALEFORCE · THUNDERSTORM · STORMCLOUD', 164, 558, 15, PALETTE.text);
    box(650, 446, 490, 150, PALETTE.panel, PALETTE.panelEdge);
    text('RECORDS', 674, 478, 16, PALETTE.gold, 'left', true);
    text(`Best score  ${best}`, 674, 506, 16, PALETTE.text);
    text('Best round  6 words in 90 seconds', 674, 532, 16, PALETTE.text);
    text('Golden tiles caught  0 — catch one!', 674, 558, 16, PALETTE.text);
    text('SPACE or CLICK to start  ·  ENTER build  ·  BACKSPACE take back  ·  P pause', 640, 640, 18, PALETTE.gold, 'center', true);
  }

  function drawOver(state, best) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, W, H);
    box(0, 0, W, 64, PALETTE.panel, PALETTE.panelEdge);
    text('SYLLABLE STORM', 16, 40, 26, PALETTE.gold, 'left', true);
    text('Round over — the wind drops.', 300, 40, 20, PALETTE.text, 'left', true);
    text(state.wordsBuilt >= 6 ? 'THE STORM IS TAMED!' : 'THE STORM OUTLASTED YOU', 640, 130, 36, state.wordsBuilt >= 6 ? PALETTE.gold : PALETTE.risky, 'center', true);
    const shown = state.builtWords.slice(0, 6).join(', ');
    const more = state.builtWords.length > 6 ? ` …and ${state.builtWords.length - 6} more` : '';
    text(state.builtWords.length > 0 ? `You built ${state.builtWords.length} words: ${shown}${more}` : 'No word finished this round — the wind kept them.', 640, 164, 17, PALETTE.muted, 'center');
    box(290, 190, 700, 230, PALETTE.panel, PALETTE.panelEdge);
    text('THE TALLY', 314, 222, 18, PALETTE.gold, 'left', true);
    const rows = [
      `Words built  ${state.wordsBuilt}`,
      `Tiles caught  ${state.caught}`,
      `Golden tiles  ${state.goldenCaught}  (each doubles a word)`,
      `Best combo  x${state.bestCombo}`,
      `Tiles lost to the wind  ${state.lost}`,
    ];
    rows.forEach((label, i) => {
      text(label, 314, 254 + i * 30, 16, PALETTE.text);
    });
    text('TOTAL', 314, 404, 20, PALETTE.gold, 'left', true);
    text(String(state.score), 950, 404, 20, PALETTE.gold, 'right', true);
    text(state.score >= best && state.score > 0 ? 'NEW BEST!' : `Best ${best}`, 640, 452, 16, PALETTE.safe, 'center', true);
    text('CHOOSE A CHARM FOR YOUR NEXT ROUND', 640, 490, 18, PALETTE.gold, 'center', true);
    const charms = [
      ['CALM EYE', 'Wind shifts every 25s'],
      ['STURDY RACK', 'The gust spares 3 tiles'],
      ['GOLDEN WIND', 'Twice as many ★ tiles'],
    ];
    charms.forEach(([name, note], i) => {
      const x = 290 + i * 240;
      box(x, 510, 220, 90, PALETTE.panel, PALETTE.panelEdge);
      text(name, x + 110, 544, 16, PALETTE.text, 'center', true);
      text(note, x + 110, 572, 13, PALETTE.muted, 'center');
    });
    text('SPACE or CLICK to brave the storm again', 640, 650, 17, PALETTE.text, 'center');
  }

  function draw(state, screen, best) {
    fit();
    if (screen === SCREEN_TITLE) { drawTitle(state, best); return; }
    if (screen === SCREEN_OVER) { drawOver(state, best); return; }
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, W, H);
    topBar(state, best);
    leftPanel(state);
    skyField(state);
    bottomBar(state);
    momentBanner(state);
    if (screen === SCREEN_PAUSED) {
      box(440, 300, 400, 110, PALETTE.panel, PALETTE.panelEdge);
      text('PAUSED', 640, 344, 32, PALETTE.text, 'center', true);
      text('P or SPACE to keep catching', 640, 378, 16, PALETTE.muted, 'center');
    }
  }

  return { draw, hitBoxes: () => lastBoxes };
}
