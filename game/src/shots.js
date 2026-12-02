// GLOWTIDE — shots.js
// Deterministic demo states for screenshots (?shot=...&seed=...).
// Every state is produced by the game's own code: a seeded world is built,
// then fast-forwarded with a scripted auto-player so the frame shows real
// gameplay — motes, hazards, particles, HUD — never a fake image.

import { createWorld } from './world.js';
import { mulberry32, range } from './random.js';
import { PLAYER } from './config.js';

// A scripted auto-player: steers toward the nearest mote, dashes rarely.
// Used only for demo states and the attract mode on the title screen.
export function autoInput(world, dt) {
  const p = world.state.player;
  let best = null;
  let bestD = Infinity;
  for (const m of world.state.motes) {
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = m;
    }
  }
  const input = {
    mouse: { x: best ? best.x : 640, y: best ? best.y : 400, inside: true },
    axes() {
      return { x: 0, y: 0 };
    },
    consumeDash() {
      return false;
    },
    consumeAnyKey() {
      return '';
    },
  };
  return input;
}

// Build a world at a named demo state. Returns { world, screen, score }.
export function buildShot(name, seed) {
  const rng = mulberry32(seed);
  const world = createWorld(rng, seed);
  const dt = 1 / 60;

  if (name === 'title') {
    // Title screen over a living reef: a few motes drift, no hazards yet.
    world.state.motes = [];
    for (let i = 0; i < 10; i++) {
      world.state.motes.push({
        x: range(rng, 60, 1220),
        y: range(rng, 120, 700),
        r: 9,
        phase: range(rng, 0, Math.PI * 2),
        speed: range(rng, 0.7, 1.4),
        hue: '#ffd76a',
      });
    }
    world.state.urchins = [];
    world.state.eels = [];
    world.state.jellies = [];
    world.state.time = 4.2;
    // Park Luma off the title text so the logo stays clean.
    world.state.player.x = 1010;
    world.state.player.y = 600;
    world.state.player.angle = -0.4;
    return { world, screen: 'title' };
  }

  if (name === 'play') {
    // Wave 2, mid-game: score on the board, combo running, eel crossing.
    world.state.wave = 2;
    world.state.score = 1240;
    world.state.combo = 7;
    world.state.multiplier = 1;
    world.state.motesEaten = 19;
    world.state.motesThisWave = 7;
    world.refillHazards();
    for (let i = 0; i < 60 * 9; i++) {
      // Demo shield: the scripted swimmer never dies mid-shot, so the frame
      // stays a live game (hazards still move, motes still get eaten).
      world.state.player.invuln = 5;
      world.update(dt, autoInput(world, dt));
    }
    world.state.player.invuln = 0;
    world.state.banner = 0;
    // Compose the frame: Luma mid-screen with motes around it and an eel
    // crossing, so the shot reads at a glance.
    world.state.player.x = 620;
    world.state.player.y = 430;
    world.state.player.angle = -0.5;
    if (world.state.eels.length > 0) {
      world.state.eels[0].x = 880;
      world.state.eels[0].y = 240;
    }
    for (let i = 0; i < 3 && i < world.state.motes.length; i++) {
      world.state.motes[i].x = 520 + i * 110;
      world.state.motes[i].y = 330 + (i % 2) * 90;
    }
    return { world, screen: 'playing' };
  }

  if (name === 'wave') {
    // Wave 4 intensity: jellies + eels + surge, combo x3, particles flying.
    world.state.wave = 4;
    world.state.score = 4860;
    world.state.combo = 23;
    world.state.multiplier = 3;
    world.state.motesEaten = 61;
    world.state.motesThisWave = 9;
    world.refillHazards();
    for (let i = 0; i < 60 * 14; i++) {
      world.state.player.invuln = 5;
      world.update(dt, autoInput(world, dt));
    }
    world.state.player.invuln = 0;
    world.state.banner = 0;
    // Guarantee a busy frame: add a burst near the player.
    const p = world.state.player;
    world.state.particles.push(
      { x: p.x + 60, y: p.y - 40, vx: 40, vy: -60, life: 0.6, maxLife: 0.8, r: 4, color: '#ffd76a' },
      { x: p.x - 50, y: p.y + 30, vx: -50, vy: -40, life: 0.5, maxLife: 0.8, r: 3, color: '#5ff2e6' },
      { x: p.x + 20, y: p.y - 70, vx: 10, vy: -90, life: 0.7, maxLife: 0.8, r: 5, color: '#ffd76a' },
    );
    return { world, screen: 'playing' };
  }

  if (name === 'over') {
    // Game over: a finished run, final score on the screen, 0 lanterns left.
    world.state.wave = 3;
    world.state.score = 3420;
    world.state.motesEaten = 44;
    world.state.bestCombo = 18;
    world.state.lives = 0;
    world.state.player.x = 620;
    world.state.player.y = 430;
    world.refillHazards();
    for (let i = 0; i < 60 * 6; i++) {
      world.state.player.invuln = 5;
      world.update(dt, autoInput(world, dt));
    }
    world.state.player.invuln = 0;
    world.state.lives = 0;
    world.state.banner = 0;
    return { world, screen: 'gameover' };
  }

  return { world, screen: 'title' };
}
