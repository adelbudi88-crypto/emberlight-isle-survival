// Procedural sound: every effect is a short oscillator blip made at run time,
// so the game ships no audio files and loads nothing over the network.
// Sound starts only after the player's first gesture (the browser's rule).
export function createAudio() {
  let context = null;
  let enabled = true;
  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
    } catch {
      return null;
    }
    return context;
  }
  function blip(freq, dur, type, gain, slideTo) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') return;
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      amp.gain.setValueAtTime(gain || 0.08, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // Sound is garnish: a failure here must never stop the game.
    }
  }
  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function pickup() {
    blip(660, 0.12, 'sine', 0.07, 990);
  }
  function chop() {
    blip(180, 0.08, 'square', 0.05, 90);
  }
  function craft() {
    blip(520, 0.16, 'triangle', 0.08, 780);
  }
  function hit() {
    blip(140, 0.2, 'sawtooth', 0.09, 60);
  }
  function eat() {
    blip(440, 0.1, 'sine', 0.06, 660);
  }
  function howl() {
    blip(320, 0.7, 'sine', 0.04, 520);
  }
  function toggle() {
    enabled = !enabled;
    return enabled;
  }
  return { unlock, pickup, chop, craft, hit, eat, howl, toggle };
}
