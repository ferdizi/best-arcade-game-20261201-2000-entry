// GLOWTIDE — audio.js
// All sound is synthesized with WebAudio: no audio files, nothing fetched.
// Created lazily on the first user gesture (browsers block audio before it).

export function createAudio() {
  let ctx = null;
  let muted = false;
  let padNodes = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.16, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, delay) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
  }

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume();
    },
    setMuted(m) {
      muted = m;
      if (muted) this.stopPad();
    },
    isMuted() {
      return muted;
    },
    // Collect blip: pitch climbs with the combo so streaks sound rewarding.
    collect(combo) {
      const base = 620 + Math.min(combo, 12) * 42;
      tone(base, 0.12, 'sine', 0.18, base * 1.5);
      tone(base * 2, 0.08, 'triangle', 0.06, base * 2.4, 0.02);
    },
    dash() {
      noise(0.22, 0.16, 2600);
      tone(320, 0.18, 'sawtooth', 0.05, 720);
    },
    hit() {
      tone(150, 0.3, 'square', 0.22, 55);
      noise(0.25, 0.24, 300);
    },
    waveClear() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, null, i * 0.09));
    },
    gameOver() {
      const notes = [392, 330, 262, 196];
      notes.forEach((f, i) => tone(f, 0.4, 'triangle', 0.16, null, i * 0.16));
    },
    start() {
      tone(440, 0.14, 'triangle', 0.16, 660);
      tone(660, 0.2, 'triangle', 0.14, 880, 0.1);
    },
    // Soft ambient pad while playing: two detuned sines, very quiet.
    startPad() {
      if (muted || padNodes) return;
      const c = ensure();
      if (!c) return;
      const gain = c.createGain();
      gain.gain.value = 0.035;
      gain.connect(c.destination);
      const o1 = c.createOscillator();
      o1.type = 'sine';
      o1.frequency.value = 110;
      const o2 = c.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = 164.8;
      o1.connect(gain);
      o2.connect(gain);
      o1.start();
      o2.start();
      padNodes = { gain, o1, o2 };
    },
    stopPad() {
      if (!padNodes) return;
      try {
        padNodes.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1);
        padNodes.o1.stop(ctx.currentTime + 0.5);
        padNodes.o2.stop(ctx.currentTime + 0.5);
      } catch {
        // Audio already torn down; nothing to stop.
      }
      padNodes = null;
    },
  };
}
