// Everything the eye sees: the stands, the pitch, the players, the ball,
// the scoreboard and the banners. It only reads the World — it never moves it.
import { CANVAS, PITCH, TEAMS } from './config.js';

// A fixed crowd: each fan keeps their seat and shirt colour between frames,
// so the stands do not flicker; only their jump changes with excitement.
function makeCrowd(count, yTop, yBottom) {
  const fans = [];
  let seed = 1234567;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const palette = ['#e74c3c', '#f1c40f', '#ecf0f1', '#3498db', '#9b59b6', '#1abc9c', '#e67e22', '#fd79a8'];
  for (let i = 0; i < count; i++) {
    fans.push({
      x: 20 + next() * (CANVAS.width - 40),
      y: next() < 0.5 ? yTop + next() * 44 : yBottom + next() * 30,
      colour: palette[Math.floor(next() * palette.length)],
      phase: next() * Math.PI * 2,
      size: 5 + next() * 3,
    });
  }
  return fans;
}

const CROWD = makeCrowd(420, 8, 668);

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(world, time, muted) {
    const ctx = this.ctx;
    this.drawStands(ctx, world, time);
    this.drawPitch(ctx);
    this.drawGoals(ctx);
    this.drawPlayers(ctx, world);
    this.drawBall(ctx, world);
    this.drawScoreboard(ctx, world, time);
    if (world.phase === 'title') this.drawTitle(ctx, world);
    if (world.phase === 'goal') this.drawGoalBanner(ctx, world, time);
    if (world.phase === 'fulltime') this.drawFullTime(ctx, world, time);
    if (world.phase === 'kickoff') this.drawKickoffHint(ctx);
    this.drawHelp(ctx, muted);
  }

  drawStands(ctx, world, time) {
    ctx.fillStyle = '#17233d';
    ctx.fillRect(0, 0, CANVAS.width, PITCH.top - 18);
    ctx.fillRect(0, PITCH.bottom + 18, CANVAS.width, CANVAS.height - PITCH.bottom - 18);
    // Advertising boards between the stands and the pitch.
    ctx.fillStyle = '#0d1526';
    ctx.fillRect(0, PITCH.top - 18, CANVAS.width, 18);
    ctx.fillRect(0, PITCH.bottom, CANVAS.width, 18);
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#8fb8e8';
    ctx.fillText('★ STARLIGHT STRIKERS ★   UNDER THE FRIDAY NIGHT LIGHTS   ★ EMBER FC ★', CANVAS.width / 2, PITCH.top - 9);
    ctx.fillStyle = '#f0a35e';
    ctx.fillText('PLAY  •  PASS  •  SHOOT  •  WIN THE NIGHT', CANVAS.width / 2, PITCH.bottom + 9);
    // The crowd itself: dots that hop when the game excites them.
    for (const fan of CROWD) {
      const jump = world.crowdExcitement * Math.abs(Math.sin(time * 7 + fan.phase)) * 10;
      ctx.fillStyle = fan.colour;
      ctx.beginPath();
      ctx.arc(fan.x, fan.y - jump, fan.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPitch(ctx) {
    // Mowing stripes across the grass.
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3d';
      const x = PITCH.left + (i * (PITCH.right - PITCH.left)) / 12;
      ctx.fillRect(x, PITCH.top, (PITCH.right - PITCH.left) / 12 + 1, PITCH.bottom - PITCH.top);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(PITCH.centerX, PITCH.top);
    ctx.lineTo(PITCH.centerX, PITCH.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH.centerX, PITCH.centerY, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(PITCH.centerX, PITCH.centerY, 5, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes, six-yard boxes and corner arcs, both ends.
    for (const side of [-1, 1]) {
      const xEdge = side === -1 ? PITCH.left : PITCH.right;
      const boxW = 150;
      const boxH = 250;
      ctx.strokeRect(
        side === -1 ? xEdge : xEdge - boxW,
        PITCH.centerY - boxH / 2,
        boxW,
        boxH,
      );
      const sixW = 62;
      const sixH = 150;
      ctx.strokeRect(
        side === -1 ? xEdge : xEdge - sixW,
        PITCH.centerY - sixH / 2,
        sixW,
        sixH,
      );
      ctx.beginPath();
      ctx.arc(xEdge, PITCH.centerY, 6, 0, Math.PI * 2);
      ctx.fill();
      // Corner arcs.
      const cy = side === -1 ? PITCH.top : PITCH.top;
      void cy;
      ctx.beginPath();
      ctx.arc(PITCH.left, PITCH.top, 18, 0, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(PITCH.right, PITCH.top, 18, Math.PI / 2, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(PITCH.left, PITCH.bottom, 18, -Math.PI / 2, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(PITCH.right, PITCH.bottom, 18, Math.PI, Math.PI * 1.5);
      ctx.stroke();
    }
  }

  drawGoals(ctx) {
    for (const side of [-1, 1]) {
      const xEdge = side === -1 ? PITCH.left : PITCH.right;
      const gx = side === -1 ? xEdge - PITCH.goalDepth : xEdge;
      // Net: white mesh behind the mouth.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(gx, PITCH.centerY - PITCH.goalHalf, PITCH.goalDepth, PITCH.goalHalf * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 6; i++) {
        const y = PITCH.centerY - PITCH.goalHalf + (i * PITCH.goalHalf * 2) / 6;
        ctx.beginPath();
        ctx.moveTo(gx, y);
        ctx.lineTo(gx + PITCH.goalDepth, y);
        ctx.stroke();
      }
      for (let i = 1; i < 4; i++) {
        const x = gx + (i * PITCH.goalDepth) / 4;
        ctx.beginPath();
        ctx.moveTo(x, PITCH.centerY - PITCH.goalHalf);
        ctx.lineTo(x, PITCH.centerY + PITCH.goalHalf);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(xEdge, PITCH.centerY - PITCH.goalHalf);
      ctx.lineTo(gx, PITCH.centerY - PITCH.goalHalf);
      ctx.lineTo(gx, PITCH.centerY + PITCH.goalHalf);
      ctx.lineTo(xEdge, PITCH.centerY + PITCH.goalHalf);
      ctx.stroke();
    }
  }

  drawPlayers(ctx, world) {
    // Keepers and divers first, so outfield players paint over them.
    const sorted = [...world.players].sort((a, b) => a.y - b.y);
    for (const p of sorted) this.drawPlayer(ctx, world, p);
  }

  drawPlayer(ctx, world, p) {
    const team = p.team === 'home' ? TEAMS.home : TEAMS.away;
    const diving = p.dive > 0;
    // Shadow on the grass.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 14, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ring under the player you control.
    if (world.controlled === p && world.phase !== 'title') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Body: shirt circle, trim ring, number, head.
    ctx.save();
    if (diving) {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.team === 'home' ? -0.9 : 0.9);
      ctx.translate(-p.x, -p.y);
    }
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y + 1);
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 15, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Stamina bar under the controlled player only.
    if (world.controlled === p && world.phase === 'play') {
      const w = 40;
      const x = p.x - w / 2;
      const y = p.y + 24;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x - 1, y - 1, w + 2, 7);
      ctx.fillStyle = p.stamina > 30 ? '#7CFC9A' : '#ffb020';
      ctx.fillRect(x, y, (w * p.stamina) / 100, 5);
    }
  }

  drawBall(ctx, world) {
    const b = world.ball;
    // Motion trail: fading dots where the ball has been.
    world.trail.forEach((t, i) => {
      const alpha = 0.35 * (1 - i / world.trail.length);
      if (alpha <= 0.02) return;
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y - (t.z ?? 0), 7 - (i * 4) / world.trail.length, 0, Math.PI * 2);
      ctx.fill();
    });
    // Shadow shrinks and fades as the ball rises.
    const lift = Math.min(1, b.z / 120);
    ctx.fillStyle = `rgba(0,0,0,${(0.35 * (1 - lift * 0.7)).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 8, 10 * (1 - lift * 0.4), 4 * (1 - lift * 0.4), 0, 0, Math.PI * 2);
    ctx.fill();
    // The ball itself, lifted by its height.
    const by = b.y - b.z;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, by, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c2733';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#1c2733';
    ctx.beginPath();
    ctx.arc(b.x, by, 3.2, 0, Math.PI * 2);
    ctx.fill();
    for (const a of [0.5, 2.1, 3.7, 5.3]) {
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 6.5, by + Math.sin(a) * 6.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawScoreboard(ctx, world, time) {
    const w = 430;
    const h = 54;
    const x = (CANVAS.width - w) / 2;
    const y = 8;
    const flashing = world.phase === 'goal' && Math.floor(time * 5) % 2 === 0;
    ctx.fillStyle = flashing ? '#ffd23e' : 'rgba(10,16,30,0.92)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = TEAMS.home.shirt;
    ctx.textAlign = 'right';
    ctx.fillText(TEAMS.home.name, x + 132, y + h / 2);
    ctx.fillStyle = TEAMS.away.shirt;
    ctx.textAlign = 'left';
    ctx.fillText(TEAMS.away.name, x + w - 132, y + h / 2);
    ctx.fillStyle = flashing ? '#111111' : '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.scoreText, CANVAS.width / 2, y + h / 2 - 6);
    ctx.font = 'bold 15px monospace';
    ctx.fillStyle = flashing ? '#111111' : '#ffd23e';
    ctx.fillText(world.clockText, CANVAS.width / 2, y + h - 11);
  }

  banner(ctx, lines, colour) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(8,12,24,0.72)';
    ctx.fillRect(0, 250, CANVAS.width, 150);
    ctx.fillStyle = colour;
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(lines[0], CANVAS.width / 2, 300);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(lines[1], CANVAS.width / 2, 352);
    ctx.restore();
  }

  drawTitle(ctx, world) {
    this.banner(ctx, ['STARLIGHT STRIKERS', 'Press ENTER or click to kick off  •  WASD move  •  SPACE pass  •  J shoot'], '#ffd23e');
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cfe4ff';
    ctx.font = '16px sans-serif';
    ctx.fillText('Five-a-side under the lights — Starlight in blue, Ember in orange. First to the final whistle wins.', CANVAS.width / 2, 388);
    ctx.restore();
  }

  drawGoalBanner(ctx, world, time) {
    const team = world.lastGoalTeam === 'home' ? TEAMS.home : TEAMS.away;
    const scale = 1 + Math.sin(time * 6) * 0.02;
    ctx.save();
    ctx.translate(CANVAS.width / 2, 325);
    ctx.scale(scale, scale);
    ctx.translate(-CANVAS.width / 2, -325);
    this.banner(ctx, ['GOAL!', `${team.name} score — ${world.scoreText}`], '#ffd23e');
    ctx.restore();
  }

  drawKickoffHint(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('KICK-OFF', CANVAS.width / 2, 210);
    ctx.restore();
  }

  drawFullTime(ctx, world) {
    const result =
      world.homeScore === world.awayScore
        ? 'It ends level — honours shared under the lights.'
        : `${world.leaderName} take the night — ${world.scoreText}.`;
    this.banner(ctx, ['FULL TIME', result], '#ffffff');
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cfe4ff';
    ctx.font = '16px sans-serif';
    ctx.fillText('Press R to play again', CANVAS.width / 2, 388);
    ctx.restore();
  }

  drawHelp(ctx, muted) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '13px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('WASD / arrows — move    SPACE / K — pass    J — shoot    SHIFT — sprint (hold) / shoot standing still    R — restart    M — sound ' + (muted ? 'off' : 'on'), 16, CANVAS.height - 12);
    ctx.restore();
  }
}
