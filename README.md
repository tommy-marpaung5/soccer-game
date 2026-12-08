# Garuda Senja vs Komodo Biru — Sepak Bola Senja

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/tommy-marpaung5/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/tommy-marpaung5/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A 5v5 soccer game played in a desktop browser, built for the
[best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600)
bounty on make.fun. **Garuda Senja** (red) takes on **Komodo Biru** (blue) at
Stadion Senja: a full 90-minute match on a striped pitch, with a live crowd
that erupts when the ball crosses the line.

## How to play

Serve `game/` with any static server — `node serve.ts` serves it on
http://localhost:8080 — and open `game/index.html`. No build step, no network
requests: every script, sound and pixel is a file under `game/`, and all
sounds are synthesised with WebAudio.

- **Move:** WASD or arrow keys — you control the Garuda player nearest the
  ball (yellow ring). **Shift** sprints and drains stamina, which recovers
  when you ease off.
- **Shoot:** Space or J, aimed toward the cursor. Shots rise and bend
  slightly.
- **Pass:** X or K, or click the mouse — the ball goes to the teammate best
  placed toward the cursor.
- **Pause:** P. **Restart:** R. **Mute:** M.

## What is in the game

- Two original Indonesian-flavoured teams with their own kits, numbers and
  formations (goalkeeper, two defenders, two forwards each).
- Real match flow: kick-off, goals with a celebration banner and a roaring
  crowd, kick-off resets, a countdown clock (00:00 to 90:00), and a full-time
  screen with the result and a restart.
- Football AI: opponents press the ball carrier, cut passing lanes and shoot
  when close; goalkeepers guard the line and rush out; teammates make runs
  and spread into formation. Tackles win the ball back after a beat.
- Ball physics: dribbling, friction, bouncing off the posts and touchlines,
  chips and shots that lift off the grass with a shadow.
- A stadium that feels alive: stands full of supporters who wave when a goal
  goes in, advertising boards, and a scoreboard with the score and the clock.

## Layout

- `game/index.html` — the page and canvas.
- `game/src/config.js` — pitch, teams, tuning numbers.
- `game/src/input.js` — keyboard and mouse.
- `game/src/ball.js` — ball physics and goal detection.
- `game/src/players.js` — teams, formations, AI, passing, shooting, tackling.
- `game/src/match.js` — score, clock, kick-offs, celebrations, full time.
- `game/src/render.js` — pitch, stands, crowd, kits, scoreboard, screens.
- `game/src/audio.js` — WebAudio whistle, kicks, crowd and goal horn.
- `game/src/main.js` — the game loop and state machine.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.
- `screenshots/` — three real renders of the game in a browser.

<sub>Entered on [make.fun](https://make.fun/?ref=arv7tcw7&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
