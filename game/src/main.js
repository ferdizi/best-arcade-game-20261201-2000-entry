// GLOWTIDE — main.js
// State machine + game loop + wiring. Screens: title, playing, paused,
// gameover. A ?shot=title|play|wave|over&seed=N URL renders one frozen demo
// state (for screenshots) instead of starting the loop.

import { VIEW } from './config.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { buildShot } from './shots.js';
import { mulberry32 } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7') >>> 0 || 7;

const audio = createAudio();
const input = createInput(canvas);
const BEST_KEY = 'glowtide-best';
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
} catch {
  best = 0;
}
function saveBest(score) {
  if (score > best) {
    best = score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Storage unavailable (private mode): best lives for this session.
    }
  }
}

if (shotName) {
  // Screenshot mode: one deterministic frame, no loop, no audio.
  const { world, screen } = buildShot(shotName, seed);
  render(ctx, world, screen, { best });
  document.title = `GLOWTIDE — ${shotName}`;
} else {
  const rng = mulberry32((Date.now() % 2147483647) >>> 0 || 1);
  const world = createWorld(rng, seed);
  let screen = 'title';
  let last = performance.now();
  let attractT = 0;

  function startGame() {
    world.reset();
    screen = 'playing';
    audio.unlock();
    audio.start();
    audio.startPad();
  }

  function toGameOver(finalScore) {
    screen = 'gameover';
    saveBest(finalScore);
    audio.gameOver();
    audio.stopPad();
  }

  function handleEvents(events) {
    for (const ev of events) {
      if (ev.type === 'collect') audio.collect(ev.combo);
      else if (ev.type === 'dash') audio.dash();
      else if (ev.type === 'hit') audio.hit();
      else if (ev.type === 'wave') audio.waveClear();
      else if (ev.type === 'gameover') toGameOver(ev.score);
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    const key = input.consumeAnyKey();
    if (key === 'm') {
      audio.setMuted(!audio.isMuted());
      if (!audio.isMuted() && screen === 'playing') audio.startPad();
    }

    if (screen === 'title') {
      // Attract mode: the reef drifts behind the title.
      attractT += dt;
      world.state.time += dt;
      for (const m of world.state.motes) {
        m.y += 20 * dt;
        if (m.y > 780) m.y = 100;
      }
      if (key === 'enter' || input.mouse.clicked) {
        input.consumeDash();
        startGame();
      }
      input.consumeDash();
    } else if (screen === 'playing') {
      if (key === 'p') {
        screen = 'paused';
        audio.stopPad();
      } else {
        const events = world.update(dt, input);
        handleEvents(events);
        if (screen === 'playing' && world.state.lives <= 0) {
          toGameOver(world.state.score);
        }
      }
    } else if (screen === 'paused') {
      if (key === 'p' || key === 'enter') {
        screen = 'playing';
        audio.startPad();
      }
      input.consumeDash();
    } else if (screen === 'gameover') {
      if (key === 'r' || key === 'enter' || input.mouse.clicked) {
        input.consumeDash();
        startGame();
      }
      input.consumeDash();
    }

    render(ctx, world, screen, { best });
    requestAnimationFrame(frame);
  }

  // Unlock audio on the first gesture anywhere on the page.
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  requestAnimationFrame(frame);
}
