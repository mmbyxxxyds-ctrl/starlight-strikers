// Staged scenes for the three screenshots (?shot=1, 2 or 3).
// Each builds a frozen World in a chosen moment, so the picture is the same
// every time it is taken: the game logic is paused while a shot is staged.
import { PITCH, TEAMS } from './config.js';
import { World } from './world.js';

function placePlayers(world, spots) {
  // spots: { team, index, x, y } in pitch coordinates.
  for (const s of spots) {
    const p = world.players.find((pl) => pl.team === s.team && pl.index === s.index);
    if (!p) continue;
    p.x = s.x;
    p.y = s.y;
    p.vx = s.vx ?? 0;
    p.vy = s.vy ?? 0;
    p.hasBall = false;
  }
}

function setBall(world, x, y, z, vx, vy, ownerTeam, ownerIndex) {
  world.ball.x = x;
  world.ball.y = y;
  world.ball.z = z ?? 0;
  world.ball.vx = vx ?? 0;
  world.ball.vy = vy ?? 0;
  world.ball.vz = 0;
  world.ball.owner = null;
  if (ownerTeam !== undefined) {
    const owner = world.players.find((p) => p.team === ownerTeam && p.index === ownerIndex);
    if (owner) {
      owner.hasBall = true;
      world.ball.owner = owner;
      world.ball.x = owner.x;
      world.ball.y = owner.y + 4;
    }
  }
  // A short trail behind the ball so a shot reads as moving.
  world.trail = [];
  for (let i = 1; i <= 10; i++) {
    world.trail.push({ x: x - vx * 0.016 * i, y: y - vy * 0.016 * i, z: Math.max(0, (z ?? 0) - i * 2) });
  }
}

// Shot 1 — kick-off: both teams lined up, 0-0, 02:00, title over the pitch.
export function stageKickoff() {
  const world = new World();
  world.startMatch();
  world.phase = 'title';
  world.phaseTime = 0;
  world.homeScore = 0;
  world.awayScore = 0;
  world.clock = 120;
  return world;
}

// Shot 2 — mid-match attack: Starlight lead 1-0 at 01:12, a shot is flying
// at the Ember goal and the keeper is diving for it.
export function stageAttack() {
  const world = new World();
  world.startMatch();
  world.phase = 'play';
  world.phaseTime = 0;
  world.homeScore = 1;
  world.awayScore = 0;
  world.clock = 72;
  const mid = PITCH.centerY;
  placePlayers(world, [
    { team: 'home', index: 0, x: PITCH.left + 22, y: mid },
    { team: 'home', index: 1, x: 560, y: 210, vx: 60, vy: 30 },
    { team: 'home', index: 2, x: 620, y: 520, vx: 70, vy: -20 },
    { team: 'home', index: 3, x: 830, y: 300, vx: 90, vy: 40 },
    { team: 'home', index: 4, x: 880, y: 430, vx: 120, vy: -30 },
    { team: 'away', index: 0, x: PITCH.right - 34, y: mid - 52, vx: 0, vy: 150 },
    { team: 'away', index: 1, x: 930, y: 250, vx: -80, vy: 60 },
    { team: 'away', index: 2, x: 980, y: 500, vx: -70, vy: -50 },
    { team: 'away', index: 3, x: 760, y: 340, vx: -110, vy: 20 },
    { team: 'away', index: 4, x: 1010, y: 400, vx: -60, vy: 40 },
  ]);
  const keeper = world.players.find((p) => p.team === 'away' && p.index === 0);
  if (keeper) keeper.dive = 0.4;
  const shooter = world.players.find((p) => p.team === 'home' && p.index === 4);
  if (shooter) shooter.hasBall = false;
  setBall(world, 1010, 398, 26, 640, -40);
  world.ball.lastTouch = 'home';
  world.controlled = world.players.find((p) => p.team === 'home' && p.index === 4);
  world.crowdExcitement = 0.55;
  return world;
}

// Shot 3 — full time: Starlight win 2-1, the crowd is on its feet.
export function stageFullTime() {
  const world = new World();
  world.startMatch();
  world.phase = 'fulltime';
  world.phaseTime = 1.2;
  world.homeScore = 2;
  world.awayScore = 1;
  world.clock = 0;
  world.lastGoalTeam = 'home';
  world.crowdExcitement = 1;
  const mid = PITCH.centerY;
  placePlayers(world, [
    { team: 'home', index: 0, x: PITCH.left + 22, y: mid },
    { team: 'home', index: 1, x: 480, y: 200 },
    { team: 'home', index: 2, x: 520, y: 540 },
    { team: 'home', index: 3, x: 700, y: 300 },
    { team: 'home', index: 4, x: 660, y: 440 },
    { team: 'away', index: 0, x: PITCH.right - 22, y: mid },
    { team: 'away', index: 1, x: 820, y: 220 },
    { team: 'away', index: 2, x: 860, y: 520 },
    { team: 'away', index: 3, x: 980, y: 330 },
    { team: 'away', index: 4, x: 1020, y: 430 },
  ]);
  setBall(world, PITCH.centerX + 120, mid - 60, 0, 0, 0);
  world.controlled = world.players.find((p) => p.team === 'home' && p.index === 3);
  return world;
}

export function stageShot(number) {
  if (number === 2) return stageAttack();
  if (number === 3) return stageFullTime();
  return stageKickoff();
}

export { TEAMS };
