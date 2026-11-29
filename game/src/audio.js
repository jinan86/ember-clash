// Synthesised sound effects with plain WebAudio — no audio files, no network.
// One job: short, punchy sounds for hits, blocks, jumps, specials, bells and KO.
export function makeAudio() {
  let ctx = null;
  let muted = false;

  function context() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = context();
    if (!ac || ac.state === 'suspended') return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ac.currentTime + dur);
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur + 0.02);
    } catch { /* sound is decoration; never break the game */ }
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const ac = context();
    if (!ac || ac.state === 'suspended') return;
    try {
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start();
    } catch { /* decoration only */ }
  }

  return {
    unlock() { const ac = context(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    jab() { noise(0.07, 0.25, 1800); tone(180, 0.07, 'square', 0.12, 90); },
    heavy() { noise(0.12, 0.4, 900); tone(120, 0.14, 'square', 0.2, 50); },
    block() { tone(620, 0.06, 'triangle', 0.16, 480); noise(0.04, 0.12, 3200); },
    whiff() { noise(0.08, 0.1, 2400); },
    jump() { tone(280, 0.12, 'sine', 0.1, 520); },
    dash() { noise(0.09, 0.14, 3000); },
    special() { tone(880, 0.18, 'sawtooth', 0.12, 220); noise(0.16, 0.16, 2600); },
    hit() { noise(0.09, 0.35, 1400); tone(150, 0.1, 'square', 0.18, 70); },
    ko() { noise(0.5, 0.5, 500); tone(90, 0.5, 'sawtooth', 0.25, 30); tone(440, 0.4, 'sine', 0.12, 660); },
    bell() { tone(1175, 0.5, 'sine', 0.2); tone(1568, 0.4, 'sine', 0.12); },
    round() { tone(784, 0.18, 'triangle', 0.2); tone(1047, 0.3, 'triangle', 0.2); },
  };
}
