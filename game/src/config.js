// GLOWTIDE — config.js
// Every tunable number of the game lives here, so balance is one file.

export const VIEW = { w: 1280, h: 800 };

export const COLORS = {
  waterTop: '#04122e',
  waterMid: '#071f42',
  waterBottom: '#020a1c',
  sand: '#0d2b4d',
  player: '#5ff2e6',
  playerGlow: 'rgba(95,242,230,0.35)',
  mote: '#ffd76a',
  moteGlow: 'rgba(255,215,106,0.45)',
  urchin: '#ff5d5d',
  urchinSpike: '#ff8a7a',
  eel: '#ff9f43',
  jelly: '#c77dff',
  jellyGlow: 'rgba(199,125,255,0.4)',
  text: '#eaf6ff',
  dim: '#8fb4d6',
  banner: '#ffd76a',
  danger: '#ff5d5d',
};

export const PLAYER = {
  radius: 19,
  // Mouse-follow: how fast Luma closes the gap to the pointer (per second).
  follow: 9.0,
  // Keyboard speed in px/s.
  keySpeed: 460,
  dashSpeed: 950,
  dashTime: 0.22,
  dashCooldown: 1.2,
  invulnAfterHit: 2.2,
  lightRadius: 170,
};

export const MOTE = {
  radius: 9,
  baseValue: 10,
  fallSpeed: 34,
  drift: 26,
  // Motes alive at once, grows slightly with the wave.
  aliveBase: 9,
  alivePerWave: 1,
  aliveMax: 16,
};

// Wave quota: motes to eat to clear wave n.
export function waveQuota(wave) {
  return 12 + wave * 4;
}

// Hazard counts alive at once, per wave.
export function hazardBudget(wave) {
  return {
    urchins: Math.min(3 + wave, 9),
    eels: wave >= 2 ? Math.min(wave - 1, 4) : 0,
    jellies: wave >= 3 ? Math.min(wave - 2, 4) : 0,
    eelSpeed: 135 + wave * 16,
    jellySpeed: 46 + wave * 6,
    surge: wave >= 4 ? 26 + wave * 6 : 0,
  };
}

export const COMBO = {
  // Every 10 motes eaten without a hit, multiplier steps up.
  step: 10,
  max: 5,
};

export const SCORE = {
  waveClearBonus: 250,
  dashCollectBonus: 5,
};

export const LIVES = 3;

// How long the wave-clear banner shows (seconds).
export const BANNER_TIME = 2.6;
