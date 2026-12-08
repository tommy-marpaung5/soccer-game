// Players: who they are, where they stand at kick-off, how the AI moves them,
// and how the human's nearest teammate is controlled. The home team is the
// human's team; the away team is fully AI.

import { BALL, FORMATION, GOAL, PITCH, PLAYER, TEAMS } from './config.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Build one team of five: a goalkeeper, two defenders, two forwards. */
export function makeTeam(def) {
  const players = FORMATION.map((spot, index) => {
    const fx = def.attacksRight ? spot.x : 1 - spot.x;
    return {
      id: `${def.key}-${index}`,
      team: def.key,
      role: spot.role,
      number: index + 1,
      homeX: PITCH.x + fx * PITCH.width,
      homeY: PITCH.y + spot.y * PITCH.height,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: def.attacksRight ? 0 : Math.PI,
      stamina: 100,
      sprinting: false,
      tackleTimer: 0,
      tackleCooldown: 0,
      trapCooldown: 0,
    };
  });
  return { def, players };
}

/** Place a team on its formation spots; the kick-off team puts a forward on the ball. */
export function resetPositions(team, kickoff) {
  for (const player of team.players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.stamina = 100;
    player.tackleTimer = 0;
    player.tackleCooldown = 0;
    player.facing = team.def.attacksRight ? 0 : Math.PI;
  }
  if (kickoff) {
    const forward = team.players.find((p) => p.role === 'FW');
    forward.x = PITCH.x + PITCH.width / 2 + (team.def.attacksRight ? -24 : 24);
    forward.y = PITCH.y + PITCH.height / 2;
  }
}

function nearestTo(players, x, y) {
  let best = players[0];
  let bestDistance = Infinity;
  for (const player of players) {
    const d = distance(player.x, player.y, x, y);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  return best;
}

function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const step = Math.min(speed * dt, d);
  player.x += (dx / d) * step;
  player.y += (dy / d) * step;
  player.vx = (dx / d) * speed;
  player.vy = (dy / d) * speed;
  player.facing = Math.atan2(dy, dx);
}

/** Where an outfield player should stand when the ball is elsewhere. */
function supportSpot(player, ball, ownGoalX, attackX) {
  const shift = (ball.x - (PITCH.x + PITCH.width / 2)) * 0.28;
  const x = clamp(player.homeX + shift, PITCH.x + 30, PITCH.x + PITCH.width - 30);
  // Forwards push up when the ball is on the attacking half.
  const push = player.role === 'FW' ? (ball.x - (PITCH.x + PITCH.width / 2)) * 0.22 : 0;
  const y = clamp(player.homeY + (ball.y - player.homeY) * 0.35, PITCH.y + 30, PITCH.y + PITCH.height - 30);
  return { x: clamp(x + push, PITCH.x + 30, PITCH.x + PITCH.width - 30), y };
}

function goalkeeperSpot(player, ball, ownGoalX) {
  const targetY = PITCH.y + PITCH.height / 2 + (ball.y - (PITCH.y + PITCH.height / 2)) * 0.55;
  const rush = distance(ball.x, ball.y, ownGoalX, targetY) < 190;
  const targetX = rush ? ownGoalX + (ownGoalX < 640 ? 70 : -70) : ownGoalX + (ownGoalX < 640 ? 34 : -34);
  return { x: targetX, y: clamp(targetY, PITCH.y + 70, PITCH.y + PITCH.height - 70) };
}

function applyStamina(player, sprinting, dt) {
  player.sprinting = sprinting && player.stamina > 1;
  if (player.sprinting) {
    player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrain * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + PLAYER.staminaRecover * dt);
  }
}

function playerSpeed(player) {
  const sprint = player.sprinting ? PLAYER.sprintBonus : 0;
  const tired = player.stamina < 25 ? 0.85 : 1;
  return (PLAYER.baseSpeed + sprint) * tired;
}

/** The human's controlled player: nearest home player to the ball. */
export function pickControlled(home, ball) {
  return nearestTo(home.players, ball.x, ball.y);
}

/**
 * One AI step for a whole team. `controlled` is the human's player (home only);
 * every other home player and every away player follows simple football sense:
 * the nearest outfield player presses the ball carrier, the goalkeeper guards
 * the line, the rest hold a shifted formation.
 */
export function updateTeam(team, opponent, ball, controlled, dt) {
  const ownGoalX = team.def.attacksRight ? PITCH.x : PITCH.x + PITCH.width;
  const carrier = ball.owner;
  const carrierIsOpponent = carrier && carrier.team !== team.key;

  let presser = null;
  if (carrierIsOpponent) {
    const outfield = team.players.filter((p) => p.role !== 'GK');
    presser = nearestTo(outfield, ball.x, ball.y);
  }

  for (const player of team.players) {
    if (player.tackleCooldown > 0) player.tackleCooldown -= dt;
    if (player.trapCooldown > 0) player.trapCooldown -= dt;

    if (player === controlled) continue; // the human drives this one

    if (player.role === 'GK') {
      const spot = goalkeeperSpot(player, ball, ownGoalX);
      moveToward(player, spot.x, spot.y, PLAYER.baseSpeed * 0.92, dt);
      applyStamina(player, false, dt);
      continue;
    }

    if (player === presser) {
      // Chase the carrier, but stop a step short so tackles need timing.
      const dx = ball.x - player.x;
      const dy = ball.y - player.y;
      const d = Math.hypot(dx, dy);
      const stopAt = 26;
      if (d > stopAt) {
        moveToward(player, ball.x, ball.y, PLAYER.baseSpeed * 1.08, dt);
      } else {
        player.vx = 0;
        player.vy = 0;
        player.facing = Math.atan2(dy, dx);
      }
      applyStamina(player, d > 120, dt);
      continue;
    }

    // With the ball: one teammate makes a run toward goal, the rest spread.
    if (carrier && carrier.team === team.key && player.role === 'FW' && player !== carrier) {
      const attackX = team.def.attacksRight ? PITCH.x + PITCH.width - 90 : PITCH.x + 90;
      moveToward(player, attackX, player.homeY, PLAYER.baseSpeed * 0.95, dt);
      applyStamina(player, false, dt);
      continue;
    }

    const spot = supportSpot(player, ball, ownGoalX);
    const speed = distance(player.x, player.y, spot.x, spot.y) > 140
      ? PLAYER.baseSpeed * 0.9
      : PLAYER.baseSpeed * 0.55;
    moveToward(player, spot.x, spot.y, speed, dt);
    applyStamina(player, false, dt);
  }
}

/** Drive the human's player from the keyboard, with sprint stamina. */
export function updateControlled(player, input, dt) {
  if (player.tackleCooldown > 0) player.tackleCooldown -= dt;
  if (player.trapCooldown > 0) player.trapCooldown -= dt;
  const move = input.moveVector();
  applyStamina(player, input.sprint && (move.x !== 0 || move.y !== 0), dt);
  const speed = playerSpeed(player);
  player.x = clamp(player.x + move.x * speed * dt, PITCH.x + 16, PITCH.x + PITCH.width - 16);
  player.y = clamp(player.y + move.y * speed * dt, PITCH.y + 16, PITCH.y + PITCH.height - 16);
  player.vx = move.x * speed;
  player.vy = move.y * speed;
  if (move.x !== 0 || move.y !== 0) player.facing = Math.atan2(move.y, move.x);
}

/** A defender standing on the carrier for a beat wins the ball. */
export function updateTackles(home, away, ball, onSteal) {
  const carrier = ball.owner;
  if (!carrier) return;
  const defenders = carrier.team === 'home' ? away.players : home.players;
  for (const defender of defenders) {
    if (defender.tackleCooldown > 0) continue;
    if (distance(defender.x, defender.y, carrier.x, carrier.y) < PLAYER.radius + 12) {
      defender.tackleTimer += 1 / 60;
      if (defender.tackleTimer >= PLAYER.tackleTime) {
        defender.tackleTimer = 0;
        carrier.tackleCooldown = PLAYER.tackleCooldown;
        defender.trapCooldown = 0.4;
        ball.owner = defender;
        ball.lastTouch = defender;
        onSteal(defender);
        return;
      }
    } else {
      defender.tackleTimer = 0;
    }
  }
}

/** A loose ball that rolls slowly into a player is trapped and dribbled. */
export function updateTraps(home, away, ball) {
  if (ball.owner || ball.z > 24) return;
  if (ball.speed > BALL.trapSpeed) return;
  for (const team of [home, away]) {
    for (const player of team.players) {
      if (player.trapCooldown > 0) continue;
      if (distance(player.x, player.y, ball.x, ball.y) < PLAYER.radius + BALL.radius + 4) {
        ball.owner = player;
        ball.lastTouch = player;
        return;
      }
    }
  }
}

/** Pass to the teammate best placed in the aim direction (or nearest). */
export function passBall(ball, team, aimX, aimY) {
  const carrier = ball.owner;
  if (!carrier) return false;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of team.players) {
    if (mate === carrier) continue;
    const dx = mate.x - carrier.x;
    const dy = mate.y - carrier.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const aimDx = aimX - carrier.x;
    const aimDy = aimY - carrier.y;
    const aimLength = Math.hypot(aimDx, aimDy) || 1;
    const alignment = (dx * aimDx + dy * aimDy) / (d * aimLength);
    const score = alignment * 2 - d / 500 + (mate.role === 'FW' ? 0.25 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  if (!best) return false;
  // Lead the receiver slightly so the pass arrives at their feet.
  const lead = 0.35;
  const tx = best.x + best.vx * lead;
  const ty = best.y + best.vy * lead;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.kick((dx / d) * BALL.passSpeed, (dy / d) * BALL.passSpeed, 0, 0);
  ball.lastTouch = carrier;
  carrier.trapCooldown = 0.5;
  return true;
}

/** Shoot at the opponent's goal: power, a little lift and a slight bend. */
export function shootBall(ball, team, aimX, aimY, power = 1) {
  const carrier = ball.owner;
  if (!carrier) return false;
  const goalX = team.def.attacksRight ? PITCH.x + PITCH.width : PITCH.x;
  const goalY = PITCH.y + PITCH.height / 2;
  // Aim at the goal, biased toward the side the player is pointing at.
  const bias = clamp((aimY - goalY) / (GOAL.mouth / 2), -0.8, 0.8);
  const targetY = goalY + bias * (GOAL.mouth / 2 - 14);
  const dx = goalX - ball.x;
  const dy = targetY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = BALL.shotSpeed * (0.85 + 0.3 * power);
  const curve = (Math.random() - 0.5) * 90;
  ball.kick((dx / d) * speed, (dy / d) * speed, BALL.shotLift * power, curve);
  ball.lastTouch = carrier;
  carrier.trapCooldown = 0.6;
  return true;
}

/** The AI shoots when it carries the ball close to the human's goal. */
export function aiDecideShot(ball, team, onShoot) {
  const carrier = ball.owner;
  if (!carrier || carrier.team !== team.key) return;
  if (carrier.role === 'GK') return;
  const goalX = team.def.attacksRight ? PITCH.x + PITCH.width : PITCH.x;
  const goalY = PITCH.y + PITCH.height / 2;
  const d = distance(carrier.x, carrier.y, goalX, goalY);
  if (d < 260 && Math.random() < 0.045) {
    shootBall(ball, team, goalX, goalY + (Math.random() - 0.5) * 90, 0.9);
    onShoot();
  }
}

/** The AI passes when pressed, or when a teammate is clearly better placed. */
export function aiDecidePass(ball, team, opponents, onPass) {
  const carrier = ball.owner;
  if (!carrier || carrier.team !== team.key) return;
  if (carrier.role === 'GK') {
    // Goalkeepers distribute quickly up the pitch.
    passBall(ball, team, carrier.x + (team.def.attacksRight ? 300 : -300), carrier.y);
    onPass();
    return;
  }
  const nearestDefender = nearestTo(opponents.players, carrier.x, carrier.y);
  const pressure = distance(nearestDefender.x, nearestDefender.y, carrier.x, carrier.y);
  if (pressure < 46 && Math.random() < 0.06) {
    passBall(ball, team, carrier.x + (team.def.attacksRight ? 200 : -200), carrier.y);
    onPass();
  }
}

export { TEAMS };
