// Tiny Web Audio synth for "tap to hear": scale notes and whole chords.
// One shared AudioContext, created on the first tap (browsers need a gesture).

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(ctx: AudioContext, midi: number, at: number, peak: number, length: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

/** One note, like a key press. */
export function playMidi(midi: number) {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, midi, ctx.currentTime, 0.28, 0.9);
}

/** A chord, rolled gently from the bottom so you hear each note land. */
export function playChord(midis: number[]) {
  const ctx = getCtx();
  if (!ctx || midis.length === 0) return;
  const now = ctx.currentTime;
  // Quieter per note as the chord gets thicker, so a 13th isn't louder than a triad.
  const peak = Math.min(0.22, 0.6 / midis.length);
  [...midis].sort((a, b) => a - b).forEach((m, i) => tone(ctx, m, now + i * 0.028, peak, 1.6));
}
