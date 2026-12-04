let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playBeep(freq = 660, durationMs = 90, volume = 0.08) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + durationMs / 1000);
}

export function playRevealChime() {
  playBeep(523.25, 110, 0.08);
  setTimeout(() => playBeep(659.25, 110, 0.08), 90);
  setTimeout(() => playBeep(783.99, 180, 0.1), 180);
}

export function playLeaderboardFanfare() {
  playBeep(523.25, 100, 0.08);
  setTimeout(() => playBeep(659.25, 100, 0.08), 100);
  setTimeout(() => playBeep(783.99, 120, 0.08), 200);
  setTimeout(() => playBeep(1046.5, 260, 0.1), 320);
}
