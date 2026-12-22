// Synthesized sound: engine hum, drift squeal, item jingles and a
// pentatonic sunset loop. Web Audio only — no audio files, no network.

export function createAudio() {
  return {
    ctx: null, master: null, engine: null, engineGain: null,
    drift: null, driftGain: null, muted: false, musicTimer: 0, note: 0,
  };
}

export function unlockAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ctx = new AC();
  audio.ctx = ctx;
  audio.master = ctx.createGain();
  audio.master.gain.value = audio.muted ? 0 : 0.5;
  audio.master.connect(ctx.destination);

  // Engine: two detuned saws through a low-pass, pitch follows speed.
  audio.engineGain = ctx.createGain();
  audio.engineGain.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  audio.engine = [0, 7].map((detune) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 70;
    osc.detune.value = detune;
    osc.connect(filter);
    osc.start();
    return osc;
  });
  filter.connect(audio.engineGain);
  audio.engineGain.connect(audio.master);

  // Drift squeal: filtered noise, only while sliding.
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 1400;
  band.Q.value = 6;
  audio.driftGain = ctx.createGain();
  audio.driftGain.gain.value = 0;
  source.connect(band);
  band.connect(audio.driftGain);
  audio.driftGain.connect(audio.master);
  source.start();
}

function tone(audio, freq, dur, type = 'sine', vol = 0.22, slideTo = null, delay = 0) {
  if (!audio.ctx) return;
  const ctx = audio.ctx;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  click: (a) => tone(a, 660, 0.09, 'triangle', 0.2, 990),
  countBeep: (a) => tone(a, 440, 0.16, 'square', 0.14),
  goBeep: (a) => { tone(a, 880, 0.42, 'square', 0.18); tone(a, 1320, 0.42, 'triangle', 0.14); },
  pickup: (a) => [784, 988, 1319].forEach((f, i) => tone(a, f, 0.14, 'triangle', 0.2, null, i * 0.07)),
  roulette: (a) => tone(a, 520 + Math.random() * 500, 0.06, 'square', 0.07),
  boost: (a) => tone(a, 240, 0.5, 'sawtooth', 0.16, 1180),
  pad: (a) => tone(a, 420, 0.34, 'triangle', 0.2, 1260),
  shield: (a) => tone(a, 520, 0.4, 'sine', 0.22, 1040),
  drop: (a) => tone(a, 300, 0.22, 'triangle', 0.18, 150),
  spin: (a) => tone(a, 900, 0.7, 'square', 0.13, 180),
  bump: (a) => tone(a, 130, 0.16, 'square', 0.2, 70),
  lap: (a) => [659, 880].forEach((f, i) => tone(a, f, 0.2, 'triangle', 0.2, null, i * 0.12)),
  finalLap: (a) => [659, 880, 1319].forEach((f, i) => tone(a, f, 0.24, 'triangle', 0.22, null, i * 0.13)),
  finish: (a) => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(a, f, 0.34, 'triangle', 0.24, null, i * 0.16)),
  driftReady: (a) => tone(a, 1568, 0.16, 'triangle', 0.16),
};

// Called every frame: engine pitch, drift noise, and the music loop
// (a slow gamelan-flavoured pentatonic pattern, original to this game).
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
const MELODY = [4, -1, 5, 4, 2, -1, 4, 7, 5, 4, 2, 1, 2, -1, 0, -1];
export function updateAudio(audio, dt, speedPercent, drifting, racing) {
  if (!audio.ctx) return;
  const t = audio.ctx.currentTime;
  const rpm = 62 + speedPercent * 235;
  for (const osc of audio.engine) osc.frequency.setTargetAtTime(rpm, t, 0.05);
  audio.engineGain.gain.setTargetAtTime(racing ? 0.045 + speedPercent * 0.05 : 0, t, 0.09);
  audio.driftGain.gain.setTargetAtTime(drifting ? 0.055 : 0, t, 0.06);
  if (!racing) return;
  audio.musicTimer -= dt;
  if (audio.musicTimer <= 0) {
    audio.musicTimer = 0.34;
    const step = MELODY[audio.note % MELODY.length];
    audio.note++;
    if (step >= 0) tone(audio, SCALE[step], 0.5, 'sine', 0.055);
    if (audio.note % 8 === 0) tone(audio, 131, 1.1, 'triangle', 0.07);
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}
