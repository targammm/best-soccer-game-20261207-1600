// The match itself: teams, clock, score, phases, and every action a
// player can take with the ball. The loop only calls step(); shots.js
// reaches in to stage its presets.
import { BALL, FORMATION, GOAL, MATCH, PITCH, PLAYER, TEAMS } from './config.js';
import { aiStep, bestPassTarget, tryTackle } from './ai.js';
import { ballOutcome, chase, containBall, playerTouchesBall, separatePlayers, stepBall, stepPlayer } from './physics.js';

export function createWorld(rng, audio, onEvent) {
  const world = {
    rng,
    phase: 'title', // title | play | goal | halftime | fulltime
    phaseT: 0,
    half: 1,
    clock: 0, // real seconds elapsed in this half
    score: { home: 0, away: 0 },
    shots: { home: 0, away: 0 },
    passes: { home: 0, away: 0 },
    players: [],
    ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0 },
    owner: null,
    controlled: null,
    lastTouch: null,
    scorer: null,
    banner: '',
    bannerT: 0,
    excitement: 0,
    goalFlash: 0,
    kickoffTeam: 'home',
  };

  function buildTeams() {
    world.players = [];
    let num = 1;
    for (const side of ['home', 'away']) {
      const team = TEAMS[side];
      FORMATION.forEach((f, i) => {
        world.players.push({
          id: `${side}-${i}`,
          team: side,
          role: f.role,
          num: num++,
          name: team.short,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          stamina: 100,
          cool: 0,
          tackleCool: 0,
          kit: f.role === 'GK' ? team.gkKit : team.kit,
          trim: team.trim,
        });
      });
    }
  }

  function placeForKickoff(kickoffSide) {
    const cx = PITCH.x + PITCH.w / 2;
    const cy = PITCH.y + PITCH.h / 2;
    for (const p of world.players) {
      const spot = FORMATION.find((f) => f.role === p.role);
      let fx = spot.x;
      if (p.team === 'away') fx = 1 - fx;
      p.x = PITCH.x + fx * PITCH.w;
      p.y = PITCH.y + spot.y * PITCH.h;
      p.vx = 0;
      p.vy = 0;
    }
    // The kickoff taker stands on the ball; the other forward waits.
    const taker = world.players.find((p) => p.team === kickoffSide && p.role === 'FW');
    taker.x = cx - 24;
    taker.y = cy;
    const mate = world.players.find((p) => p.team === kickoffSide && p.role === 'MF');
    mate.x = cx - 70;
    mate.y = cy + 40;
    world.ball.x = cx;
    world.ball.y = cy;
    world.ball.z = 0;
    world.ball.vx = 0;
    world.ball.vy = 0;
    world.ball.vz = 0;
    world.owner = taker;
    world.lastTouch = taker;
    world.controlled = taker;
  }

  function gameMinutes() {
    const total = (world.half - 1) * 45 + (world.clock / MATCH.halfSeconds) * 45;
    return Math.min(90, Math.floor(total));
  }

  function clockText() {
    const m = gameMinutes();
    const secs = Math.floor(((world.clock / MATCH.halfSeconds) * 45 - Math.floor((world.clock / MATCH.halfSeconds) * 45)) * 60);
    return `${String(m).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function setBanner(text, seconds) {
    world.banner = text;
    world.bannerT = seconds;
  }

  function doPass(from, target) {
    if (!target) return;
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = BALL.passSpeed;
    world.ball.vx = (dx / d) * speed;
    world.ball.vy = (dy / d) * speed;
    world.ball.vz = 0;
    world.owner = null;
    world.lastTouch = from;
    from.stamina = Math.max(0, from.stamina - PLAYER.staminaPassCost);
    world.passes[from.team] += 1;
    audio.kick(0.3);
    onEvent({ type: 'pass', from, to: target });
  }

  function doShoot(from, power, tx, ty) {
    const gx = from.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
    const gy = PITCH.y + PITCH.h / 2 + (ty !== undefined ? (ty - (PITCH.y + PITCH.h / 2)) * 0.4 : 0);
    const aimX = tx !== undefined ? tx : gx;
    const aimY = ty !== undefined ? ty : gy + (world.rng.next() - 0.5) * GOAL.half * 1.4;
    const dx = aimX - from.x;
    const dy = aimY - from.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = BALL.shotSpeed * (0.75 + power * 0.45);
    world.ball.vx = (dx / d) * speed;
    world.ball.vy = (dy / d) * speed;
    // A shot rises: height peaks mid-flight, shadow stays on the turf.
    world.ball.vz = 130 + power * 150;
    world.owner = null;
    world.lastTouch = from;
    from.stamina = Math.max(0, from.stamina - PLAYER.staminaShotCost);
    world.shots[from.team] += 1;
    world.excitement = Math.min(1, world.excitement + 0.45);
    audio.kick(power);
    onEvent({ type: 'shoot', from, power });
  }

  function onGoal(scoringTeam) {
    world.score[scoringTeam] += 1;
    world.scorer = world.lastTouch;
    // The conceding team kicks off again.
    world.kickoffTeam = scoringTeam === 'home' ? 'away' : 'home';
    world.phase = 'goal';
    world.phaseT = 0;
    world.excitement = 1;
    world.goalFlash = 1;
    setBanner(`GOAL! ${TEAMS[scoringTeam].name} ${world.score.home} - ${world.score.away}`, MATCH.goalFreeze);
    audio.cheer(true);
    audio.whistle(false);
    onEvent({ type: 'goal', team: scoringTeam, score: { ...world.score } });
  }

  function startHalf(half, kickoffTeam) {
    world.half = half;
    world.clock = 0;
    world.kickoffTeam = kickoffTeam;
    world.phase = 'play';
    world.phaseT = 0;
    placeForKickoff(kickoffTeam);
    setBanner(half === 1 ? 'KICK OFF' : 'SECOND HALF', 1.6);
  }

  function endMatch() {
    world.phase = 'fulltime';
    world.phaseT = 0;
    const winner = world.score.home === world.score.away
      ? null
      : world.score.home > world.score.away ? 'home' : 'away';
    setBanner(winner ? `${TEAMS[winner].name} WIN ${world.score.home} - ${world.score.away}` : `DRAW ${world.score.home} - ${world.score.away}`, 999);
    audio.whistle(true);
    onEvent({ type: 'fulltime', score: { ...world.score } });
  }

  function restart() {
    world.score = { home: 0, away: 0 };
    world.shots = { home: 0, away: 0 };
    world.passes = { home: 0, away: 0 };
    world.excitement = 0;
    for (const p of world.players) p.stamina = 100;
    startHalf(1, 'home');
    audio.whistle(false);
  }

  buildTeams();
  placeForKickoff('home');

  // Methods live on the same object the loop holds, so phase, score
  // and owner updates are visible to render and to shots.js.
  world.clockText = () => clockText();
  world.minute = () => gameMinutes();
  world.startHalf = startHalf;
  world.restart = restart;
  world.setBanner = setBanner;
  world.doPass = doPass;
  world.doShoot = doShoot;
  world.step = function step(input, autopilot, dt) {
    // One fixed step (dt in seconds, 1/60). Input drives the human's
    // player; everyone else is AI; autopilot drives both sides.
      if (world.phase === 'title' || world.phase === 'fulltime') return;
      if (world.phase === 'halftime') {
        world.phaseT += dt;
        if (world.phaseT > MATCH.halfTimeSeconds) startHalf(2, 'away');
        return;
      }
      if (world.phase === 'goal') {
        world.phaseT += dt;
        world.excitement = Math.max(0.35, world.excitement - dt * 0.25);
        stepBall(world.ball, dt);
        if (world.phaseT > MATCH.goalFreeze) {
          world.phase = 'play';
          placeForKickoff(world.kickoffTeam);
          setBanner('', 0);
        }
        return;
      }
      world.phaseT += dt;
      world.clock += dt;
      if (world.bannerT > 0) world.bannerT -= dt;
      if (world.goalFlash > 0) world.goalFlash -= dt * 0.4;
      world.excitement = Math.max(0, world.excitement - dt * 0.08);

      // The clock ends the half, then the match.
      if (world.clock >= MATCH.halfSeconds) {
        if (world.half === 1) {
          world.phase = 'halftime';
          world.phaseT = 0;
          setBanner('HALF TIME', 999);
          audio.whistle(true);
          onEvent({ type: 'halftime', score: { ...world.score } });
        } else {
          endMatch();
        }
        return;
      }

      // Ball control: whoever stands on a loose ball takes it.
      if (!world.owner) {
        for (const p of world.players) {
          if (playerTouchesBall(p, world.ball)) {
            world.owner = p;
            world.lastTouch = p;
            break;
          }
        }
      } else {
        // The carrier drags the ball with them, a step ahead.
        const c = world.owner;
        const sp = Math.hypot(c.vx, c.vy);
        const ox = sp > 1 ? (c.vx / sp) * 18 : 14;
        const oy = sp > 1 ? (c.vy / sp) * 18 : 0;
        world.ball.x = c.x + ox;
        world.ball.y = c.y + oy;
        world.ball.vx = c.vx;
        world.ball.vy = c.vy;
      }

      // Drive every player.
      const human = autopilot ? null : world.controlled;
      for (const p of world.players) {
        if (p === human) continue;
        const action = aiStep(p, world, dt, world.rng);
        if (action && world.owner === p) {
          if (action.type === 'pass') doPass(p, action.to);
          if (action.type === 'shoot') doShoot(p, action.power);
        }
      }

      // Human control: move, sprint, pass, shoot, switch, click-to-pass.
      if (human) {
        const d = input.dir();
        const sprint = input.isDown('sprint');
        if (d.x !== 0 || d.y !== 0) {
          chase(human, human.x + d.x * 120, human.y + d.y * 120, sprint, dt);
        }
        if (input.wasPressed('switch')) {
          const mates = world.players.filter((q) => q.team === human.team && q !== human);
          const nearest = mates.reduce((best, q) => {
            const dd = Math.hypot(q.x - world.ball.x, q.y - world.ball.y);
            return !best || dd < Math.hypot(best.x - world.ball.x, best.y - world.ball.y) ? q : best;
          }, null);
          if (nearest) world.controlled = nearest;
        }
        if (world.owner === human) {
          if (input.wasPressed('pass')) {
            const gx = human.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
            const mates = world.players.filter((q) => q.team === human.team);
            doPass(human, bestPassTarget(human, mates, gx));
          }
          if (input.wasPressed('shoot')) {
            doShoot(human, 0.8);
          }
          if (input.click()) {
            const pt = input.clickPoint();
            const gx = human.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
            const attacking = Math.abs(pt.x - gx) < 320;
            if (attacking) doShoot(human, 0.85, pt.x, pt.y);
            else {
              const mates = world.players.filter((q) => q.team === human.team);
              let best = null;
              let bestA = Infinity;
              for (const m of mates) {
                if (m === human) continue;
                const ang = Math.abs(Math.atan2(m.y - human.y, m.x - human.x) - Math.atan2(pt.y - human.y, pt.x - human.x));
                if (ang < bestA) {
                  bestA = ang;
                  best = m;
                }
              }
              doPass(human, best);
            }
          }
        }
      }

      // Autopilot drives the home side too: pick the best carrier.
      if (autopilot && world.owner && world.owner.team === 'home') {
        world.controlled = world.owner;
      }

      // Defenders tackle; everyone regenerates stamina off the ball.
      for (const p of world.players) {
        if (p.team !== (world.owner && world.owner.team)) {
          if (tryTackle(p, world, world.rng, dt)) {
            onEvent({ type: 'tackle', by: p });
            if (p.team === 'home' && autopilot) world.controlled = p;
          }
        }
        if (world.owner !== p) {
          p.stamina = Math.min(100, p.stamina + PLAYER.staminaRegen * dt * 10);
        }
        stepPlayer(p, dt);
      }
      separatePlayers(world.players);

      // Loose ball physics, posts, goals, touchlines.
      if (!world.owner) {
        stepBall(world.ball, dt);
        const outcome = ballOutcome(world.ball);
        if (outcome === 'home' || outcome === 'away') {
          onGoal(outcome);
          return;
        }
        if (outcome === 'post') {
          audio.post();
          world.excitement = Math.min(1, world.excitement + 0.3);
        }
        if (outcome === 'out') {
          // Throw-in: nearest player of the team that did not touch it
          // last takes it from the touchline.
          const side = world.lastTouch && world.lastTouch.team === 'home' ? 'away' : 'home';
          const taker = world.players
            .filter((p) => p.team === side && p.role !== 'GK')
            .reduce((best, p) => (!best || Math.hypot(p.x - world.ball.x, p.y - world.ball.y) < Math.hypot(best.x - world.ball.x, best.y - world.ball.y) ? p : best), null);
          world.ball.x = Math.max(PITCH.x + 30, Math.min(PITCH.x + PITCH.w - 30, world.ball.x));
          world.ball.y = world.ball.y < PITCH.y + PITCH.h / 2 ? PITCH.y + 30 : PITCH.y + PITCH.h - 30;
          world.ball.vx = 0;
          world.ball.vy = 0;
          if (taker) {
            taker.x = world.ball.x;
            taker.y = world.ball.y;
            world.owner = taker;
            world.lastTouch = taker;
          }
          onEvent({ type: 'throwin', team: side });
        }
        containBall(world.ball);
      }
    };
  return world;
}
