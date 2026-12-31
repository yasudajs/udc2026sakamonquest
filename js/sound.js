let audioCtx = null;
let isMuted = false;

export function setMuted(muted) {
  isMuted = Boolean(muted);
}

export function getMuted() {
  return isMuted;
}

function getCtx() {
  if (isMuted) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(freq = 523.25, duration = 0.12, type = "sine", gainVal = 0.14) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Ignore Web Audio errors
  }
}

export function playTap() {
  playTone(587.33, 0.07, "triangle", 0.1);
}

export function playEncounter() {
  playTone(523.25, 0.1, "triangle", 0.14);
  setTimeout(() => playTone(659.25, 0.1, "triangle", 0.14), 90);
  setTimeout(() => playTone(783.99, 0.18, "triangle", 0.16), 180);
}

export function playGood() {
  playTone(659.25, 0.1, "sine", 0.14);
  setTimeout(() => playTone(880, 0.15, "sine", 0.14), 80);
}

export function playTryAgain() {
  playTone(330, 0.14, "sine", 0.1);
  setTimeout(() => playTone(293.66, 0.18, "sine", 0.1), 110);
}

export function playClear() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    setTimeout(() => playTone(n, 0.16, "triangle", 0.15), idx * 100);
  });
}

export function playMilestone() {
  const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
  notes.forEach((n, idx) => {
    setTimeout(() => playTone(n, 0.18, "triangle", 0.15), idx * 95);
  });
  setTimeout(() => playTone(1318.5, 0.34, "sine", 0.14), 500);
}

export function playGrandFanfare() {
  const melody = [
    { freq: 523.25, delay: 0, dur: 0.14 },
    { freq: 659.25, delay: 110, dur: 0.14 },
    { freq: 783.99, delay: 220, dur: 0.14 },
    { freq: 1046.5, delay: 340, dur: 0.24 },
    { freq: 783.99, delay: 560, dur: 0.14 },
    { freq: 1046.5, delay: 700, dur: 0.45 },
  ];
  melody.forEach(({ freq, delay, dur }) => {
    setTimeout(() => playTone(freq, dur, "triangle", 0.15), delay);
  });
  // 最後の和音
  setTimeout(() => {
    playTone(523.25, 0.5, "sine", 0.1);
    playTone(659.25, 0.5, "sine", 0.1);
    playTone(1318.5, 0.5, "sine", 0.11);
  }, 700);
}
