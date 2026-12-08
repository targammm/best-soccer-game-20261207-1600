// Screenshot presets: ?shot=1..4 stages a real, deterministic match
// state and lets the autopilot play it for real — no posed fake frame.
// window.__shotReady flips true once the moment has settled on screen.
// ?autoplay=1 runs the same autopilot with no staging (demo mode).
import { MATCH, SHOT_PRESETS } from './config.js';

export function readParams() {
  const q = new URLSearchParams(window.location.search);
  const shot = Number.parseInt(q.get('shot') || '', 10);
  return {
    shot: shot >= 1 && shot <= 4 ? shot : 0,
    autoplay: q.get('autoplay') === '1' || shot >= 1,
  };
}

function setClock(world, minute) {
  const half = minute > 45 ? 2 : 1;
  const inHalf = minute - (half - 1) * 45;
  world.half = half;
  world.clock = (inHalf / 45) * MATCH.halfSeconds;
}

function find(world, team, role) {
  return world.players.find((p) => p.team === team && p.role === role);
}

function stageClimax(world) {
  const preset = SHOT_PRESETS[1];
  world.score = { home: preset.score[0], away: preset.score[1] };
  world.shots = { home: 8, away: 5 };
  world.passes = { home: 96, away: 88 };
  setClock(world, preset.minute);
  world.phase = 'play';
  world.excitement = 0.85;
  const shooter = find(world, 'home', 'FW');
  const keeper = find(world, 'away', 'GK');
  const defender = find(world, 'away', 'DF');
  shooter.x = 880;
  shooter.y = 340;
  shooter.vx = 90;
  shooter.vy = 15;
  shooter.stamina = 62;
  // The shot is already travelling: rising ball, on target, keeper
  // diving across but beaten to the far corner.
  const ball = world.ball;
  ball.x = 920;
  ball.y = 344;
  ball.z = 16;
  ball.vz = 170;
  ball.vx = 820;
  ball.vy = 70;
  ball.spin = 2;
  world.owner = null;
  world.lastTouch = shooter;
  keeper.x = 1152;
  keeper.y = 296;
  keeper.vx = -60;
  keeper.vy = 80;
  defender.x = 1080;
  defender.y = 420;
  const mate = find(world, 'home', 'MF');
  mate.x = 760;
  mate.y = 300;
  mate.stamina = 48;
  const mate2 = find(world, 'home', 'DF');
  mate2.x = 620;
  mate2.y = 430;
}

function stageBuildup(world) {
  const preset = SHOT_PRESETS[2];
  world.score = { home: preset.score[0], away: preset.score[1] };
  world.shots = { home: 2, away: 1 };
  world.passes = { home: 34, away: 29 };
  setClock(world, preset.minute);
  world.phase = 'play';
  world.excitement = 0.45;
  const carrier = find(world, 'home', 'MF');
  carrier.x = 600;
  carrier.y = 360;
  world.ball.x = 600;
  world.ball.y = 360;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.owner = carrier;
  world.lastTouch = carrier;
  world.controlled = carrier;
  const fw = find(world, 'home', 'FW');
  fw.x = 830;
  fw.y = 290;
  const presser = find(world, 'away', 'MF');
  presser.x = 648;
  presser.y = 348;
  const winger = find(world, 'home', 'DF');
  winger.x = 480;
  winger.y = 200;
}

function stageKickoff(world) {
  const preset = SHOT_PRESETS[3];
  world.score = { home: preset.score[0], away: preset.score[1] };
  setClock(world, preset.minute);
  world.phase = 'play';
  world.excitement = 0.3;
  world.startHalf(1, 'home');
  setClock(world, preset.minute);
}

function stageFullTime(world) {
  const preset = SHOT_PRESETS[4];
  world.score = { home: preset.score[0], away: preset.score[1] };
  world.shots = { home: 11, away: 8 };
  world.passes = { home: 142, away: 128 };
  setClock(world, preset.minute);
  world.phase = 'fulltime';
  world.phaseT = 0;
  world.excitement = 0.7;
  world.setBanner(`EMBER FC WIN ${world.score.home} - ${world.score.away}`, 999);
}

export function setupShots(world) {
  const params = readParams();
  let readyAt = Infinity;
  let frame = 0;
  let staged = false;

  if (params.shot >= 1) {
    const stage = { 1: stageClimax, 2: stageBuildup, 3: stageKickoff, 4: stageFullTime }[params.shot];
    stage(world);
    staged = true;
    // Climax: catch the ball a dozen frames in, still rising, just
    // short of the line. Kick-off waits out its banner first. The
    // rest: let the autopilot shape play for a beat.
    readyAt = params.shot === 1 ? 12 : params.shot === 3 ? 115 : 50;
    window.__shotReady = false;
  } else {
    window.__shotReady = false;
  }

  return {
    autopilot: params.autoplay,
    staged,
    shot: params.shot,
    tick() {
      frame += 1;
      if (frame >= readyAt && !window.__shotReady) {
        window.__shotReady = true;
        window.__shotState = {
          shot: params.shot,
          score: { ...world.score },
          minute: world.minute(),
          phase: world.phase,
          ball: { x: Math.round(world.ball.x), y: Math.round(world.ball.y), z: Math.round(world.ball.z) },
        };
      }
      return window.__shotReady;
    },
  };
}
