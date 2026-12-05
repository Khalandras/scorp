export function playLedgerSealSound(): void {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  let ctx: AudioContext;
  try {
    ctx = new AudioCtx();
  } catch {
    return;
  }

  const now = ctx.currentTime;

  const bassOsc = ctx.createOscillator();
  const bassGain = ctx.createGain();
  bassOsc.type = "sawtooth";
  bassOsc.frequency.setValueAtTime(50, now);
  bassOsc.frequency.exponentialRampToValueAtTime(115, now + 0.85);
  bassGain.gain.setValueAtTime(0.01, now);
  bassGain.gain.linearRampToValueAtTime(0.14, now + 0.4);
  bassGain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.setValueAtTime(220, now);
  bassOsc.connect(lowpass).connect(bassGain).connect(ctx.destination);
  bassOsc.start(now);
  bassOsc.stop(now + 1.3);

  const pingOsc = ctx.createOscillator();
  const pingGain = ctx.createGain();
  pingOsc.type = "sine";
  pingOsc.frequency.setValueAtTime(750, now + 0.85);
  pingOsc.frequency.exponentialRampToValueAtTime(1850, now + 1.4);
  pingGain.gain.setValueAtTime(0.001, now + 0.85);
  pingGain.gain.linearRampToValueAtTime(0.11, now + 0.95);
  pingGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
  pingOsc.connect(pingGain).connect(ctx.destination);
  pingOsc.start(now + 0.85);
  pingOsc.stop(now + 1.55);

  const bufferSize = ctx.sampleRate * 1.6;
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    output[i] = Math.random() * 2 - 1;
  }
  const whiteNoise = ctx.createBufferSource();
  whiteNoise.buffer = noiseBuffer;

  const fireFilter = ctx.createBiquadFilter();
  fireFilter.type = "bandpass";
  fireFilter.frequency.setValueAtTime(380, now + 1.4);
  fireFilter.frequency.exponentialRampToValueAtTime(1450, now + 2.6);
  fireFilter.Q.value = 1.8;

  const fireGain = ctx.createGain();
  fireGain.gain.setValueAtTime(0.001, now + 1.4);
  fireGain.gain.linearRampToValueAtTime(0.22, now + 1.85);
  fireGain.gain.exponentialRampToValueAtTime(0.001, now + 2.85);

  whiteNoise.connect(fireFilter).connect(fireGain).connect(ctx.destination);
  whiteNoise.start(now + 1.4);
  whiteNoise.stop(now + 2.9);

  [2.85, 2.96].forEach((t, idx) => {
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = "triangle";
    thudOsc.frequency.setValueAtTime(idx === 0 ? 110 : 85, now + t);
    thudOsc.frequency.exponentialRampToValueAtTime(28, now + t + 0.35);
    thudGain.gain.setValueAtTime(0.28, now + t);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.38);
    thudOsc.connect(thudGain).connect(ctx.destination);
    thudOsc.start(now + t);
    thudOsc.stop(now + t + 0.4);
  });
}