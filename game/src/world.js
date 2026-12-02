// GLOWTIDE — world.js
// The simulation: player, motes, hazards, particles, popups, waves, score.
// Pure state + update; rendering lives in render.js. No DOM, no audio here
// (the loop plays sounds from the events this returns).

import { COLORS, COMBO, LIVES, MOTE, PLAYER, SCORE, BANNER_TIME, waveQuota, hazardBudget } from './config.js';
import { range, pick, chance } from './random.js';

export function createWorld(rng, seed) {
  const state = {
    seed,
    time: 0,
    score: 0,
    wave: 1,
    lives: LIVES,
    motesEaten: 0,
    motesThisWave: 0,
    combo: 0,
    bestCombo: 0,
    multiplier: 1,
    banner: 0,
    bannerText: '',
    shake: 0,
    flash: 0,
    surgeDir: 1,
    player: {
      x: 640, y: 480, vx: 0, vy: 0, angle: 0, r: PLAYER.radius,
      dashT: 0, dashCd: 0, invuln: 0, trail: [],
    },
    motes: [],
    urchins: [],
    eels: [],
    jellies: [],
    particles: [],
    popups: [],
    bubbles: [],
  };

  function spawnMote(anywhere) {
    const m = {
      x: range(rng, 40, 1240),
      y: anywhere ? range(rng, 90, 700) : range(rng, 90, 200),
      r: MOTE.radius,
      phase: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.7, 1.4),
      hue: pick(rng, ['#ffd76a', '#ffe9a8', '#ffb84d']),
    };
    state.motes.push(m);
    return m;
  }

  function spawnUrchin() {
    state.urchins.push({
      x: range(rng, 60, 1220),
      y: range(rng, 640, 770),
      r: range(rng, 20, 30),
      phase: range(rng, 0, Math.PI * 2),
      sway: range(rng, 6, 16),
    });
  }

  function spawnEel(fromLeft) {
    const left = fromLeft === undefined ? chance(rng, 0.5) : fromLeft;
    state.eels.push({
      x: left ? -60 : 1340,
      y: range(rng, 120, 680),
      r: 15,
      dir: left ? 1 : -1,
      speed: 0,
      phase: range(rng, 0, Math.PI * 2),
      amp: range(rng, 30, 80),
    });
  }

  function spawnJelly() {
    state.jellies.push({
      x: range(rng, 80, 1200),
      y: range(rng, 110, 240),
      r: range(rng, 18, 26),
      phase: range(rng, 0, Math.PI * 2),
      drift: range(rng, -14, 14),
    });
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const s = range(rng, speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: range(rng, 0.35, 0.8), maxLife: 0.8,
        r: range(rng, 2, 5), color,
      });
    }
  }

  function popup(x, y, text, color) {
    state.popups.push({ x, y, text, color: color || COLORS.text, life: 0.9, maxLife: 0.9 });
  }

  function refillHazards() {
    const b = hazardBudget(state.wave);
    while (state.urchins.length < b.urchins) spawnUrchin();
    while (state.eels.length < b.eels) spawnEel();
    while (state.jellies.length < b.jellies) spawnJelly();
    const moteTarget = Math.min(MOTE.aliveBase + (state.wave - 1) * MOTE.alivePerWave, MOTE.aliveMax);
    while (state.motes.length < moteTarget) spawnMote(true);
  }

  function startWave(wave) {
    state.wave = wave;
    state.motesThisWave = 0;
    state.banner = BANNER_TIME;
    state.bannerText = wave === 1 ? 'WAVE 1 — EAT THE LIGHT' : `WAVE ${wave} — ${wave === 2 ? 'EELS IN THE CURRENT' : wave === 3 ? 'JELLYFISH DRIFT IN' : wave === 4 ? 'THE SURGE RISES' : 'FASTER. DARKER. HUNGRIER.'}`;
    refillHazards();
  }

  function reset() {
    state.score = 0;
    state.wave = 1;
    state.lives = LIVES;
    state.motesEaten = 0;
    state.motesThisWave = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.multiplier = 1;
    state.banner = 0;
    state.shake = 0;
    state.flash = 0;
    state.player.x = 640;
    state.player.y = 480;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.dashT = 0;
    state.player.dashCd = 0;
    state.player.invuln = 0;
    state.player.trail = [];
    state.motes = [];
    state.urchins = [];
    state.eels = [];
    state.jellies = [];
    state.particles = [];
    state.popups = [];
    startWave(1);
  }

  // One fixed-step update. Returns events for the loop to sonify:
  // [{type:'collect'|'hit'|'dash'|'wave'|'gameover', ...}]
  function update(dt, input) {
    const events = [];
    const p = state.player;
    const b = hazardBudget(state.wave);
    state.time += dt;
    if (state.banner > 0) state.banner -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.4);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2.0);
    if (p.invuln > 0) p.invuln -= dt;
    if (p.dashCd > 0) p.dashCd -= dt;

    // --- steering: mouse-follow, keyboard overrides ---
    const ax = input.axes();
    let tx = p.x;
    let ty = p.y;
    if (ax.x !== 0 || ax.y !== 0) {
      const len = Math.hypot(ax.x, ax.y) || 1;
      tx = p.x + (ax.x / len) * 120;
      ty = p.y + (ax.y / len) * 120;
      p.vx += (ax.x / len) * PLAYER.keySpeed * dt * 6;
      p.vy += (ax.y / len) * PLAYER.keySpeed * dt * 6;
    } else if (input.mouse.inside) {
      tx = input.mouse.x;
      ty = input.mouse.y;
      p.vx += (tx - p.x) * PLAYER.follow * dt;
      p.vy += (ty - p.y) * PLAYER.follow * dt;
    }
    // Surge current on wave 4+: a slow sideways push that flips sides.
    if (b.surge > 0) {
      state.surgeDir = Math.sin(state.time * 0.25) > 0 ? 1 : -1;
      p.vx += state.surgeDir * b.surge * dt;
    }
    // Dash: burst along the current heading, brief invulnerability.
    if (input.consumeDash() && p.dashCd <= 0) {
      const heading = Math.hypot(p.vx, p.vy) > 40
        ? Math.atan2(p.vy, p.vx)
        : Math.atan2(ty - p.y, tx - p.x);
      p.vx = Math.cos(heading) * PLAYER.dashSpeed;
      p.vy = Math.sin(heading) * PLAYER.dashSpeed;
      p.dashT = PLAYER.dashTime;
      p.dashCd = PLAYER.dashCooldown;
      p.invuln = Math.max(p.invuln, PLAYER.dashTime + 0.15);
      events.push({ type: 'dash' });
    }
    // Drag + integrate + clamp to the water.
    const drag = p.dashT > 0 ? 0.4 : 3.2;
    p.vx -= p.vx * drag * dt;
    p.vy -= p.vy * drag * dt;
    if (p.dashT > 0) p.dashT -= dt;
    p.x = Math.max(28, Math.min(1252, p.x + p.vx * dt));
    p.y = Math.max(96, Math.min(764, p.y + p.vy * dt));
    if (Math.hypot(p.vx, p.vy) > 30) p.angle = Math.atan2(p.vy, p.vx);
    p.trail.unshift({ x: p.x, y: p.y });
    if (p.trail.length > 14) p.trail.pop();

    // --- motes drift down and sway; they fade out above the reef floor and
    // drift back in at the top, so the floor urchins are a risk you choose,
    // not a place every mote forces you to dive into. ---
    for (const m of state.motes) {
      m.y += MOTE.fallSpeed * m.speed * dt;
      m.x += Math.sin(state.time * 1.6 + m.phase) * MOTE.drift * dt;
      if (m.y > 640) {
        m.y = 100;
        m.x = range(rng, 40, 1240);
      }
    }
    // --- urchins sway on the floor ---
    for (const u of state.urchins) {
      u.phase += dt;
    }
    // --- eels cross the screen in waves ---
    for (const e of state.eels) {
      e.phase += dt * 3;
      e.x += e.dir * (b.eelSpeed * (0.8 + 0.4 * Math.sin(e.phase * 0.5))) * dt;
      e.y += Math.sin(e.phase) * e.amp * dt * 0.6;
      if (e.x < -90 || e.x > 1370) {
        e.x = e.dir > 0 ? -60 : 1340;
        e.y = range(rng, 120, 680);
      }
    }
    // --- jellies pulse downward ---
    for (const j of state.jellies) {
      j.phase += dt * 2;
      j.y += (j.r * 0.9 + b.jellySpeed * 0.4) * dt;
      j.x += j.drift * dt + Math.sin(j.phase) * 12 * dt;
      if (j.y > 790) {
        j.y = 110;
        j.x = range(rng, 80, 1200);
      }
    }
    // --- ambient bubbles ---
    if (chance(rng, dt * 6)) {
      state.bubbles.push({ x: range(rng, 30, 1250), y: 790, r: range(rng, 2, 6), speed: range(rng, 18, 46) });
    }
    for (const bb of state.bubbles) bb.y -= bb.speed * dt;
    state.bubbles = state.bubbles.filter((bb) => bb.y > 88);

    // --- particles + popups decay ---
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const pp of state.popups) {
      pp.y -= 42 * dt;
      pp.life -= dt;
    }
    state.popups = state.popups.filter((pp) => pp.life > 0);

    // --- collect motes ---
    for (let i = state.motes.length - 1; i >= 0; i--) {
      const m = state.motes[i];
      const d = Math.hypot(m.x - p.x, m.y - p.y);
      if (d < p.r + m.r + 6) {
        state.motes.splice(i, 1);
        state.motesEaten += 1;
        state.motesThisWave += 1;
        state.combo += 1;
        state.bestCombo = Math.max(state.bestCombo, state.combo);
        state.multiplier = Math.min(1 + Math.floor(state.combo / COMBO.step), COMBO.max);
        const value = MOTE.baseValue * state.multiplier + (p.dashT > 0 ? SCORE.dashCollectBonus : 0);
        state.score += value;
        burst(m.x, m.y, m.hue, 10, 130);
        popup(m.x, m.y - 12, `+${value}`, state.multiplier > 1 ? '#ffd76a' : '#eaf6ff');
        events.push({ type: 'collect', combo: state.combo });
        spawnMote(true);
      }
    }

    // --- wave clear ---
    if (state.motesThisWave >= waveQuota(state.wave)) {
      state.score += SCORE.waveClearBonus;
      popup(p.x, p.y - 40, `WAVE CLEAR +${SCORE.waveClearBonus}`, '#ffd76a');
      events.push({ type: 'wave', wave: state.wave });
      startWave(state.wave + 1);
    }

    // --- hazard hits (only when not invulnerable) ---
    if (p.invuln <= 0) {
      let hit = null;
      for (const u of state.urchins) {
        const ux = u.x + Math.sin(u.phase) * u.sway * 0.4;
        if (Math.hypot(ux - p.x, u.y - p.y) < p.r + u.r * 0.55) { hit = { x: ux, y: u.y }; break; }
      }
      if (!hit) {
        for (const e of state.eels) {
          if (Math.hypot(e.x - p.x, e.y - p.y) < p.r + e.r * 0.7) { hit = { x: e.x, y: e.y }; break; }
        }
      }
      if (!hit) {
        for (const j of state.jellies) {
          if (Math.hypot(j.x - p.x, j.y - p.y) < p.r + j.r * 0.65) { hit = { x: j.x, y: j.y }; break; }
        }
      }
      if (hit) {
        state.lives -= 1;
        state.combo = 0;
        state.multiplier = 1;
        p.invuln = PLAYER.invulnAfterHit;
        state.shake = 1;
        state.flash = 1;
        // Knockback away from the hazard: without it a player sitting on an
        // urchin takes three hits in five seconds (chain death).
        const kx = p.x - hit.x;
        const ky = p.y - hit.y;
        const kl = Math.hypot(kx, ky) || 1;
        p.vx = (kx / kl) * 520;
        p.vy = (ky / kl) * 520;
        burst(p.x, p.y, '#ff5d5d', 18, 220);
        events.push({ type: 'hit', lives: state.lives });
        if (state.lives <= 0) {
          events.push({ type: 'gameover', score: state.score, wave: state.wave, motes: state.motesEaten });
        }
      }
    }
    return events;
  }

  reset();
  return { state, update, reset, startWave, refillHazards };
}
