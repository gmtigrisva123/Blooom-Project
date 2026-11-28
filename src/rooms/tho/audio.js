/**
 * A soft synthesized companion for breathing: an airy noise "breath" that
 * opens as the lungs fill and closes as they empty, over a quiet two-note
 * pad. Generated live with Web Audio — no audio files to download.
 */
export function createBreathAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  // Airy noise through a band-pass whose centre follows the breath.
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    // Brown-ish noise: softer than white.
    last = (last + (Math.random() * 2 - 1) * 0.02) / 1.02;
    data[i] = last * 3.5;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  noise.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 0.7;
  band.frequency.value = 500;
  const air = ctx.createGain();
  air.gain.value = 0;
  noise.connect(band).connect(air).connect(master);

  // A low fifth, barely there, that brightens slightly on the inhale.
  const pad = ctx.createGain();
  pad.gain.value = 0.035;
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 600;
  const oscs = [196, 293.7].map((f) => {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    o.connect(tone);
    return o;
  });
  tone.connect(pad).connect(master);

  noise.start();
  oscs.forEach((o) => o.start());

  return {
    async start() {
      if (ctx.state === 'suspended') await ctx.resume();
      master.gain.setTargetAtTime(0.9, ctx.currentTime, 0.4);
    },
    /** level: lung fullness 0..1, moving: whether air is flowing now */
    set(level, moving) {
      const t = ctx.currentTime;
      band.frequency.setTargetAtTime(350 + level * 1100, t, 0.08);
      air.gain.setTargetAtTime(moving ? 0.1 + level * 0.06 : 0.015, t, 0.15);
      tone.frequency.setTargetAtTime(500 + level * 500, t, 0.2);
    },
    stop() {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    },
    close() {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      setTimeout(() => ctx.close().catch(() => {}), 400);
    }
  };
}
