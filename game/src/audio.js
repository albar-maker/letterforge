// LETTERFORGE — every sound is synthesized with WebAudio: no audio files,
// no network, nothing to load. The context is created on the first user
// gesture (browsers forbid it before one) and every cue is a short envelope.

import { MUTE_KEY } from './config.js';

const NOTES = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, E5: 659.25, G5: 783.99 };

export function createAudio() {
  let context = null;
  let muted = false;
  try {
    muted = window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    muted = false;
  }

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  /** One note: a triangle wave that fades out over `seconds`. */
  function tone(freq, at, seconds, volume, type = 'triangle') {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime + at);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + seconds + 0.05);
  }

  function play(notes, step = 0.07, volume = 0.16) {
    notes.forEach((freq, i) => tone(freq, i * step, 0.22, volume));
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      try {
        window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      } catch {
        // Storage off: mute lasts this visit only.
      }
      return muted;
    },
    unlock() {
      ensure();
    },
    click() {
      tone(NOTES.E5, 0, 0.06, 0.08, 'sine');
    },
    tile() {
      tone(NOTES.G4, 0, 0.08, 0.12, 'sine');
    },
    forge() {
      play([NOTES.C4, NOTES.E4, NOTES.G4, NOTES.C5], 0.06, 0.16);
    },
    perfect() {
      play([NOTES.C4, NOTES.E4, NOTES.G4, NOTES.C5, NOTES.E5, NOTES.G5], 0.08, 0.18);
    },
    riddle() {
      play([NOTES.A4, NOTES.C5, NOTES.E5], 0.09, 0.14);
    },
    level() {
      play([NOTES.G4, NOTES.A4, NOTES.B4, NOTES.C5], 0.07, 0.15);
    },
    error() {
      tone(140, 0, 0.18, 0.12, 'sawtooth');
      tone(110, 0.09, 0.2, 0.1, 'sawtooth');
    },
    tick() {
      tone(NOTES.A4, 0, 0.05, 0.07, 'sine');
    },
    over() {
      play([NOTES.E4, NOTES.D4, NOTES.C4, NOTES.G4], 0.14, 0.15);
    },
  };
}
