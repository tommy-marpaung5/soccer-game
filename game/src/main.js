// The game loop: fixed-step simulation, input wiring, and the state machine
// between menu, play, goal celebration, pause and full time. Nothing here
// loads from the network; the whole game is the files under game/.

import { STEP } from './config.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Match } from './match.js';
import {
  aiDecidePass,
  aiDecideShot,
  passBall,
  shootBall,
  updateControlled,
  updateTackles,
  updateTeam,
  updateTraps,
} from './players.js';
import { Renderer } from './render.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');

const input = new Input(canvas);
const sound = new Sound();
const match = new Match(sound);
const renderer = new Renderer(canvas);
renderer.resize();
window.addEventListener('resize', () => renderer.resize());

let accumulator = 0;
let lastTime = performance.now();
let time = 0;

function announce(text) {
  if (status) status.textContent = text;
}

function update(dt) {
  time += dt;
  sound.setCrowdLevel(match.excitement);

  if (match.state === 'menu') {
    if (input.pressed('Enter', 'Space')) {
      sound.ensure();
      match.startMatch();
      announce('Pertandingan dimulai. Garuda Senja melawan Komodo Biru.');
    }
    return;
  }

  if (match.state === 'fulltime') {
    if (input.pressed('KeyR', 'Enter')) {
      match.startMatch();
      announce('Pertandingan baru dimulai.');
    }
    return;
  }

  if (input.pressed('KeyP')) {
    if (match.state === 'playing') {
      match.state = 'paused';
      announce('Jeda.');
    } else if (match.state === 'paused') {
      match.state = 'playing';
      announce('Lanjut.');
    }
  }
  if (input.pressed('KeyR')) {
    match.startMatch();
    announce('Pertandingan dimulai ulang.');
    return;
  }
  if (input.pressed('KeyM')) {
    sound.ensure();
    const muted = sound.toggleMute();
    announce(muted ? 'Suara dimatikan.' : 'Suara dinyalakan.');
  }
  if (match.state === 'paused') return;

  // Goal celebration: the ball is parked and the crowd celebrates.
  match.update(dt);
  if (match.state !== 'playing') return;

  const ball = match.ball;

  // The human drives the nearest Garuda player to the ball.
  updateControlled(match.controlled, input, dt);
  updateTeam(match.away, match.home, ball, null, dt);
  updateTeam(match.home, match.away, ball, match.controlled, dt);

  // Human actions with the ball: shoot, pass, or click toward the cursor.
  if (ball.owner && ball.owner.team === 'home' && ball.owner === match.controlled) {
    if (input.pressed('Space', 'KeyJ')) {
      sound.ensure();
      shootBall(ball, match.home, input.mouse.x, input.mouse.y, 1);
      sound.kick(1);
    } else if (input.pressed('KeyX', 'KeyK')) {
      sound.ensure();
      if (passBall(ball, match.home, input.mouse.x, input.mouse.y)) sound.kick(0.7);
    }
  }
  if (input.consumeClick()) {
    sound.ensure();
    if (ball.owner && ball.owner.team === 'home') {
      // Click near your own goal-side half: pass. Click toward the
      // opponent's goal: shoot at the cursor.
      const goalX = 1184;
      if (Math.abs(input.mouse.x - goalX) < 260) {
        if (shootBall(ball, match.home, input.mouse.x, input.mouse.y, 1)) sound.kick(1);
      } else if (passBall(ball, match.home, input.mouse.x, input.mouse.y)) {
        sound.kick(0.7);
      }
    }
  }

  // The away AI looks for a shot or a pass when it has the ball.
  aiDecideShot(ball, match.away, () => sound.kick(1));
  aiDecidePass(ball, match.away, match.home, () => sound.kick(0.7));
  // The home AI passes out of pressure if it ever wins the ball by a tackle.
  if (ball.owner && ball.owner.team === 'home' && ball.owner !== match.controlled) {
    aiDecidePass(ball, match.home, match.away, () => sound.kick(0.7));
  }

  updateTackles(match.home, match.away, ball, (tackler) => {
    if (tackler.team === 'away') sound.kick(0.5);
  });
  updateTraps(match.home, match.away, ball);

  const goal = ball.update(dt);
  if (goal) {
    const scorer = goal === 'home' ? 'home' : 'away';
    match.onGoal(scorer);
    announce(`Gol! ${scorer === 'home' ? 'Garuda Senja' : 'Komodo Biru'} mencetak gol. Skor ${match.scoreHome} lawan ${match.scoreAway}.`);
  }
}

function frame(now) {
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    update(STEP);
    accumulator -= STEP;
  }
  renderer.draw(match, time);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// A small test hook for the maker's own play-tests and screenshots: it only
// moves the ball, the score or the clock through the game's own state, and the
// game then renders and plays on from there. It never draws anything itself.
window.__soccer = {
  match,
  teleportBall(x, y, vx = 0, vy = 0) {
    match.ball.owner = null;
    match.ball.x = x;
    match.ball.y = y;
    match.ball.z = 0;
    match.ball.vx = vx;
    match.ball.vy = vy;
    match.ball.vz = 0;
  },
  setScore(home, away) {
    match.scoreHome = home;
    match.scoreAway = away;
  },
  setClockMinutes(minutes) {
    match.elapsed = (minutes / 90) * 120;
  },
  start() {
    sound.ensure();
    match.startMatch();
  },
};
