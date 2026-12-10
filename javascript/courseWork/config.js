const W = 960, H = 540;
const GROUND = 480, COURT_L = 60, COURT_R = 900;
const NET_X = 480, NET_TOP = 318;
const G = 1100, BALL_R = 12;
const MIN_SPEED = 380, MAX_SPEED = 1050;
const REACH = 130;
const HAND_H = 60, HAND_X = 18;
const CHARGE_SPEED = 1.8;
const MOVE_SPEED = 330, ANGLE_SPEED = 45;
const MIN_ANGLE = 20, MAX_ANGLE = 75;
const DUO_WIN_SCORE = 15;
const HINT = 'Игрок 1: A/D, W/S, Пробел; Игрок 2: ←/→, ↑/↓, Enter; Esc — пауза';
const BASKETS = {
  left: { x: 150, y: 414, width: 100 },
  right: { x: 810, y: 414, width: 100 }
};

// solo.js
const WIN_SCORE = 15;
const TIME_LIMIT = 90;
const SOLO_HINT = 'A/D — движение; W/S — угол; Пробел — удар; Esc — пауза';
const LEVELS = [
  { cannon: [650, 800], target: [170, 350], speed: [0.96, 1.04], ring: [600, 820], width: 110, reload: 1.25 },
  { cannon: [630, 840], target: [150, 360], speed: [0.98, 1.08], ring: [550, 850], width: 90, reload: 1.05 },
  { cannon: [600, 870], target: [130, 370], speed: [1.00, 1.12], angle: 66, ring: [500, 880], width: 55, reload: 0.4 }
];
