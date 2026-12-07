// Starfall Survey — sound, synthesized, no audio files.
// Everything is a WebAudio oscillator, so the game ships no samples and
// loads nothing: a soft thruster hum, a scan sweep, a discovery chime and
// a low warning tone. M toggles it; it starts only after the first user
// gesture, as browsers require.

export function createAudio() {
  return {
    ctx: null,
    muted: false,
    thrustGain: null,
    thrustOsc: null,
  };
}

function ensureContext(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
    return audio.ctx;
  } catch {
    return null;
  }
}

// Call from any user gesture (launch click, key press) to unlock sound.
export function unlockAudio(audio) {
  const ctx = ensureContext(audio);
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function blip(audio, freq, duration, type, volume, slideTo) {
  if (audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume || 0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  } catch {
    // Sound is garnish: a failure here must never break the game.
  }
}

export function playScanTick(audio) {
  blip(audio, 880, 0.08, 'square', 0.05);
}

export function playDiscovery(audio) {
  blip(audio, 523, 0.18, 'sine', 0.14);
  setTimeout(() => blip(audio, 784, 0.22, 'sine', 0.14), 110);
  setTimeout(() => blip(audio, 1047, 0.3, 'sine', 0.12), 230);
}

export function playWarning(audio) {
  blip(audio, 220, 0.25, 'sawtooth', 0.1, 160);
}

export function playClick(audio) {
  blip(audio, 660, 0.06, 'square', 0.06);
}

export function playDock(audio) {
  blip(audio, 392, 0.15, 'sine', 0.12);
  setTimeout(() => blip(audio, 587, 0.2, 'sine', 0.12), 120);
}

// The thruster hum follows the ship: on while thrusting, off otherwise.
export function setThrustSound(audio, on) {
  if (audio.muted) on = false;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  try {
    if (on && !audio.thrustOsc) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 62;
      gain.gain.value = 0.045;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      audio.thrustOsc = osc;
      audio.thrustGain = gain;
    } else if (!on && audio.thrustOsc) {
      audio.thrustOsc.stop();
      audio.thrustOsc = null;
      audio.thrustGain = null;
    }
  } catch {
    audio.thrustOsc = null;
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.muted) setThrustSound(audio, false);
  return audio.muted;
}
