// CROSSBLOOM — audio: tiny WebAudio bleeps, generated in code, no files.
// One clear job: a soft sound per action. Mute with M. Never throws: if the
// browser has no AudioContext (or it is blocked), every call is a no-op.

export function createAudio() {
  const audio = { ctx: null, muted: false };
  audio.ensure = () => {
    if (audio.ctx) return audio.ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      audio.ctx = new AC();
    } catch {
      audio.ctx = null;
    }
    return audio.ctx;
  };
  audio.blip = (freq, dur = 0.08, type = 'sine', vol = 0.05) => {
    if (audio.muted) return;
    const ctx = audio.ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // Silence is fine; the game never depends on sound.
    }
  };
  audio.plant = () => audio.blip(320, 0.09, 'triangle', 0.05);
  audio.water = () => audio.blip(520, 0.12, 'sine', 0.04);
  audio.harvest = () => { audio.blip(660, 0.08, 'triangle', 0.05); setTimeout(() => audio.blip(880, 0.1, 'triangle', 0.04), 60); };
  audio.coin = () => audio.blip(990, 0.07, 'sine', 0.04);
  audio.cross = () => { audio.blip(740, 0.1, 'sine', 0.05); setTimeout(() => audio.blip(1108, 0.14, 'sine', 0.04), 80); };
  audio.sleep = () => audio.blip(220, 0.2, 'sine', 0.04);
  audio.error = () => audio.blip(160, 0.12, 'square', 0.03);
  return audio;
}
