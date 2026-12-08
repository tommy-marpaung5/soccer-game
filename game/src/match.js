// The match: score, clock, kick-offs, celebrations and the full-time whistle.
// States: 'menu' -> 'playing' -> 'goal' (celebration) -> 'playing' ... ->
// 'fulltime'. 'paused' overlays 'playing'.

import { CELEBRATION_SECONDS, MATCH_SECONDS, PITCH } from './config.js';
import { Ball } from './ball.js';
import {
  makeTeam,
  pickControlled,
  resetPositions,
} from './players.js';
import { TEAMS } from './config.js';

export class Match {
  constructor(sound) {
    this.sound = sound;
    this.ball = new Ball();
    this.home = makeTeam(TEAMS.home);
    this.away = makeTeam(TEAMS.away);
    this.state = 'menu';
    this.scoreHome = 0;
    this.scoreAway = 0;
    this.elapsed = 0;
    this.celebration = 0;
    this.lastGoal = null;
    this.kickoffTeam = 'home';
    this.controlled = this.home.players[3];
    this.excitement = 0;
    this.resetPositionsForKickoff('home');
  }

  /** Match minutes shown on the clock: 0 to 90 across the real match length. */
  get clockMinutes() {
    return Math.min(90, (this.elapsed / MATCH_SECONDS) * 90);
  }

  get clockText() {
    const minutes = Math.floor(this.clockMinutes);
    const seconds = Math.floor((this.clockMinutes - minutes) * 60);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  resetPositionsForKickoff(kickoffTeam) {
    resetPositions(this.home, kickoffTeam === 'home');
    resetPositions(this.away, kickoffTeam === 'away');
    this.ball.reset(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2);
    const team = kickoffTeam === 'home' ? this.home : this.away;
    const forward = team.players.find((p) => p.role === 'FW');
    this.ball.owner = forward;
    this.ball.lastTouch = forward;
    this.controlled = pickControlled(this.home, this.ball);
  }

  startMatch() {
    this.scoreHome = 0;
    this.scoreAway = 0;
    this.elapsed = 0;
    this.celebration = 0;
    this.lastGoal = null;
    this.kickoffTeam = 'home';
    this.excitement = 0.3;
    this.resetPositionsForKickoff('home');
    this.state = 'playing';
    this.sound.whistle(1);
  }

  /** A goal: update the score, start the celebration, crowd goes wild. */
  onGoal(scoringTeam) {
    if (scoringTeam === 'home') this.scoreHome += 1;
    else this.scoreAway += 1;
    this.lastGoal = scoringTeam;
    this.state = 'goal';
    this.celebration = CELEBRATION_SECONDS;
    this.excitement = 1;
    // The conceding team kicks off next.
    this.kickoffTeam = scoringTeam === 'home' ? 'away' : 'home';
    this.sound.goalHorn();
  }

  update(dt) {
    if (this.state === 'goal') {
      this.celebration -= dt;
      this.excitement = Math.max(0.35, this.excitement - dt * 0.25);
      if (this.celebration <= 0) {
        this.resetPositionsForKickoff(this.kickoffTeam);
        this.state = 'playing';
        this.sound.whistle(1);
      }
      return;
    }
    if (this.state !== 'playing') return;

    this.elapsed += dt;
    this.excitement = Math.max(0.12, this.excitement - dt * 0.05);
    this.controlled = pickControlled(this.home, this.ball);

    if (this.elapsed >= MATCH_SECONDS) {
      this.elapsed = MATCH_SECONDS;
      this.state = 'fulltime';
      this.sound.whistle(2);
    }
  }

  get resultText() {
    if (this.scoreHome > this.scoreAway) return 'Garuda Senja menang!';
    if (this.scoreAway > this.scoreHome) return 'Komodo Biru menang!';
    return 'Hasil imbang!';
  }

  get scoreline() {
    return `${this.scoreHome} - ${this.scoreAway}`;
  }
}
