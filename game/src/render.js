// GLOWTIDE — render.js
// All drawing: the reef, the glow, the creatures, the juice, the HUD and the
// screens. The HUD is drawn on the canvas so every screenshot carries it.

import { COLORS, VIEW, LIVES, waveQuota } from './config.js';

function lanternIcon(ctx, x, y, lit, t) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    ctx.shadowColor = '#ffd76a';
    ctx.shadowBlur = 12 + Math.sin(t * 3 + x) * 3;
    ctx.fillStyle = '#ffd76a';
  } else {
    ctx.fillStyle = '#274b6d';
  }
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = lit ? '#7a5a12' : '#0d2b4d';
  ctx.fillRect(-4, -13, 8, 4);
  ctx.restore();
}

function drawFish(ctx, x, y, angle, r, color, glow, t, invuln) {
  ctx.save();
  ctx.translate(x, y);
  if (invuln > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.shadowColor = glow;
  ctx.shadowBlur = 22;
  ctx.fillStyle = color;
  // Body: a teardrop pointing along the heading.
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(r + 6, 0);
  ctx.quadraticCurveTo(r * 0.2, -r * 0.95, -r * 0.9, -r * 0.45);
  ctx.quadraticCurveTo(-r * 0.4, 0, -r * 0.9, r * 0.45);
  ctx.quadraticCurveTo(r * 0.2, r * 0.95, r + 6, 0);
  ctx.fill();
  // Tail fin, wagging.
  const wag = Math.sin(t * 10) * 5;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-r * 0.8, 0);
  ctx.lineTo(-r * 1.7, -r * 0.55 + wag);
  ctx.lineTo(-r * 1.7, r * 0.55 + wag);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#062033';
  ctx.beginPath();
  ctx.arc(r * 0.42, -r * 0.18, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(r * 0.42 + 1.2, -r * 0.18 - 1.2, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawUrchin(ctx, u, t) {
  const x = u.x + Math.sin(u.phase) * u.sway * 0.4;
  const y = u.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = COLORS.urchinSpike;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.sin(t + u.phase) * 0.06;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * u.r * 0.4, Math.sin(a) * u.r * 0.4);
    ctx.lineTo(Math.cos(a) * u.r * 1.25, Math.sin(a) * u.r * 1.25);
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.urchin;
  ctx.beginPath();
  ctx.arc(0, 0, u.r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a1010';
  ctx.beginPath();
  ctx.arc(-u.r * 0.15, -u.r * 0.15, u.r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEel(ctx, e, t) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(e.dir, 1);
  ctx.shadowColor = COLORS.eel;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = COLORS.eel;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  for (let i = 0; i <= 4; i++) {
    const px = -34 + i * 17;
    const py = Math.sin(t * 6 + e.phase + i * 1.1) * 9;
    ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7a3d00';
  ctx.beginPath();
  ctx.arc(34, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(36, -2, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawJelly(ctx, j, t) {
  const pulse = 1 + Math.sin(j.phase) * 0.12;
  ctx.save();
  ctx.translate(j.x, j.y);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = COLORS.jellyGlow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.jelly;
  ctx.beginPath();
  ctx.arc(0, 0, j.r, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(199,125,255,0.75)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * j.r * 0.32, j.r * 0.7);
    ctx.quadraticCurveTo(
      i * j.r * 0.32 + Math.sin(t * 3 + i) * 6, j.r * 1.3,
      i * j.r * 0.32 + Math.sin(t * 3 + i + 1) * 8, j.r * 1.9,
    );
    ctx.stroke();
  }
  ctx.restore();
}

export function render(ctx, world, screen, opts) {
  const s = world.state;
  const t = s.time;
  ctx.save();
  if (s.shake > 0) {
    const mag = s.shake * 9;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  // --- water ---
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, COLORS.waterTop);
  grad.addColorStop(0.55, COLORS.waterMid);
  grad.addColorStop(1, COLORS.waterBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(-20, -20, VIEW.w + 40, VIEW.h + 40);

  // God rays from the surface.
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#9fd8ff';
  for (let i = 0; i < 5; i++) {
    const x = 120 + i * 260 + Math.sin(t * 0.2 + i) * 24;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 70, 0);
    ctx.lineTo(x + 170, VIEW.h);
    ctx.lineTo(x + 40, VIEW.h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Bubbles.
  ctx.fillStyle = 'rgba(180,220,255,0.35)';
  for (const bb of s.bubbles) {
    ctx.beginPath();
    ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Reef floor + rocks.
  ctx.fillStyle = COLORS.sand;
  ctx.beginPath();
  ctx.moveTo(0, 772);
  ctx.quadraticCurveTo(300, 742, 640, 766);
  ctx.quadraticCurveTo(980, 788, 1280, 758);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#123a5e';
  for (const [rx, ry, rr] of [[180, 760, 26], [520, 772, 18], [900, 758, 30], [1150, 770, 20]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, rr, Math.PI, 0);
    ctx.fill();
  }

  // --- player light radius (darkness lifts around Luma) ---
  const p = s.player;
  const light = ctx.createRadialGradient(p.x, p.y, 20, p.x, p.y, 200);
  light.addColorStop(0, 'rgba(120,220,255,0.10)');
  light.addColorStop(1, 'rgba(120,220,255,0)');
  ctx.fillStyle = light;
  ctx.fillRect(p.x - 220, p.y - 220, 440, 440);

  // --- motes ---
  for (const m of s.motes) {
    const tw = 0.75 + Math.sin(t * 4 + m.phase) * 0.25;
    ctx.save();
    ctx.shadowColor = COLORS.moteGlow;
    ctx.shadowBlur = 14 * tw;
    ctx.fillStyle = m.hue;
    ctx.globalAlpha = tw;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath();
    ctx.arc(m.x - 2.5, m.y - 2.5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- hazards ---
  for (const u of s.urchins) drawUrchin(ctx, u, t);
  for (const e of s.eels) drawEel(ctx, e, t);
  for (const j of s.jellies) drawJelly(ctx, j, t);

  // --- dash trail ---
  for (let i = 0; i < p.trail.length; i++) {
    const tp = p.trail[i];
    ctx.globalAlpha = 0.28 * (1 - i / p.trail.length);
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.arc(tp.x, tp.y, PLAYER_R(i), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  function PLAYER_R(i) { return 13 - i * 0.7; }

  // --- player ---
  drawFish(ctx, p.x, p.y, p.angle, p.r, COLORS.player, COLORS.playerGlow, t, p.invuln);

  // Dash cooldown ring under the player.
  if (p.dashCd > 0) {
    ctx.strokeStyle = 'rgba(95,242,230,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.dashCd / 1.2));
    ctx.stroke();
  }

  // --- particles ---
  for (const pt of s.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // --- floating score popups ---
  ctx.textAlign = 'center';
  for (const pp of s.popups) {
    ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = pp.color;
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.globalAlpha = 1;

  // --- hit flash ---
  if (s.flash > 0) {
    ctx.fillStyle = `rgba(255,60,60,${s.flash * 0.22})`;
    ctx.fillRect(-20, -20, VIEW.w + 40, VIEW.h + 40);
  }

  ctx.restore();

  // --- HUD (always on top, unshaken) ---
  drawHud(ctx, s, screen);

  // --- overlays ---
  if (screen === 'title') drawTitle(ctx, s, opts);
  if (screen === 'gameover') drawGameOver(ctx, s, opts);
  if (screen === 'paused') {
    ctx.fillStyle = 'rgba(2,10,28,0.66)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 380);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = COLORS.dim;
    ctx.fillText('Press P to keep swimming', 640, 428);
  }
  if (s.banner > 0 && screen === 'playing') {
    const a = Math.min(1, s.banner / 0.4);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(2,10,28,0.55)';
    ctx.fillRect(0, 300, VIEW.w, 92);
    ctx.fillStyle = COLORS.banner;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.bannerText, 640, 348);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = COLORS.dim;
    ctx.fillText(`Collect ${waveQuota(s.wave)} motes to clear the wave`, 640, 378);
    ctx.restore();
  }
}

function drawHud(ctx, s, screen) {
  // Top bar.
  ctx.fillStyle = 'rgba(2,10,28,0.55)';
  ctx.fillRect(0, 0, VIEW.w, 76);
  ctx.fillStyle = 'rgba(143,180,214,0.35)';
  ctx.fillRect(0, 76, VIEW.w, 2);

  // Score, top center, big.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`SCORE ${String(s.score).padStart(6, '0')}`, 640, 50);
  if (s.multiplier > 1) {
    ctx.fillStyle = COLORS.banner;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`COMBO x${s.multiplier}  (${s.combo} streak)`, 640, 72);
  }

  // Lives (lanterns), top-left corner.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('LANTERNS', 24, 26);
  for (let i = 0; i < LIVES; i++) {
    lanternIcon(ctx, 40 + i * 34, 50, i < s.lives, s.time);
  }

  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('WAVE', 1256, 26);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(s.wave), 1256, 56);

  // Wave progress: motes eaten toward the quota, under the wave number.
  const quota = waveQuota(s.wave);
  const frac = Math.min(1, s.motesThisWave / quota);
  ctx.fillStyle = 'rgba(143,180,214,0.3)';
  ctx.fillRect(1136, 64, 120, 6);
  ctx.fillStyle = COLORS.mote;
  ctx.fillRect(1136, 64, 120 * frac, 6);
}

function drawTitle(ctx, s, opts) {
  ctx.fillStyle = 'rgba(2,10,28,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.player;
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.shadowColor = COLORS.playerGlow;
  ctx.shadowBlur = 30;
  ctx.fillText('GLOWTIDE', 640, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.banner;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('a lantern-fish arcade', 640, 296);
  ctx.fillStyle = COLORS.text;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Eat the drifting light. Dodge the dark.', 640, 360);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('Mouse or WASD to swim  •  Click or SPACE to dash  •  P pause  •  M mute', 640, 420);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press ENTER or CLICK to start', 640, 500);
  if (opts && opts.best > 0) {
    ctx.fillStyle = COLORS.banner;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE ${opts.best}`, 640, 548);
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('3 lanterns. Lose one per hit. Clear each wave to go deeper.', 640, 620);
}

function drawGameOver(ctx, s, opts) {
  ctx.fillStyle = 'rgba(2,10,28,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255,93,93,0.5)';
  ctx.shadowBlur = 24;
  ctx.fillText('THE LIGHT FADES', 640, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('GAME OVER', 640, 300);
  ctx.fillStyle = COLORS.banner;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE ${s.score}`, 640, 392);
  ctx.fillStyle = COLORS.text;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`Reached wave ${s.wave}  •  ${s.motesEaten} motes eaten  •  Best combo x${Math.min(1 + Math.floor(s.bestCombo / 10), 5)} (${s.bestCombo} streak)`, 640, 448);
  if (opts && opts.best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`Best score ${opts.best}`, 640, 492);
  }
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press R or CLICK to swim again', 640, 560);
}
