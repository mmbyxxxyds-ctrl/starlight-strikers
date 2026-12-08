// The match itself: teams, players, the ball, and the flow of a game.
// No drawing here — render.js reads this state and paints it.
import { FORMATION, MATCH, PHYSICS, PITCH, STAMINA, TEAMS } from './config.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function makePlayer(team, index, formation) {
  return {
    team: team.key,
    index,
    number: index + 1,
    role: formation.role,
    home: { fx: formation.fx, fy: formation.fy },
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    stamina: STAMINA.max,
    sprinting: false,
    hasBall: false,
    kickCooldown: 0,
    dive: 0,
  };
}

export class World {
  constructor() {
    this.homeScore = 0;
    this.awayScore = 0;
    this.clock = MATCH.lengthSeconds;
    this.phase = 'title'; // title | kickoff | play | goal | fulltime
    this.phaseTime = 0;
    this.lastGoalTeam = null;
    this.crowdExcitement = 0;
    this.players = [];
    this.ball = this.freshBall();
    this.trail = [];
    this.controlled = null;
    this.resetPositions('home');
  }

  freshBall() {
    return {
      x: PITCH.centerX,
      y: PITCH.centerY,
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      owner: null,
      lastTouch: null,
    };
  }

  // Line every player up on their formation spot, facing the way they attack.
  resetPositions(kickoffTeamKey) {
    this.players = [];
    for (const team of [TEAMS.home, TEAMS.away]) {
      FORMATION.forEach((slot, i) => {
        const p = makePlayer(team, i, slot);
        const fx = team.attackDir === 1 ? slot.fx : 1 - slot.fx;
        p.x = PITCH.left + fx * (PITCH.right - PITCH.left);
        p.y = PITCH.top + slot.fy * (PITCH.bottom - PITCH.top);
        this.players.push(p);
      });
    }
    // The kick-off taker stands beside the ball.
    const taker = this.players.find(
      (p) => p.team === kickoffTeamKey && p.role === 'forward',
    );
    if (taker) {
      taker.x = PITCH.centerX + (kickoffTeamKey === 'home' ? -26 : 26);
      taker.y = PITCH.centerY;
      taker.hasBall = true;
    }
    this.ball = this.freshBall();
    this.ball.owner = taker ?? null;
    this.ball.lastTouch = kickoffTeamKey;
    this.trail = [];
    this.pickControlled();
  }

  teamPlayers(teamKey) {
    return this.players.filter((p) => p.team === teamKey);
  }

  opponentsOf(teamKey) {
    return this.players.filter((p) => p.team !== teamKey);
  }

  // The player you drive is always the outfield teammate nearest the ball.
  pickControlled() {
    const mates = this.teamPlayers('home').filter((p) => p.role !== 'goalkeeper');
    let best = mates[0];
    let bestDist = Infinity;
    for (const p of mates) {
      const d = distance(p, this.ball);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    this.controlled = best;
  }

  startMatch() {
    this.homeScore = 0;
    this.awayScore = 0;
    this.clock = MATCH.lengthSeconds;
    this.lastGoalTeam = null;
    this.phase = 'kickoff';
    this.phaseTime = 0;
    this.resetPositions('home');
  }

  kickoff(teamKey) {
    this.phase = 'kickoff';
    this.phaseTime = 0;
    this.resetPositions(teamKey);
  }

  // Where a player stands when the ball is elsewhere: their formation spot,
  // shifted toward the ball so the team shapes up around the play.
  supportSpot(player) {
    const team = player.team === 'home' ? TEAMS.home : TEAMS.away;
    const fx = team.attackDir === 1 ? player.home.fx : 1 - player.home.fx;
    let x = PITCH.left + fx * (PITCH.right - PITCH.left);
    let y = PITCH.top + player.home.fy * (PITCH.bottom - PITCH.top);
    if (player.role !== 'goalkeeper') {
      const pull = player.role === 'forward' ? 0.3 : 0.18;
      x += (this.ball.x - x) * pull;
      y += (this.ball.y - y) * pull * 0.6;
    }
    return { x, y };
  }

  moveToward(player, target, speed, dt) {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 2) {
      player.vx = 0;
      player.vy = 0;
      return;
    }
    const step = Math.min(d, speed * dt);
    player.vx = (dx / d) * speed;
    player.vy = (dy / d) * speed;
    player.x += (dx / d) * step;
    player.y += (dy / d) * step;
  }

  updatePlayerStamina(player, sprinting, dt) {
    if (sprinting) {
      player.stamina = Math.max(0, player.stamina - STAMINA.sprintDrainPerSecond * dt);
    } else {
      player.stamina = Math.min(STAMINA.max, player.stamina + STAMINA.regenPerSecond * dt);
    }
    player.sprinting = sprinting;
  }

  // The human's move: run, sprint, pass, shoot. Returns a sound request.
  humanAction(input, dt, sounds) {
    const me = this.controlled;
    if (!me) return;
    const move = input.moveVector();
    const wantsSprint =
      input.sprintHeld && (move.x !== 0 || move.y !== 0) && me.stamina > STAMINA.minToSprint;
    const speed = PHYSICS.playerSpeed * (wantsSprint ? PHYSICS.sprintMultiplier : 1);
    me.x = clamp(me.x + move.x * speed * dt, PITCH.left + 8, PITCH.right - 8);
    me.y = clamp(me.y + move.y * speed * dt, PITCH.top + 8, PITCH.bottom - 8);
    me.vx = move.x * speed;
    me.vy = move.y * speed;
    this.updatePlayerStamina(me, wantsSprint, dt);

    if (me.hasBall) {
      if (input.passPressed) this.passBall(me, sounds);
      if (input.shootPressed || input.shootTapPressed) this.shootBall(me, sounds);
    }
    if (me.kickCooldown > 0) me.kickCooldown -= dt;
  }

  // Pick the teammate best placed to receive: ahead of the carrier, in space.
  bestPassTarget(carrier) {
    const mates = this.teamPlayers(carrier.team).filter((p) => p !== carrier);
    let best = null;
    let bestScore = -Infinity;
    const dir = carrier.team === 'home' ? 1 : -1;
    for (const p of mates) {
      const ahead = (p.x - carrier.x) * dir;
      const d = distance(p, carrier);
      if (d < 40) continue;
      // Lead the receiver: aim where they will be, and prefer forward, open runs.
      let open = 0;
      for (const opp of this.opponentsOf(carrier.team)) {
        if (distance(opp, p) > 70) open += 1;
      }
      const score = ahead * 0.9 - d * 0.4 + open * 26;
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
    return best;
  }

  passBall(carrier, sounds) {
    const target = this.bestPassTarget(carrier);
    if (!target) return;
    // Aim a little in front of the receiver so the pass leads them.
    const leadX = clamp(target.x + target.vx * 0.22, PITCH.left, PITCH.right);
    const leadY = clamp(target.y + target.vy * 0.22, PITCH.top, PITCH.bottom);
    const dx = leadX - this.ball.x;
    const dy = leadY - this.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = Math.min(PHYSICS.passSpeed, 300 + d * 0.9);
    this.releaseBall(carrier);
    this.ball.vx = (dx / d) * speed;
    this.ball.vy = (dy / d) * speed;
    this.ball.z = 0;
    this.ball.vz = 0;
    this.ball.lastTouch = carrier.team;
    sounds.kick(0.7);
  }

  shootBall(shooter, sounds) {
    const goalX = shooter.team === 'home' ? PITCH.right : PITCH.left;
    const goalY = PITCH.centerY + (shooter.y > PITCH.centerY ? -34 : 34);
    const dx = goalX - this.ball.x;
    const dy = goalY - this.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    this.releaseBall(shooter);
    this.ball.vx = (dx / d) * PHYSICS.shotSpeed;
    this.ball.vy = (dy / d) * PHYSICS.shotSpeed;
    this.ball.vz = PHYSICS.shotLift;
    this.ball.z = 2;
    this.ball.lastTouch = shooter.team;
    shooter.kickCooldown = 0.35;
    sounds.kick(1);
  }

  releaseBall(player) {
    player.hasBall = false;
    if (this.ball.owner === player) this.ball.owner = null;
  }

  // Simple team brains: chase the ball, mark up, and keepers guard the line.
  updateAi(dt) {
    const ballTeam = this.ball.owner ? this.ball.owner.team : this.ball.lastTouch;
    for (const p of this.players) {
      if (p === this.controlled) continue;
      if (p.kickCooldown > 0) p.kickCooldown -= dt;
      const mates = this.teamPlayers(p.team);
      if (p.role === 'goalkeeper') {
        this.updateKeeper(p, dt);
        continue;
      }
      const isDefending = ballTeam !== p.team;
      const nearestMate = mates
        .filter((m) => m.role !== 'goalkeeper')
        .sort((a, b) => distance(a, this.ball) - distance(b, this.ball))[0];
      if (isDefending && nearestMate === p) {
        // Press the carrier, or chase a loose ball.
        this.moveToward(p, this.ball, PHYSICS.playerSpeed * 0.96, dt);
      } else if (!isDefending && this.ball.owner && this.ball.owner.team === p.team) {
        // Make a run into space while a teammate has the ball.
        this.moveToward(p, this.supportSpot(p), PHYSICS.playerSpeed * 0.62, dt);
      } else if (!this.ball.owner) {
        this.moveToward(p, this.ball, PHYSICS.playerSpeed * 0.7, dt);
      } else {
        this.moveToward(p, this.supportSpot(p), PHYSICS.playerSpeed * 0.55, dt);
      }
      this.updatePlayerStamina(p, false, dt);
    }
  }

  updateKeeper(keeper, dt) {
    const goalX = keeper.team === 'home' ? PITCH.left : PITCH.right;
    const guardX = keeper.team === 'home' ? goalX + 16 : goalX - 16;
    const shotComing =
      !this.ball.owner &&
      this.ball.lastTouch !== keeper.team &&
      Math.abs(this.ball.vx) > 420 &&
      ((keeper.team === 'home' && this.ball.vx < 0) || (keeper.team === 'away' && this.ball.vx > 0));
    if (shotComing) {
      // Dive across the line toward where the ball is heading.
      keeper.dive = 0.45;
      const targetY = clamp(this.ball.y + this.ball.vy * 0.25, PITCH.centerY - PITCH.goalHalf, PITCH.centerY + PITCH.goalHalf);
      this.moveToward(keeper, { x: guardX, y: targetY }, PHYSICS.playerSpeed * 1.7, dt);
    } else {
      keeper.dive = Math.max(0, keeper.dive - dt);
      const trackY = clamp(this.ball.y, PITCH.centerY - 58, PITCH.centerY + 58);
      this.moveToward(keeper, { x: guardX, y: trackY }, PHYSICS.playerSpeed * 0.9, dt);
    }
  }

  // A loose ball can be trapped by the first player close enough to it.
  updateBall(dt, sounds) {
    const b = this.ball;
    if (b.owner) {
      b.x = b.owner.x;
      b.y = b.owner.y + 4;
      b.z = 0;
      b.vz = 0;
      return;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const friction = Math.pow(PHYSICS.ballFriction, dt * 60);
    b.vx *= friction;
    b.vy *= friction;
    if (Math.hypot(b.vx, b.vy) < PHYSICS.ballStopSpeed) {
      b.vx = 0;
      b.vy = 0;
    }
    // Height: a shot rises, then falls back and bounces.
    if (b.z > 0 || b.vz !== 0) {
      b.vz -= PHYSICS.gravity * dt;
      b.z += b.vz * dt;
      if (b.z <= 0) {
        b.z = 0;
        b.vz = -b.vz * PHYSICS.bounce;
        if (Math.abs(b.vz) < 40) b.vz = 0;
      }
    }
    // Keep the ball inside the pitch, except through a goal mouth.
    const inMouth = Math.abs(b.y - PITCH.centerY) < PITCH.goalHalf - 4;
    if (b.x < PITCH.left + PHYSICS.ballRadius && !inMouth) {
      b.x = PITCH.left + PHYSICS.ballRadius;
      b.vx = Math.abs(b.vx) * 0.5;
    }
    if (b.x > PITCH.right - PHYSICS.ballRadius && !inMouth) {
      b.x = PITCH.right - PHYSICS.ballRadius;
      b.vx = -Math.abs(b.vx) * 0.5;
    }
    if (b.y < PITCH.top + PHYSICS.ballRadius) {
      b.y = PITCH.top + PHYSICS.ballRadius;
      b.vy = Math.abs(b.vy) * 0.5;
    }
    if (b.y > PITCH.bottom - PHYSICS.ballRadius) {
      b.y = PITCH.bottom - PHYSICS.ballRadius;
      b.vy = -Math.abs(b.vy) * 0.5;
    }
    // Trap: a player close to a slow, low ball takes it.
    if (b.z < 26) {
      for (const p of this.players) {
        if (p.kickCooldown > 0) continue;
        if (distance(p, b) < PHYSICS.captureRadius && Math.hypot(b.vx, b.vy) < 640) {
          b.owner = p;
          b.lastTouch = p.team;
          p.hasBall = true;
          b.vx = 0;
          b.vy = 0;
          b.z = 0;
          b.vz = 0;
          if (p.team === 'home') this.pickControlled();
          break;
        }
      }
    }
    // Trail for the renderer: where the ball has just been.
    this.trail.unshift({ x: b.x, y: b.y, z: b.z });
    if (this.trail.length > 14) this.trail.pop();
  }

  // Has the ball crossed a goal line inside the mouth?
  checkGoal(sounds) {
    const b = this.ball;
    if (b.owner) return;
    const inMouth = Math.abs(b.y - PITCH.centerY) < PITCH.goalHalf - 6;
    if (!inMouth) return;
    if (b.x < PITCH.left - 6) {
      this.awayScore += 1;
      this.onGoal('away', sounds);
    } else if (b.x > PITCH.right + 6) {
      this.homeScore += 1;
      this.onGoal('home', sounds);
    }
  }

  onGoal(teamKey, sounds) {
    this.lastGoalTeam = teamKey;
    this.phase = 'goal';
    this.phaseTime = 0;
    this.crowdExcitement = 1;
    this.ball.vx = 0;
    this.ball.vy = 0;
    sounds.goal();
  }

  // Out of bounds on the sides: throw the ball back in from the nearest spot.
  checkOutOfBounds() {
    const b = this.ball;
    if (b.owner || this.phase !== 'play') return;
    if (b.x < PITCH.left - 40 || b.x > PITCH.right + 40) {
      const teamKey = b.lastTouch === 'home' ? 'away' : 'home';
      this.kickoff(teamKey);
    }
  }

  update(dt, input, sounds) {
    this.phaseTime += dt;
    this.crowdExcitement = Math.max(0, this.crowdExcitement - dt * 0.25);
    if (this.phase === 'title') return;
    if (this.phase === 'kickoff') {
      if (this.phaseTime >= MATCH.kickoffPauseSeconds) {
        this.phase = 'play';
        this.phaseTime = 0;
      }
      return;
    }
    if (this.phase === 'goal') {
      if (this.phaseTime >= MATCH.goalCelebrationSeconds) {
        this.kickoff(this.lastGoalTeam === 'home' ? 'away' : 'home');
      }
      return;
    }
    if (this.phase === 'fulltime') return;

    // Playing: the clock runs, the ball moves, the teams think.
    this.clock = Math.max(0, this.clock - dt);
    this.humanAction(input, dt, sounds);
    this.updateAi(dt);
    this.updateBall(dt, sounds);
    this.checkGoal(sounds);
    if (this.phase === 'play') this.checkOutOfBounds();
    if (this.clock <= 0) {
      this.phase = 'fulltime';
      this.phaseTime = 0;
      this.crowdExcitement = 1;
      sounds.whistle('fulltime');
      sounds.cheer(2.4);
    }
  }

  get scoreText() {
    return `${this.homeScore} - ${this.awayScore}`;
  }

  get clockText() {
    const total = Math.max(0, Math.ceil(this.clock));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  get leaderName() {
    if (this.homeScore === this.awayScore) return 'DRAW';
    return this.homeScore > this.awayScore ? TEAMS.home.name : TEAMS.away.name;
  }
}
