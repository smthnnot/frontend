const canvas = document.getElementById('trainGame');
const ctx = canvas.getContext('2d');
const trainStartScreen = document.getElementById('trainStart');
const trainEndScreen = document.getElementById('trainEnd');
const trainStartButton = document.getElementById('trainStartButton');
const trainAgainButton = document.getElementById('trainAgainButton');
const trainMenuButton = document.getElementById('trainMenuButton');
const trainEndScore = document.getElementById('trainEndScore');
const trainEndInfo = document.getElementById('trainEndInfo');
const trainHint = document.getElementById('trainHint');
const trainDifficultyButtons = Array.from(document.querySelectorAll('[data-difficulty]'));
const trainDifficultyNote = document.getElementById('trainDifficultyNote');
const trainPauseScreen = document.getElementById('trainPause');
const trainResumeButton = document.getElementById('trainResumeButton');
const trainPauseMenuButton = document.getElementById('trainPauseMenuButton');

const TRAIN_TIME = 60;
const TRAIN_BEST_KEY = 'volleyball.trainBest';
const TRAIN_LEVEL_KEY = 'volleyball.trainLevel';
const TRAIN_HINT = 'Наведите на мяч, зажмите и потяните назад, отпустите — и наведите курсор на кольцо, пока мяч летит: оно притянет мяч. Esc — пауза';
const BALL_GRAB_RADIUS = 52;
const RING_PULL = 12;
const TRAIN_LEVELS = {
  easy: { label: 'Лёгкий', width: 112, drift: 0, amplitudeX: 0, amplitudeY: 0, note: 'Кольцо стоит на месте, цель широкая.' },
  medium: { label: 'Средний', width: 88, drift: 1.4, amplitudeX: 42, amplitudeY: 0, note: 'Кольцо плавно движется по горизонтали.' },
  hard: { label: 'Сложный', width: 64, drift: 2, amplitudeX: 75, amplitudeY: 18, note: 'Кольцо маленькое, быстрое и меняет высоту.' }
};

let selectedDifficulty = 'medium';

const train = {
  running: false, paused: false, over: false, time: TRAIN_TIME,
  score: 0, best: 0, shots: 0, hits: 0,
  level: 'medium',
  message: '', messageTime: 0,
  phase: 'ready', reload: 0, shotCrossed: false,
  dragging: false, hoverBall: 0, hoverRing: 0,
  pointerX: 230 + HAND_X, pointerY: GROUND - HAND_H,
  player: createPlayer('left', 230, 105, 430, '#2563eb'),
  ball: { x: 230 + HAND_X, y: GROUND - HAND_H, vx: 0, vy: 0, active: false },
  ring: { x: 720, y: 355, width: 92, baseX: 720, baseY: 355, phase: 0 }
};

function init() {
  setupCanvas();
  selectedDifficulty = loadTrainDifficulty();
  train.level = selectedDifficulty;
  train.best = loadTrainBest(train.level);
  trainStartButton.onclick = startTraining;
  trainAgainButton.onclick = startTraining;
  trainMenuButton.onclick = showTrainStart;
  trainResumeButton.onclick = resumeTraining;
  trainPauseMenuButton.onclick = pauseToStart;
  trainDifficultyButtons.forEach((button) => {
    button.onclick = () => selectDifficulty(button.dataset.difficulty);
  });
  canvas.addEventListener('mousedown', onDown);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseleave', onLeave);
  window.addEventListener('mousemove', onWindowMove);
  window.addEventListener('mouseup', onUp);
  window.addEventListener('resize', setupCanvas);
  document.addEventListener('keydown', onKeyDown);
  renderDifficulty();
  showTrainStart();
  startLoop(updateTrain, drawTrain, () => train.running && !train.paused && !train.over);
}

function loadTrainBest(level) {
  const value = Number(readJSON(TRAIN_BEST_KEY + '.' + level, 0));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function saveTrainBest(level, value) {
  writeJSON(TRAIN_BEST_KEY + '.' + level, value);
}

function loadTrainDifficulty() {
  const value = readJSON(TRAIN_LEVEL_KEY, 'medium');
  return TRAIN_LEVELS[value] ? value : 'medium';
}

function saveTrainDifficulty(level) {
  writeJSON(TRAIN_LEVEL_KEY, level);
}

function selectDifficulty(level) {
  if (!TRAIN_LEVELS[level]) return;
  selectedDifficulty = level;
  saveTrainDifficulty(level);
  if (!train.running) {
    train.level = level;
    train.best = loadTrainBest(level);
    resetTrain();
  }
  renderDifficulty();
}

function renderDifficulty() {
  trainDifficultyButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.difficulty === selectedDifficulty);
  });
  trainDifficultyNote.textContent = TRAIN_LEVELS[selectedDifficulty].note;
}

function showTrainStart() {
  train.running = false;
  train.over = false;
  train.level = selectedDifficulty;
  train.best = loadTrainBest(train.level);
  resetTrain();
  canvas.style.cursor = 'default';
  show(trainStartScreen);
  hide(trainPauseScreen);
  hide(trainEndScreen);
  trainHint.textContent = TRAIN_HINT;
}

function startTraining() {
  train.level = selectedDifficulty;
  train.best = loadTrainBest(train.level);
  resetTrain();
  train.running = true;
  train.over = false;
  canvas.style.cursor = 'default';
  hide(trainStartScreen);
  hide(trainPauseScreen);
  hide(trainEndScreen);
  trainHint.textContent = TRAIN_HINT;
}

function onKeyDown(event) {
  const isEscape = event.code === 'Escape' || event.key === 'Escape' || event.key === 'Esc';
  if (!isEscape || event.repeat || !train.running || train.over) return;
  event.preventDefault();
  togglePause();
}

function togglePause() {
  if (!train.running || train.over) return;
  train.paused = !train.paused;
  if (train.paused) {
    train.dragging = false;
    train.hoverBall = 0;
    train.hoverRing = 0;
    canvas.style.cursor = 'default';
    show(trainPauseScreen);
  } else {
    hide(trainPauseScreen);
  }
}

function resumeTraining() {
  if (!train.paused) return;
  train.paused = false;
  hide(trainPauseScreen);
}

function pauseToStart() {
  if (!train.paused) return;
  train.paused = false;
  hide(trainPauseScreen);
  showTrainStart();
}

function resetTrain() {
  train.paused = false;
  train.time = TRAIN_TIME;
  train.score = 0;
  train.shots = 0;
  train.hits = 0;
  train.message = '';
  train.messageTime = 0;
  train.shotCrossed = false;
  train.dragging = false;
  train.hoverBall = 0;
  train.hoverRing = 0;
  resetPlayer(train.player, 230);
  placeRing();
  prepareBall();
}

function placeRing() {
  const level = TRAIN_LEVELS[train.level];
  const minX = 560 + level.width / 2 + level.amplitudeX;
  const maxX = 880 - level.width / 2 - level.amplitudeX;
  train.ring.width = level.width;
  train.ring.baseX = minX + Math.random() * Math.max(0, maxX - minX);
  train.ring.baseY = 345 + Math.random() * 25;
  train.ring.phase = Math.random() * Math.PI * 2;
  train.ring.x = train.ring.baseX;
  train.ring.y = train.ring.baseY;
}

function updateRing(dt) {
  const level = TRAIN_LEVELS[train.level];
  const ring = train.ring;
  if (!level.amplitudeX && !level.amplitudeY) {
    ring.x = ring.baseX;
    ring.y = ring.baseY;
    return;
  }
  ring.phase += dt * level.drift;
  ring.x = ring.baseX + Math.sin(ring.phase) * level.amplitudeX;
  ring.y = ring.baseY + Math.sin(ring.phase * 1.6) * level.amplitudeY;
}

function prepareBall() {
  const hand = handPoint(train.player);
  train.ball.x = hand.x;
  train.ball.y = hand.y;
  train.ball.vx = 0;
  train.ball.vy = 0;
  train.ball.active = false;
  train.phase = 'ready';
  train.shotCrossed = false;
  train.dragging = false;
  train.hoverBall = 0;
  train.hoverRing = 0;
  train.pointerX = hand.x;
  train.pointerY = hand.y;
}

function canvasPoint(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * W / box.width,
    y: (event.clientY - box.top) * H / box.height
  };
}

function onDown(event) {
  if (event.button !== 0 || !train.running || train.paused || train.over || train.phase !== 'ready') return;
  const point = canvasPoint(event);
  if (!near(point.x, point.y, train.ball.x, train.ball.y, BALL_GRAB_RADIUS)) return;
  event.preventDefault();
  train.dragging = true;
  setPointer(point);
  canvas.style.cursor = 'grabbing';
}

function onMove(event) {
  const point = canvasPoint(event);
  setPointer(point);
  if (train.dragging) {
    event.preventDefault();
    return;
  }
  updateCursor(point);
}

function onWindowMove(event) {
  if (!train.dragging) return;
  setPointer(canvasPoint(event));
}

function onLeave() {
  if (train.dragging) return;
  setPointer({ x: -1000, y: -1000 });
  updateCursor({ x: -1000, y: -1000 });
}

function onUp() {
  if (!train.dragging) return;
  train.dragging = false;
  canvas.style.cursor = 'default';
  launchBall();
}

function setPointer(point) {
  train.pointerX = point.x;
  train.pointerY = point.y;
}

function ballHovered(point) {
  return train.running && !train.paused && !train.over &&
    train.phase === 'ready' && !train.dragging &&
    near(point.x, point.y, train.ball.x, train.ball.y, BALL_GRAB_RADIUS);
}

function ringHovered(point) {
  return train.running && !train.paused && !train.over &&
    train.phase === 'flight' && train.ball.active &&
    ringContains(point.x, point.y);
}

function updateCursor(point) {
  if (ballHovered(point)) canvas.style.cursor = 'grab';
  else if (ringHovered(point)) canvas.style.cursor = 'pointer';
  else canvas.style.cursor = 'default';
}

function ringContains(x, y) {
  const dx = (x - train.ring.x) / (train.ring.width / 2 + 14);
  const dy = (y - train.ring.y) / 26;
  return dx * dx + dy * dy <= 1;
}

function launchBall() {
  if (!train.running || train.paused || train.over || train.phase !== 'ready') return;
  const b = train.ball;
  const dx = train.pointerX - b.x;
  const dy = train.pointerY - b.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 18) {
    train.message = 'Потяните мяч назад';
    train.messageTime = 1.2;
    return;
  }
  const speed = clamp(distance * 7, MIN_SPEED, MAX_SPEED);
  b.vx = -dx / distance * speed;
  b.vy = -dy / distance * speed;
  b.active = true;
  train.player.hitTimer = 0.2;
  train.phase = 'flight';
  train.shotCrossed = false;
  train.shots += 1;
  playBallSound();
}

function updateTrain(dt) {
  train.time -= dt;
  if (train.time <= 0) {
    train.time = 0;
    finishTraining();
    return;
  }
  if (train.messageTime > 0) train.messageTime -= dt;
  if (train.player.hitTimer > 0) train.player.hitTimer = Math.max(0, train.player.hitTimer - dt);

  updateRing(dt);
  const pointer = { x: train.pointerX, y: train.pointerY };
  const hoverBallTarget = ballHovered(pointer) ? 1 : 0;
  const hoverRingTarget = ringHovered(pointer) ? 1 : 0;
  train.hoverBall += (hoverBallTarget - train.hoverBall) * Math.min(1, dt * 12);
  train.hoverRing += (hoverRingTarget - train.hoverRing) * Math.min(1, dt * 14);
  if (!train.dragging) updateCursor(pointer);

  if (train.phase === 'flight') {
    updateFlight(dt);
  } else if (train.phase === 'reload') {
    train.reload -= dt;
    if (train.reload <= 0) {
      placeRing();
      prepareBall();
    }
  }
}

function updateFlight(dt) {
  const b = train.ball;
  if (ringHovered({ x: train.pointerX, y: train.pointerY })) applyRingPull(b, dt);
  const previous = advanceBall(b, dt);

  if (!train.shotCrossed && previous.previousX <= NET_X && b.x > NET_X) {
    train.shotCrossed = true;
  }

  if (crossedBasket(previous.previousY, b, train.ring)) {
    playBallSound();
    award(3, 'В кольцо! +3');
    endShot();
    return;
  }

  if (b.y + BALL_R >= GROUND || b.x > W + 80 || b.x < -80) {
    playBallSound();
    const inCourt = b.x >= COURT_L && b.x <= COURT_R;
    if (train.shotCrossed && inCourt) award(1, 'Через сетку +1');
    else award(0, 'Мимо');
    endShot();
  }
}

function applyRingPull(ball, dt) {
  const ring = train.ring;
  const targetY = ball.y > ring.y - 20 ? ring.y - 55 : ring.y + 4;
  const dx = ring.x - ball.x;
  const dy = targetY - ball.y;
  const distance = Math.hypot(dx, dy) || 1;
  const speed = clamp(Math.hypot(ball.vx, ball.vy), MIN_SPEED, MAX_SPEED);
  const targetVx = dx / distance * speed;
  const targetVy = dy / distance * speed;
  const k = 1 - Math.exp(-RING_PULL * dt);
  ball.vx += (targetVx - ball.vx) * k;
  ball.vy += (targetVy - ball.vy) * k;
}

function award(points, message) {
  if (train.over) return;
  train.score += points;
  if (points > 0) train.hits += 1;
  train.message = message;
  train.messageTime = 1.1;
}

function endShot() {
  train.ball.active = false;
  train.phase = 'reload';
  train.reload = 0.45;
  train.shotCrossed = false;
  train.dragging = false;
  train.hoverBall = 0;
  train.hoverRing = 0;
  canvas.style.cursor = 'default';
  if (train.score > train.best) {
    train.best = train.score;
    saveTrainBest(train.level, train.best);
  }
}

function finishTraining() {
  train.running = false;
  train.paused = false;
  train.over = true;
  train.dragging = false;
  train.ball.active = false;
  train.hoverBall = 0;
  train.hoverRing = 0;
  canvas.style.cursor = 'default';
  hide(trainPauseScreen);
  if (train.score > train.best) {
    train.best = train.score;
    saveTrainBest(train.level, train.best);
  }
  trainEndScore.textContent = train.score + ' очков';
  trainEndInfo.textContent = 'Попаданий: ' + train.hits + ' из ' + train.shots + ' · Рекорд: ' + train.best;
  show(trainEndScreen);
  trainHint.textContent = 'Тренировка окончена';
}

init();
