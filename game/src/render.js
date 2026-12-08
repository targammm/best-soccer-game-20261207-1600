// Everything the eye sees: striped pitch with marked areas, goals and
// nets, kits with numbers, a ball that reads at speed (shadow stays on
// the turf while a shot rises), and the stands around it.
import { COLORS, GOAL, PITCH, PLAYER, TEAMS, VIEW } from './config.js';

function drawPitch(ctx, time) {
  // Mow stripes.
  const stripeW = PITCH.w / 12;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.grassA : COLORS.grassB;
    ctx.fillRect(PITCH.x + i * stripeW, PITCH.y, stripeW + 1, PITCH.h);
  }
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 3;
  // Outer boundary.
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty + six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), PITCH.y + PITCH.h / 2 - 120, 150, 240);
    ctx.strokeRect(Math.min(x0, x0 + dir * 62), PITCH.y + PITCH.h / 2 - 62, 62, 124);
    ctx.beginPath();
    ctx.arc(x0 + dir * 104, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(x0, side === 0 ? PITCH.y : PITCH.y, 12, 0, Math.PI / 2);
    ctx.stroke();
  }
  // Corner flags.
  ctx.fillStyle = '#ffd23e';
  for (const [cx, cy] of [
    [PITCH.x, PITCH.y], [PITCH.x + PITCH.w, PITCH.y],
    [PITCH.x, PITCH.y + PITCH.h], [PITCH.x + PITCH.w, PITCH.y + PITCH.h],
  ]) {
    ctx.fillRect(cx - 1, cy - 16, 2, 16);
    ctx.beginPath();
    ctx.moveTo(cx + 1, cy - 16);
    ctx.lineTo(cx + 13, cy - 12);
    ctx.lineTo(cx + 1, cy - 8);
    ctx.fill();
  }
}

function drawGoal(ctx, side) {
  const cy = PITCH.y + PITCH.h / 2;
  const x0 = side === 'left' ? PITCH.x : PITCH.x + PITCH.w;
  const dir = side === 'left' ? -1 : 1;
  // Net: translucent white box behind the line.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(Math.min(x0, x0 + dir * GOAL.depth), cy - GOAL.half, GOAL.depth, GOAL.half * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x0 + dir * ((GOAL.depth / 4) * i), cy - GOAL.half);
    ctx.lineTo(x0 + dir * ((GOAL.depth / 4) * i), cy + GOAL.half);
    ctx.stroke();
  }
  // Posts + crossbar in white.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x0, cy - GOAL.half);
  ctx.lineTo(x0 + dir * GOAL.depth, cy - GOAL.half);
  ctx.lineTo(x0 + dir * GOAL.depth, cy + GOAL.half);
  ctx.lineTo(x0, cy + GOAL.half);
  ctx.stroke();
}

function drawPlayer(ctx, p, world, time) {
  const isControlled = world.controlled === p;
  const hasBall = world.owner === p;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 9, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring, pulsing gently.
  if (isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.65 + 0.3 * Math.sin(time * 5);
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Body: kit circle with trim ring + number.
  ctx.fillStyle = p.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius - 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Stamina bar under tired players (and always under the carrier).
  if (p.stamina < 70 || hasBall) {
    const w = 30;
    const frac = p.stamina / 100;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - w / 2, p.y + PLAYER.radius + 4, w, 5);
    ctx.fillStyle = frac > 50 ? '#7ee787' : frac > 25 ? '#ffd23e' : '#ff5c5c';
    ctx.fillRect(p.x - w / 2, p.y + PLAYER.radius + 4, w * frac, 5);
  }
  // Ball-carrier marker: small white dot above.
  if (hasBall) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y - PLAYER.radius - 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStands(ctx, crowd, world, time) {
  // Dark stands + ad boards frame the pitch, top and bottom.
  ctx.fillStyle = COLORS.stand;
  ctx.fillRect(0, 0, VIEW.w, 100);
  ctx.fillRect(0, VIEW.h - 100, VIEW.w, 100);
  // Ad boards: home red, away blue, alternating.
  const ads = ['POCKET PARK', 'EMBER COLA', 'TIDE SPORT', 'MAKE.FUN', 'STRIKER ENERGY'];
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e23b3b' : '#2f6fe0';
    ctx.fillRect(20 + i * 126, 100, 122, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ads[i % ads.length], 20 + i * 126 + 61, 108);
  }
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f6fe0' : '#e23b3b';
    ctx.fillRect(20 + i * 126, VIEW.h - 116, 122, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ads[(i + 2) % ads.length], 20 + i * 126 + 61, VIEW.h - 108);
  }
  const wave = world.goalFlash > 0 ? world.goalFlash : 0;
  crowd.draw(ctx, world.excitement, wave, time);
  // Flags along the top stand.
  for (const f of crowd.flags) {
    ctx.fillStyle = f.home ? TEAMS.home.kit : TEAMS.away.kit;
    ctx.fillRect(f.x, 22, 3, 26);
    ctx.beginPath();
    ctx.moveTo(f.x + 3, 22);
    ctx.lineTo(f.x + 26, 28 + Math.sin(time * 3 + f.x) * 2);
    ctx.lineTo(f.x + 3, 34);
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  // Shadow stays on the turf; the ball lifts with z, so a shot visibly rises.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, 9 - Math.min(4, ball.z * 0.12), 4.5 - Math.min(2, ball.z * 0.06), 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z;
  const r = 8 + Math.min(3, ball.z * 0.09);
  // Speed streak when the ball is travelling fast: a short tail along
  // its direction, never longer than 30 px.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 250) {
    const nx = ball.vx / speed;
    const ny = ball.vy / speed;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x - nx * 30, by - ny * 30);
    ctx.lineTo(ball.x - nx * 10, by - ny * 10);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, by, r, 0, Math.PI * 2);
  ctx.stroke();
  // Pentagon patches rotate with the spin so motion reads.
  ctx.fillStyle = '#1c1c1c';
  for (let i = 0; i < 3; i++) {
    const a = ball.spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * r * 0.5, by + Math.sin(a) * r * 0.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// One frame: stands, pitch, goals, players (sorted by y), ball.
export function render(ctx, world, crowd, time) {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#17351d';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawStands(ctx, crowd, world, time);
  drawPitch(ctx, time);
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');
  const sorted = world.players.slice().sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, world, time);
  drawBall(ctx, world.ball);
  // Goal flash: a white pulse over the pitch on the goal frame.
  if (world.goalFlash > 0.25) {
    ctx.fillStyle = `rgba(255,255,255,${(world.goalFlash - 0.25) * 0.25})`;
    ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  }
}
