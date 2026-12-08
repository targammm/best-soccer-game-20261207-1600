// Match commentary: short lines the ticker rotates through, written
// from the live state (score, minute, last event) — never canned noise.
import { TEAMS } from './config.js';

const BUILD_LINES = [
  'Ember stroke it around the back, waiting for the gap.',
  'Tide press high — Ember must play through the lines.',
  'The midfield battle is fierce; neither side gives an inch.',
  'Ember work it wide. The cross is on — can anyone reach it?',
  'Tide sit deep and invite the pressure. Dangerous game.',
  'A crunching tackle wins it back in the middle of the park.',
  'The crowd are on their feet. This one is finely poised.',
  'Ember switch the play — space opens on the far side!',
  'Tide break at pace. Three against two!',
  'Both keepers have been untroubled so far. That will change.',
];

export function createCommentary(rng) {
  let lines = [];
  let current = 0;
  let timer = 0;
  let lastEventLine = '';

  function rebuild(world) {
    const m = world.minute();
    const home = TEAMS.home.short;
    const away = TEAMS.away.short;
    lines = [
      `${m}' — ${home} ${world.score.home} - ${world.score.away} ${away}. A tight one at Pocket Park.`,
      ...BUILD_LINES,
    ];
    if (world.score.home + world.score.away > 0) {
      lines.push(`${m}' — Goals change games. The next one could settle this.`);
    }
    if (world.minute() >= 75) {
      lines.push(`${m}' — Fifteen to play. Legs are heavy, hearts are not.`);
    }
    current = Math.floor(rng.next() * lines.length);
  }

  return {
    push(text) {
      lastEventLine = text;
      timer = 0;
    },
    update(world, dt) {
      timer += dt;
      if (lines.length === 0 || timer > 6) {
        rebuild(world);
        timer = 0;
      }
    },
    text(world) {
      if (lastEventLine && timer < 4) return lastEventLine;
      if (lines.length === 0) rebuild(world);
      return lines[current % lines.length];
    },
    // Rotate the ticker forward on demand (goal, half-time, big save).
    next() {
      current += 1;
      timer = 0;
    },
  };
}
