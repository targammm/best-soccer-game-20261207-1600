// Movement and collision for the ball and the players: pure functions
// over plain state, so the world can step them without any DOM.
import { BALL, GOAL, PITCH, PLAYER } from './config.js';

export function clampToPitch(p, r) {
  p.x = Math.max(PITCH.x + r, Math.min(PITCH.x + PITCH.w - r, p.x));
  p.y = Math.max(PITCH.y + r, Math.min(PITCH.y + PITCH.h - r, p.y));
}

export function stepPlayer(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (Math.hypot(p.vx, p.vy) < 2) {
    p.vx = 0;
    p.vy = 0;
  }
  clampToPitch(p, PLAYER.radius);
}

// Drive a player toward a target point. Velocity eases toward the
// target speed (px/s), so movement accelerates smoothly instead of
// snapping. Sprint costs stamina; a tired player tops out at walk
// speed. Returns true while sprinting.
export function chase(p, tx, ty, sprint, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    // Arrived: bleed speed off instead of orbiting the spot.
    p.vx *= 0.8;
    p.vy *= 0.8;
    return false;
  }
  const tired = p.stamina < 25;
  const speed = sprint && !tired ? PLAYER.sprint : PLAYER.walk;
  const want = sprint && !tired;
  const k = Math.min(1, 10 * dt);
  p.vx += ((dx / d) * speed - p.vx) * k;
  p.vy += ((dy / d) * speed - p.vy) * k;
  if (want) p.stamina = Math.max(0, p.stamina - PLAYER.staminaDrain * dt);
  return want;
}

export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= BALL.friction;
  ball.vy *= BALL.friction;
  if (Math.hypot(ball.vx, ball.vy) < BALL.stop) {
    ball.vx = 0;
    ball.vy = 0;
  }
  // Height (z) is only for shots: it rises, then falls back to the turf.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 550 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.004;
}

// Returns 'home' | 'away' when the ball fully crosses a goal line
// inside the mouth, 'post' when it clips a post, 'out' on a side
// touchline crossing, null while play continues.
export function ballOutcome(ball) {
  const cy = PITCH.y + PITCH.h / 2;
  const top = cy - GOAL.half;
  const bottom = cy + GOAL.half;
  if (ball.x < PITCH.x - GOAL.depth) {
    if (ball.y > top && ball.y < bottom) return 'away';
    return 'out';
  }
  if (ball.x > PITCH.x + PITCH.w + GOAL.depth) {
    if (ball.y > top && ball.y < bottom) return 'home';
    return 'out';
  }
  if (ball.y < PITCH.y - BALL.radius || ball.y > PITCH.y + PITCH.h + BALL.radius) {
    return 'out';
  }
  // Posts: the ball bounces off the two mouth corners.
  for (const px of [PITCH.x, PITCH.x + PITCH.w]) {
    for (const py of [top, bottom]) {
      const dx = ball.x - px;
      const dy = ball.y - py;
      const d = Math.hypot(dx, dy);
      if (d < BALL.radius + 3 && d > 0.01) {
        ball.vx = (dx / d) * Math.abs(ball.vx) * 0.9 + (ball.vx >= 0 ? 1 : -1) * 0;
        ball.vy = (dy / d) * Math.abs(ball.vy) * 0.9;
        ball.x = px + (dx / d) * (BALL.radius + 3);
        ball.y = py + (dy / d) * (BALL.radius + 3);
        return 'post';
      }
    }
  }
  return null;
}

// Soft body contact: two players never overlap, and a player who
// runs into the ball nudges it along instead of passing through.
export function separatePlayers(list) {
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER.radius * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

export function playerTouchesBall(p, ball) {
  const dx = ball.x - p.x;
  const dy = ball.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d < PLAYER.radius + BALL.radius + 2 && d > 0.01) {
    ball.x = p.x + (dx / d) * (PLAYER.radius + BALL.radius + 2);
    ball.y = p.y + (dy / d) * (PLAYER.radius + BALL.radius + 2);
    return true;
  }
  return false;
}

// Keep the ball inside the pitch (except through the goal mouths).
export function containBall(ball) {
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = ball.y > cy - GOAL.half && ball.y < cy + GOAL.half;
  if (!inMouth) {
    if (ball.x < PITCH.x + BALL.radius) {
      ball.x = PITCH.x + BALL.radius;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
    if (ball.x > PITCH.x + PITCH.w - BALL.radius) {
      ball.x = PITCH.x + PITCH.w - BALL.radius;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
  }
  if (ball.y < PITCH.y + BALL.radius) {
    ball.y = PITCH.y + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > PITCH.y + PITCH.h - BALL.radius) {
    ball.y = PITCH.y + PITCH.h - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
}
