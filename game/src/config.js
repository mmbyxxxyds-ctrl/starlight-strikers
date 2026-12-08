// Starlight Strikers — shared tuning numbers for the whole game.
// One place to change the feel: pitch size, team colours, speeds, match length.
export const PITCH = {
  left: 56,
  right: 1224,
  top: 92,
  bottom: 648,
  centerX: 640,
  centerY: 370,
  goalHalf: 74,
  goalDepth: 30,
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'STARLIGHT',
    short: 'STA',
    shirt: '#2f7de1',
    trim: '#bfe0ff',
    shorts: '#123a6b',
    attackDir: 1,
  },
  away: {
    key: 'away',
    name: 'EMBER',
    short: 'EMB',
    shirt: '#f07b1d',
    trim: '#ffe1b8',
    shorts: '#6b2a05',
    attackDir: -1,
  },
};

export const MATCH = {
  lengthSeconds: 120,
  goalCelebrationSeconds: 2.6,
  kickoffPauseSeconds: 0.9,
};

// 5-a-side shapes: [x, y] in fractions of the pitch, from each team's own goal.
export const FORMATION = [
  { role: 'goalkeeper', fx: 0.04, fy: 0.5 },
  { role: 'defender', fx: 0.24, fy: 0.28 },
  { role: 'defender', fx: 0.24, fy: 0.72 },
  { role: 'midfielder', fx: 0.48, fy: 0.38 },
  { role: 'forward', fx: 0.62, fy: 0.58 },
];

export const PHYSICS = {
  playerRadius: 15,
  playerSpeed: 218,
  sprintMultiplier: 1.42,
  ballRadius: 9,
  ballFriction: 0.92,
  ballStopSpeed: 8,
  gravity: 620,
  bounce: 0.45,
  passSpeed: 520,
  shotSpeed: 760,
  shotLift: 260,
  tackleRadius: 26,
  captureRadius: 24,
};

export const STAMINA = {
  max: 100,
  sprintDrainPerSecond: 34,
  regenPerSecond: 20,
  minToSprint: 12,
};

export const CANVAS = { width: 1280, height: 720 };
