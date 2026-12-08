// The ball: position, velocity, height (z) for chips and shots, and the goal
// mouth check. `owner` is the player currently dribbling it, or null when it
// is loose. The ball never leaves the pitch except through a goal mouth.

import { BALL, GOAL, PITCH } from './config.js';

export class Ball {
  constructor() {
    this.reset(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.curve = 0;
    this.owner = null;
    this.lastTouch = null;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  get centerY() {
    return PITCH.y + PITCH.height / 2;
  }

  get inMouth() {
    return Math.abs(this.y - this.centerY) < GOAL.mouth / 2 - GOAL.postRadius;
  }

  kick(vx, vy, vz = 0, curve = 0) {
    this.owner = null;
    this.vx = vx;
    this.vy = vy;
    this.vz = vz;
    this.curve = curve;
    const speed = this.speed;
    if (speed > BALL.maxSpeed) {
      const scale = BALL.maxSpeed / speed;
      this.vx *= scale;
      this.vy *= scale;
    }
  }

  /**
   * Step the physics one frame. Returns 'home' or 'away' when the ball has
   * crossed that team's goal line inside the mouth, otherwise null.
   */
  update(dt) {
    if (this.owner) {
      // Dribbling: the ball rides just ahead of its owner's facing.
      const owner = this.owner;
      this.x = owner.x + Math.cos(owner.facing) * 20;
      this.y = owner.y + Math.sin(owner.facing) * 20;
      this.z = 0;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      return null;
    }

    // A shot bends a little while it flies; the bend fades fast.
    if (this.curve !== 0) {
      const speed = this.speed || 1;
      const px = -this.vy / speed;
      const py = this.vx / speed;
      this.vx += px * this.curve * dt;
      this.vy += py * this.curve * dt;
      this.curve *= Math.pow(0.25, dt);
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    if (this.z > 0) this.vz -= BALL.gravity * dt;
    if (this.z <= 0) {
      this.z = 0;
      this.vz = 0;
    }
    const drag = this.z > 0 ? BALL.airFriction : BALL.friction;
    this.vx *= Math.pow(drag, dt * 60);
    this.vy *= Math.pow(drag, dt * 60);
    if (this.speed < 4) {
      this.vx = 0;
      this.vy = 0;
    }

    const left = PITCH.x;
    const right = PITCH.x + PITCH.width;
    const top = PITCH.y;
    const bottom = PITCH.y + PITCH.height;
    const r = BALL.radius;

    // Goal lines: through the mouth and under the bar is a goal.
    if (this.x - r < left && this.inMouth && this.z < GOAL.crossbarHeight) {
      return 'away';
    }
    if (this.x + r > right && this.inMouth && this.z < GOAL.crossbarHeight) {
      return 'home';
    }

    // The posts and the rest of the line bounce the ball back in.
    if (this.x - r < left) {
      this.x = left + r;
      this.vx = Math.abs(this.vx) * 0.55;
    }
    if (this.x + r > right) {
      this.x = right - r;
      this.vx = -Math.abs(this.vx) * 0.55;
    }
    if (this.y - r < top) {
      this.y = top + r;
      this.vy = Math.abs(this.vy) * 0.55;
    }
    if (this.y + r > bottom) {
      this.y = bottom - r;
      this.vy = -Math.abs(this.vy) * 0.55;
    }
    return null;
  }
}
