// Pocket Strikers — entry point. Wires world, render, HUD, crowd,
// commentary, input and audio into one fixed-timestep loop, and hands
// the screenshot presets their staged states.
import { VIEW } from './config.js';
import { makeRng } from './random.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld } from './world.js';
import { createCrowd } from './crowd.js';
import { render } from './render.js';
import {
  drawBanner,
  drawFullTime,
  drawHalfTime,
  drawHelp,
  drawPaused,
  drawPossession,
  drawScoreboard,
  drawTicker,
  drawTitle,
} from './hud.js';
import { createCommentary } from './commentary.js';
import { setupShots } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const audio = createAudio();
const input = createInput(canvas, audio);
const rng = makeRng(20261207);
const crowd = createCrowd(rng);
const commentary = createCommentary(rng);
const world = createWorld(rng, audio, (event) => {
  if (event.type === 'goal') {
    const name = event.team === 'home' ? 'Ember FC' : 'Tide FC';
    commentary.push(`GOAL! ${name} score — ${event.score.home} - ${event.score.away} at Pocket Park!`);
    commentary.next();
  }
  if (event.type === 'pass') commentary.next();
  if (event.type === 'halftime') commentary.push('Half time. Both teams catch their breath.');
  if (event.type === 'fulltime') commentary.push(`Full time: Ember ${event.score.home} - ${event.score.away} Tide.`);
});
const shots = setupShots(world);

let last = performance.now();
let time = 0;
let acc = 0;
let fullTimeAt = 0;
const STEP = 1 / 60;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  time += dt;

  // Title: any key or click kicks off. Full time: any key or click
  // restarts, once the screen has been readable for a beat.
  if (world.phase === 'title') {
    if (input.anyKey() || input.click()) {
      audio.unlock();
      audio.click();
      world.startHalf(1, 'home');
    }
  } else if (world.phase === 'fulltime') {
    if (fullTimeAt === 0) fullTimeAt = time;
    if (time - fullTimeAt > 1.5 && (input.anyKey() || input.click())) {
      audio.click();
      world.restart();
      fullTimeAt = 0;
    }
  } else {
    fullTimeAt = 0;
    // A staged screenshot freezes the moment __shotReady flips, so the
    // frame the maker captures is the staged one, not a later one.
    const frozen = shots.staged && window.__shotReady;
    if (!frozen && !input.isPaused()) {
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 5) {
        world.step(input, shots.autopilot, STEP);
        acc -= STEP;
        guard += 1;
      }
      if (guard >= 5) acc = 0;
    }
  }

  commentary.update(world, dt);
  audio.excite(world.excitement);

  // Draw everything, in order.
  render(ctx, world, crowd, time);
  drawPossession(ctx, world);
  drawScoreboard(ctx, world);
  // Half-time and full-time have their own screens; the banner would
  // print the same words twice over them.
  if (world.phase !== 'halftime' && world.phase !== 'fulltime') drawBanner(ctx, world);
  drawTicker(ctx, commentary.text(world));
  if (world.phase === 'play') drawHelp(ctx);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'halftime') drawHalfTime(ctx, world);
  if (world.phase === 'fulltime') drawFullTime(ctx, world);
  if (input.isPaused() && world.phase !== 'title') drawPaused(ctx);

  shots.tick();
  input.endTick();
  requestAnimationFrame(frame);
}

window.__game = { world, shots };
requestAnimationFrame(frame);
