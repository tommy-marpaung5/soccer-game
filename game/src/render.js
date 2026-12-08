// Everything the eye sees: the stands and crowd, the striped pitch, goals,
// players in their kits, the ball with its shadow, and the scoreboard, banners
// and screens drawn over the top. All drawing is plain canvas, no images.

import { CELEBRATION_SECONDS, COLORS, GOAL, PITCH, VIEW } from './config.js';

const CROWD_COLORS = ['#e8e8e8', '#ffd166', '#ff6b6b', '#7fd1ff', '#b8f2b0', '#f2a7ff', '#ffe9a8'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.crowd = this.buildCrowd();
  }

  buildCrowd() {
    const dots = [];
    let seed = 20261207;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    // Stands above and below the pitch, plus the two ends.
    for (let i = 0; i < 900; i++) {
      const band = random();
      let x;
      let y;
      if (band < 0.38) {
        x = 20 + random() * (VIEW.width - 40);
        y = 14 + random() * 62;
      } else if (band < 0.76) {
        x = 20 + random() * (VIEW.width - 40);
        y = VIEW.height - 76 + random() * 62;
      } else if (band < 0.88) {
        x = 14 + random() * 62;
        y = 110 + random() * (VIEW.height - 220);
      } else {
        x = VIEW.width - 76 + random() * 62;
        y = 110 + random() * (VIEW.height - 220);
      }
      dots.push({
        x,
        y,
        color: CROWD_COLORS[Math.floor(random() * CROWD_COLORS.length)],
        phase: random() * Math.PI * 2,
        size: 2.4 + random() * 2.2,
      });
    }
    return dots;
  }

  resize() {
    const scale = Math.min(
      window.innerWidth / VIEW.width,
      window.innerHeight / VIEW.height,
    );
    this.canvas.width = VIEW.width;
    this.canvas.height = VIEW.height;
    this.canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
    this.canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  }

  draw(match, time) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    this.drawStands(ctx, match, time);
    this.drawPitch(ctx);
    this.drawGoals(ctx);
    this.drawPlayers(ctx, match);
    this.drawBall(ctx, match.ball);
    this.drawScoreboard(ctx, match);
    this.drawHints(ctx, match);
    if (match.state === 'menu') this.drawMenu(ctx);
    if (match.state === 'goal') this.drawGoalBanner(ctx, match, time);
    if (match.state === 'fulltime') this.drawFullTime(ctx, match);
    if (match.state === 'paused') this.drawPaused(ctx);
  }

  drawStands(ctx, match, time) {
    ctx.fillStyle = COLORS.stand;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = COLORS.standRoof;
    ctx.fillRect(0, 0, VIEW.width, 10);
    ctx.fillRect(0, VIEW.height - 10, VIEW.width, 10);
    // The crowd: dots that jump in a wave when the excitement is high.
    const wave = match.excitement;
    for (const dot of this.crowd) {
      const jump = wave > 0.4
        ? Math.abs(Math.sin(time * 7 + dot.phase + dot.x * 0.012)) * 7 * wave
        : Math.sin(time * 1.4 + dot.phase) * 0.8;
      ctx.fillStyle = dot.color;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y - jump, dot.size, 0, Math.PI * 2);
      ctx.fill();
    }
    // Advertising boards around the pitch.
    ctx.fillStyle = '#f4fbf4';
    ctx.fillRect(PITCH.x - 8, PITCH.y - 14, PITCH.width + 16, 8);
    ctx.fillRect(PITCH.x - 8, PITCH.y + PITCH.height + 6, PITCH.width + 16, 8);
    ctx.fillStyle = '#d7263d';
    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GARUDA SENJA  •  STADION SENJA  •  MAKE.FUN', PITCH.x + PITCH.width / 2, PITCH.y - 6);
  }

  drawPitch(ctx) {
    const { x, y, width, height } = PITCH;
    // Mown stripes.
    const stripes = 11;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? COLORS.pitchA : COLORS.pitchB;
      ctx.fillRect(x + (width / stripes) * i, y, width / stripes + 1, height);
    }
    ctx.strokeStyle = COLORS.pitchLine;
    ctx.lineWidth = PITCH.lineWidth;
    ctx.strokeRect(x, y, width, height);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(x + width / 2, y);
    ctx.lineTo(x + width / 2, y + height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height / 2, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.pitchLine;
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height / 2, 5, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    for (const side of [0, 1]) {
      const boxX = side === 0 ? x : x + width - 168;
      ctx.strokeRect(boxX, y + height / 2 - 132, 168, 264);
      const sixX = side === 0 ? x : x + width - 64;
      ctx.strokeRect(sixX, y + height / 2 - 76, 64, 152);
      const spotX = side === 0 ? x + 118 : x + width - 118;
      ctx.beginPath();
      ctx.arc(spotX, y + height / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      // Corner arcs.
      const cornerX = side === 0 ? x : x + width;
      for (const cornerY of [y, y + height]) {
        ctx.beginPath();
        ctx.arc(cornerX, cornerY, 16, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  drawGoals(ctx) {
    const cy = PITCH.y + PITCH.height / 2;
    for (const side of [0, 1]) {
      const gx = side === 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.width;
      // Net, drawn as a light mesh.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(gx, cy - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 6; i++) {
        const ny = cy - GOAL.mouth / 2 + (GOAL.mouth / 6) * i;
        ctx.beginPath();
        ctx.moveTo(gx, ny);
        ctx.lineTo(gx + GOAL.depth, ny);
        ctx.stroke();
      }
      for (let i = 0; i <= 3; i++) {
        const nx = gx + (GOAL.depth / 3) * i;
        ctx.beginPath();
        ctx.moveTo(nx, cy - GOAL.mouth / 2);
        ctx.lineTo(nx, cy + GOAL.mouth / 2);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(PITCH.x - 3 + (side === 0 ? -GOAL.depth : PITCH.width), cy - GOAL.mouth / 2 - 3, 6, GOAL.mouth + 6);
      ctx.beginPath();
      ctx.arc(side === 0 ? PITCH.x : PITCH.x + PITCH.width, cy - GOAL.mouth / 2, GOAL.postRadius, 0, Math.PI * 2);
      ctx.arc(side === 0 ? PITCH.x : PITCH.x + PITCH.width, cy + GOAL.mouth / 2, GOAL.postRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPlayers(ctx, match) {
    for (const team of [match.away, match.home]) {
      for (const player of team.players) {
        this.drawPlayer(ctx, player, team.def, player === match.controlled && match.state !== 'menu');
      }
    }
  }

  drawPlayer(ctx, player, def, isControlled) {
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(player.x + 2, player.y + 10, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled player gets a ring and a facing arrow.
    if (isControlled) {
      ctx.strokeStyle = COLORS.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = COLORS.accent;
      ctx.beginPath();
      ctx.moveTo(player.x + Math.cos(player.facing) * 26, player.y + Math.sin(player.facing) * 26);
      ctx.lineTo(
        player.x + Math.cos(player.facing + 2.5) * 16,
        player.y + Math.sin(player.facing + 2.5) * 16,
      );
      ctx.lineTo(
        player.x + Math.cos(player.facing - 2.5) * 16,
        player.y + Math.sin(player.facing - 2.5) * 16,
      );
      ctx.closePath();
      ctx.fill();
    }
    // Kit: shirt circle, shorts band, number.
    ctx.fillStyle = def.shirt;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = def.shorts;
    ctx.fillRect(player.x - 8, player.y + 6, 16, 5);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), player.x, player.y - 1);
    ctx.textBaseline = 'alphabetic';
    // Stamina bar under the controlled player.
    if (isControlled) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(player.x - 16, player.y + 20, 32, 5);
      ctx.fillStyle = player.stamina > 25 ? '#7ddf8a' : '#ff6b6b';
      ctx.fillRect(player.x - 15, player.y + 21, 30 * (player.stamina / 100), 3);
    }
  }

  drawBall(ctx, ball) {
    // Shadow shrinks and lifts as the ball rises.
    const heightScale = Math.max(0.4, 1 - ball.z / 220);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 4, 8 * heightScale, 3.5 * heightScale, 0, 0, Math.PI * 2);
    ctx.fill();
    const by = ball.y - ball.z * 0.55;
    ctx.fillStyle = COLORS.ball;
    ctx.beginPath();
    ctx.arc(ball.x, by, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9aa0a6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ball.x, by, 8, 0, Math.PI * 2);
    ctx.stroke();
    // Patches so the ball reads while it spins.
    ctx.fillStyle = COLORS.ballPatch;
    ctx.beginPath();
    ctx.arc(ball.x - 2, by - 2, 2.6, 0, Math.PI * 2);
    ctx.arc(ball.x + 3, by + 2, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawScoreboard(ctx, match) {
    const cx = VIEW.width / 2;
    ctx.fillStyle = 'rgba(16,19,26,0.92)';
    roundRect(ctx, cx - 410, 12, 820, 52, 10);
    ctx.fill();
    ctx.fillStyle = COLORS.accent;
    ctx.fillRect(cx - 410, 12, 820, 4);
    // Home chip and name, left side.
    ctx.fillStyle = '#d7263d';
    ctx.fillRect(cx - 398, 27, 20, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('GARUDA SENJA', cx - 372, 43);
    // Score, centre-left of the board.
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${match.scoreHome}  :  ${match.scoreAway}`, cx - 55, 44);
    // Away name and chip.
    ctx.font = 'bold 19px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('KOMODO BIRU', cx + 165, 43);
    ctx.fillStyle = '#1b6fd0';
    ctx.fillRect(cx + 175, 27, 20, 20);
    // Clock pill on the right of the board.
    ctx.fillStyle = '#d7263d';
    roundRect(ctx, cx + 205, 20, 150, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${match.clockText}'`, cx + 280, 45);
  }

  drawHints(ctx, match) {
    ctx.fillStyle = 'rgba(16,19,26,0.78)';
    roundRect(ctx, 16, VIEW.height - 34, 620, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('WASD / panah gerak  •  Shift sprint  •  Spasi/J tembak  •  X/K oper  •  Klik: oper/tembak ke kursor  •  P jeda  •  R ulang', 26, VIEW.height - 17);
  }

  drawMenu(ctx) {
    ctx.fillStyle = 'rgba(10,12,18,0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('STADION SENJA  •  LAGA PERSAHABATAN', VIEW.width / 2, 168);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('GARUDA SENJA', VIEW.width / 2, 248);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = COLORS.accent;
    ctx.fillText('vs', VIEW.width / 2, 292);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('KOMODO BIRU', VIEW.width / 2, 366);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#d7dde8';
    ctx.fillText('Lima lawan lima  •  90 menit  •  Siapa yang mencetak gol lebih banyak?', VIEW.width / 2, 414);
    ctx.fillText('Kamu mengendalikan pemain Garuda terdekat dari bola (lingkaran kuning).', VIEW.width / 2, 444);
    ctx.fillText('WASD / panah bergerak  •  Shift sprint  •  Spasi atau J menembak  •  X atau K mengoper', VIEW.width / 2, 474);
    ctx.fillText('Klik mouse: oper atau tembak ke arah kursor  •  P jeda  •  R mulai ulang', VIEW.width / 2, 500);
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 26px sans-serif';
    const blink = Math.floor(Date.now() / 500) % 2 === 0;
    if (blink) ctx.fillText('Tekan ENTER untuk kick-off', VIEW.width / 2, 566);
    ctx.textAlign = 'left';
  }

  drawGoalBanner(ctx, match, time) {
    const scorer = match.lastGoal === 'home' ? 'GARUDA SENJA' : 'KOMODO BIRU';
    const pop = 1 + Math.sin(Math.min(1, (CELEBRATION_SECONDS - match.celebration) * 6)) * 0.06;
    ctx.save();
    ctx.translate(VIEW.width / 2, 300);
    ctx.scale(pop, pop);
    ctx.fillStyle = 'rgba(16,19,26,0.88)';
    roundRect(ctx, -300, -58, 600, 116, 16);
    ctx.fill();
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 4;
    roundRect(ctx, -300, -58, 600, 116, 16);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 58px sans-serif';
    ctx.fillText('GOOOL!', 0, 4);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`${scorer}  •  ${match.scoreHome} - ${match.scoreAway}`, 0, 42);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  drawFullTime(ctx, match) {
    ctx.fillStyle = 'rgba(10,12,18,0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('PELUIT PANJANG  •  FULL TIME', VIEW.width / 2, 190);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText(`${match.scoreHome}  -  ${match.scoreAway}`, VIEW.width / 2, 290);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Garuda Senja  vs  Komodo Biru', VIEW.width / 2, 344);
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(match.resultText, VIEW.width / 2, 408);
    ctx.fillStyle = '#d7dde8';
    ctx.font = '18px sans-serif';
    ctx.fillText('Terima kasih sudah bermain di Stadion Senja.', VIEW.width / 2, 452);
    const blink = Math.floor(Date.now() / 500) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('Tekan R untuk bermain lagi', VIEW.width / 2, 520);
    }
    ctx.textAlign = 'left';
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(10,12,18,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('JEDA', VIEW.width / 2, 340);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#d7dde8';
    ctx.fillText('Tekan P untuk melanjutkan  •  R untuk mulai ulang', VIEW.width / 2, 384);
    ctx.textAlign = 'left';
  }
}
