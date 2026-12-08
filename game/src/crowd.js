// The crowd: dots in the stands that idle, lean toward the action,
// and erupt when the ball crosses the line. Excitement is one number
// the world drives; the crowd turns it into motion.
import { PITCH, VIEW } from './config.js';

export function createCrowd(rng) {
  const dots = [];
  const stands = [
    { x: 30, y: 14, w: VIEW.w - 60, h: 76 },
    { x: 30, y: VIEW.h - 90, w: VIEW.w - 60, h: 76 },
  ];
  const palette = ['#ffd23e', '#ffffff', '#ff8a5c', '#7ec8ff', '#ff6b9d', '#c9f27e'];
  for (const s of stands) {
    for (let i = 0; i < 260; i++) {
      dots.push({
        x: s.x + rng.next() * s.w,
        y: s.y + rng.next() * s.h,
        color: palette[Math.floor(rng.next() * palette.length)],
        phase: rng.next() * Math.PI * 2,
        speed: 1.5 + rng.next() * 2.5,
        home: rng.next() < 0.5,
      });
    }
  }
  // A few home/away flags wave above the stands — cheap colour that
  // reads even when the sheet is shrunk to 768 wide.
  const flags = [];
  for (let i = 0; i < 14; i++) {
    flags.push({ x: 60 + i * 86, home: i % 2 === 0 });
  }

  return {
    dots,
    flags,
    // excitement 0..1, wave 0..1 (a goal wave sweeping the stands).
    draw(ctx, excitement, wave, time) {
      for (const d of dots) {
        // Idle sway; the bounce grows with excitement, and a goal wave
        // lifts each dot as it passes its x position.
        const bounce = Math.abs(Math.sin(time * d.speed + d.phase)) * (2 + excitement * 14);
        const waveLift = wave > 0 ? Math.max(0, Math.sin((d.x / VIEW.w) * Math.PI * 3 - wave * 12)) * 16 * wave : 0;
        ctx.fillStyle = d.color;
        ctx.globalAlpha = 0.55 + excitement * 0.45;
        ctx.beginPath();
        ctx.arc(d.x, d.y - bounce - waveLift, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  };
}
