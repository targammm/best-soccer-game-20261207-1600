// The HUD: a big high-contrast scoreboard (score + clock + half),
// goal banners, the commentary ticker, and the title / pause /
// half-time / full-time screens. Everything is drawn on the canvas so
// screenshots carry it all in one frame.
import { TEAMS, VIEW } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawScoreboard(ctx, world) {
  const w = 640;
  const h = 64;
  const x = (VIEW.w - w) / 2;
  const y = 18;
  ctx.fillStyle = 'rgba(8,10,14,0.92)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Home side: kit chip + short name + score.
  ctx.fillStyle = TEAMS.home.kit;
  ctx.fillRect(x + 12, y + 10, 26, 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS.home.short, x + 46, y + h / 2 + 1);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(world.score.home), x + 172, y + h / 2 + 1);
  ctx.fillText('–', x + 208, y + h / 2);
  ctx.fillText(String(world.score.away), x + 244, y + h / 2 + 1);
  // Clock + half, centre of the board.
  ctx.font = 'bold 26px system-ui, monospace';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(world.clockText(), x + 340, y + 22);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  const half = world.phase === 'fulltime' ? 'FULL TIME' : world.half === 1 ? '1ST HALF' : '2ND HALF';
  ctx.fillText(half, x + 340, y + 48);
  // Away side: score + short name + kit chip.
  ctx.textAlign = 'right';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(TEAMS.away.short, x + w - 46, y + h / 2 + 1);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.fillRect(x + w - 38, y + 10, 26, 44);
  // Shots + passes sit under the board, clear of every other element.
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`Shots ${world.shots.home}–${world.shots.away}    Passes ${world.passes.home}–${world.passes.away}`, VIEW.w / 2, y + h + 12);
}

export function drawBanner(ctx, world) {
  if (!world.banner || world.bannerT <= 0) return;
  const alpha = Math.min(1, world.bannerT);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = VIEW.w / 2;
  const cy = 300;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText(world.banner, cx, cy);
  ctx.fillStyle = world.phase === 'goal' ? '#ffd23e' : '#ffffff';
  ctx.fillText(world.banner, cx, cy);
  ctx.restore();
}

export function drawTicker(ctx, text) {
  ctx.fillStyle = 'rgba(8,10,14,0.85)';
  ctx.fillRect(0, VIEW.h - 26, VIEW.w, 26);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVE', 16, VIEW.h - 13);
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(text, 70, VIEW.h - 13);
}

export function drawHelp(ctx) {
  // A dark pill over the bottom stand keeps the keys readable.
  const text = 'WASD / Arrows move · Shift sprint · X pass · Space shoot · Click: pass / shoot · C switch player · M mute';
  ctx.font = '13px system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(8,10,14,0.75)';
  roundRect(ctx, VIEW.w / 2 - tw / 2 - 14, VIEW.h - 88, tw + 28, 24, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.w / 2, VIEW.h - 76);
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(6,8,12,0.78)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent || '#ffd23e';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText(title, VIEW.w / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.w / 2, 320 + i * 32);
  });
}

// Small "you are here" chip above the controlled player is drawn in
// render; this helper draws the possession arrow instead.
export function drawPossession(ctx, world) {
  if (!world.owner) return;
  const p = world.owner;
  ctx.fillStyle = p.team === 'home' ? TEAMS.home.kit : TEAMS.away.kit;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 30);
  ctx.lineTo(p.x - 7, p.y - 40);
  ctx.lineTo(p.x + 7, p.y - 40);
  ctx.closePath();
  ctx.fill();
}

export function drawTitle(ctx, world) {
  overlay(ctx, 'POCKET STRIKERS', [
    'Ember FC vs Tide FC — five-a-side, two halves, one trophy.',
    'Pass to build, sprint to break the press, shoot to rise.',
    '',
    'Press ENTER or click to kick off',
  ]);
}

export function drawPaused(ctx) {
  overlay(ctx, 'PAUSED', ['Press Esc or P to resume', 'M toggles sound'], '#ffffff');
}

export function drawHalfTime(ctx, world) {
  overlay(ctx, 'HALF TIME', [
    `${TEAMS.home.name} ${world.score.home} - ${world.score.away} ${TEAMS.away.name}`,
    `Shots ${world.shots.home}–${world.shots.away}   Passes ${world.passes.home}–${world.passes.away}`,
    '',
    'Second half starts shortly…',
  ], '#ffffff');
}

export function drawFullTime(ctx, world) {
  const winner = world.score.home === world.score.away
    ? 'It ends level at Pocket Park.'
    : `${world.score.home > world.score.away ? TEAMS.home.name : TEAMS.away.name} take the spoils.`;
  overlay(ctx, 'FULL TIME', [
    `${TEAMS.home.name} ${world.score.home} - ${world.score.away} ${TEAMS.away.name}`,
    winner,
    `Shots ${world.shots.home}–${world.shots.away}   Passes ${world.passes.home}–${world.passes.away}`,
    '',
    'Press any key to play again',
  ]);
}
