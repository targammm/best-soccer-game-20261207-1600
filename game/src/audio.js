// All sound is synthesised with WebAudio — no audio files, no network.
// Kick thump, referee whistle, crowd roar and UI clicks, each built
// from oscillators and filtered noise.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let crowdGain = null;
  let crowdSrc = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch {
        return null;
      }
      // A bed of looped brown-ish noise sits under play at low volume;
      // goal moments push its gain up for the roar.
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      crowdSrc = ctx.createBufferSource();
      crowdSrc.buffer = buf;
      crowdSrc.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 420;
      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.015;
      crowdSrc.connect(filt).connect(crowdGain).connect(ctx.destination);
      crowdSrc.start();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function blip(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.015;
      return muted;
    },
    isMuted() {
      return muted;
    },
    kick(power) {
      blip(150, 0.12, 'sine', 0.5, 55);
      blip(900 + power * 500, 0.06, 'triangle', 0.12, 300);
    },
    bounce() {
      blip(220, 0.07, 'sine', 0.18, 110);
    },
    click() {
      blip(660, 0.05, 'square', 0.06);
    },
    post() {
      blip(300, 0.18, 'triangle', 0.3, 140);
      blip(1800, 0.1, 'square', 0.08, 900);
    },
    whistle(long) {
      const c = ensure();
      if (!c || muted) return;
      const times = long ? [0, 0.35, 0.7] : [0];
      for (const t of times) {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'square';
        o.frequency.value = 2350;
        const start = c.currentTime + t;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
        g.gain.setValueAtTime(0.14, start + 0.22);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
        o.connect(g).connect(c.destination);
        o.start(start);
        o.stop(start + 0.32);
      }
    },
    cheer(big) {
      const c = ensure();
      if (!c || muted || !crowdGain) return;
      const now = c.currentTime;
      crowdGain.gain.cancelScheduledValues(now);
      crowdGain.gain.setValueAtTime(crowdGain.gain.value, now);
      crowdGain.gain.linearRampToValueAtTime(big ? 0.5 : 0.22, now + 0.25);
      crowdGain.gain.exponentialRampToValueAtTime(0.03, now + 2.8);
      blip(520, 0.5, 'sine', 0.1, 780);
      blip(780, 0.5, 'sine', 0.08, 1040);
    },
    excite(level) {
      if (!crowdGain || muted) return;
      crowdGain.gain.value = 0.015 + level * 0.05;
    },
  };
}
