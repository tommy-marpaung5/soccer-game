// Every tuning number, colour and name in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

export const PITCH = {
  x: 96,
  y: 96,
  width: 1088,
  height: 528,
  lineWidth: 4,
};

// Goal mouths sit on the left and right touchlines, centred vertically.
export const GOAL = { mouth: 168, depth: 30, postRadius: 5, crossbarHeight: 30 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** A full match lasts this many real seconds and is shown as 90 match minutes. */
export const MATCH_SECONDS = 120;

/** Seconds the goal celebration banner stays up before the next kick-off. */
export const CELEBRATION_SECONDS = 3.2;

export const BALL = {
  radius: 8,
  friction: 0.995,
  airFriction: 0.998,
  gravity: 520,
  maxSpeed: 980,
  trapSpeed: 430,
  passSpeed: 560,
  shotSpeed: 780,
  shotLift: 190,
};

export const PLAYER = {
  radius: 14,
  baseSpeed: 235,
  sprintBonus: 105,
  staminaDrain: 26,
  staminaRecover: 12,
  tackleTime: 0.5,
  tackleCooldown: 0.9,
  dribbleOffset: 20,
};

// Formation spots are fractions of the pitch (0..1), given for the team that
// attacks to the right; the other team mirrors them.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.24, y: 0.26 },
  { role: 'DF', x: 0.24, y: 0.74 },
  { role: 'FW', x: 0.52, y: 0.32 },
  { role: 'FW', x: 0.52, y: 0.68 },
];

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Garuda Senja',
    short: 'GARUDA',
    shirt: '#d7263d',
    shorts: '#ffffff',
    socks: '#d7263d',
    trim: '#ffd166',
    attacksRight: true,
  },
  away: {
    key: 'away',
    name: 'Komodo Biru',
    short: 'KOMODO',
    shirt: '#1b6fd0',
    shorts: '#0b2a4a',
    socks: '#1b6fd0',
    trim: '#7fd1ff',
    attacksRight: false,
  },
};

export const COLORS = {
  pitchA: '#2e9e4f',
  pitchB: '#279147',
  pitchLine: '#f4fbf4',
  stand: '#20242e',
  standRoof: '#161a23',
  crowdWave: '#ffd166',
  ball: '#f8f8f2',
  ballPatch: '#1c1c22',
  hud: '#10131a',
  hudText: '#ffffff',
  accent: '#ffd166',
  banner: '#ffd166',
};
