// Pocket Strikers — central tuning. One place for every number that
// shapes how the match feels: pitch size, match length, speeds, stamina.
export const VIEW = { w: 1280, h: 720 };

// Pitch rectangle (top-down). Goals sit on the left/right edges.
export const PITCH = { x: 90, y: 118, w: 1100, h: 484 };
export const GOAL = { half: 46, depth: 26 };

export const TEAMS = {
  home: { key: 'home', name: 'Ember FC', short: 'EMB', kit: '#e23b3b', trim: '#ffd23e', gkKit: '#f2a007' },
  away: { key: 'away', name: 'Tide FC', short: 'TID', kit: '#2f6fe0', trim: '#ffffff', gkKit: '#19b36b' },
};

// A full match is 180 real seconds = 90 game minutes (0.5 min per sec).
export const MATCH = {
  halfSeconds: 90,
  goalFreeze: 2.6,
  kickoffFreeze: 1.1,
  halfTimeSeconds: 6,
};

// Speeds are pixels per second (the loop steps at a fixed 1/60 s).
export const BALL = {
  radius: 8,
  friction: 0.985,
  maxSpeed: 900,
  passSpeed: 520,
  shotSpeed: 850,
  stop: 8,
};

export const PLAYER = {
  radius: 13,
  walk: 150,
  sprint: 265,
  accel: 900,
  friction: 0.86,
  control: 26,
  tackle: 24,
  staminaDrain: 0.55,
  staminaRegen: 0.16,
  staminaShotCost: 9,
  staminaPassCost: 3,
};

// 5-a-side: one keeper + four outfielders. Spots are fractions of the
// pitch (x from own goal, y across) so formations mirror per side.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.5 },
  { role: 'DF', x: 0.26, y: 0.22 },
  { role: 'DF', x: 0.26, y: 0.78 },
  { role: 'MF', x: 0.48, y: 0.5 },
  { role: 'FW', x: 0.68, y: 0.5 },
];

// Keys the game listens to (also shown on the help strip).
export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  shoot: ['Space', 'KeyK'],
  pass: ['KeyX', 'KeyJ'],
  switch: ['KeyC', 'KeyL'],
};

export const COLORS = {
  grassA: '#3f9e4d',
  grassB: '#379147',
  line: 'rgba(255,255,255,0.92)',
  stand: '#20242e',
  board: '#10131a',
  crowdA: '#ffd23e',
  crowdB: '#ffffff',
};

export const SHOT_PRESETS = {
  1: { score: [2, 1], minute: 67, moment: 'climax' },
  2: { score: [1, 0], minute: 34, moment: 'buildup' },
  3: { score: [0, 0], minute: 1, moment: 'kickoff' },
  4: { score: [3, 2], minute: 90, moment: 'fulltime' },
};
