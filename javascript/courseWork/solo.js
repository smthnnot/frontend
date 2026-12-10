const canvas = document.getElementById('soloGame');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const endScreen = document.getElementById('endScreen');
const nameInput = document.getElementById('soloName');
const startButton = document.getElementById('soloStartButton');
const finishButton = document.getElementById('finishButton');
const nextLevelButton = document.getElementById('nextLevelButton');
const continueButton = document.getElementById('continueButton');
const againButton = document.getElementById('againButton');
const levelButtons = Array.from(document.querySelectorAll('[data-level]'));
const endTitle = document.getElementById('endTitle');
const endScore = document.getElementById('endScore');
const endInfo = document.getElementById('endInfo');
const hintText = document.getElementById('hintText');
const pauseScreen = document.getElementById('soloPauseScreen');
const soloResumeButton = document.getElementById('soloResumeButton');
const soloPauseMenuButton = document.getElementById('soloPauseMenuButton');

const solo = {
  running: false, paused: false, over: false, name: 'Игрок',
  score: 0, best: 0, savedScore: 0, level: 1, selectedLevel: 1, unlocked: 1,
  passed: false, recorded: false, time: TIME_LIMIT,
  phase: 'idle', reload: 0, shotCrossed: false,
  message: '', messageTime: 0,
  player: createPlayer('left', 230, 105, 430, '#2563eb'),
  ball: { x: 0, y: 0, vx: 0, vy: 0, active: false },
  cannon: { x: 700 },
  ring: { x: 700, y: 355, width: 110 }
};

function init() {
  setupCanvas();
  const savedName = loadSoloName();
  if (savedName) nameInput.value = savedName;
  applyNameProgress();
  startButton.onclick = startGame;
  finishButton.onclick = () => finishSolo('quit');
  againButton.onclick = () => {
    saveRun(solo.passed ? 'win' : 'quit');
    startGame();
  };
  nextLevelButton.onclick = () => {
    saveRun(solo.passed ? 'win' : 'quit');
    solo.selectedLevel = Math.min(3, solo.level + 1);
    renderLevels();
    startGame();
  };
  continueButton.onclick = continueRun;
  soloResumeButton.onclick = resumeSolo;
  soloPauseMenuButton.onclick = pauseMenu;
  levelButtons.forEach((button) => {
    button.onclick = () => {
      if (button.disabled) return;
      solo.selectedLevel = Number(button.dataset.level);
      renderLevels();
    };
  });
  nameInput.addEventListener('input', applyNameProgress);
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearKeys);
  showStart();
  startLoop(update, drawSolo, () => solo.running && !solo.paused && !solo.over);
}

function playerName() {
  return (nameInput.value.trim() || 'Игрок').slice(0, 12);
}

function applyNameProgress() {
  solo.name = playerName();
  solo.unlocked = loadSoloLevel(solo.name);
  solo.selectedLevel = solo.unlocked;
  renderLevels();
}

function renderLevels() {
  levelButtons.forEach((button) => {
    const level = Number(button.dataset.level);
    button.disabled = level > solo.unlocked;
    button.classList.toggle('active', level === solo.selectedLevel);
  });
}

function onKeyDown(e) {
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code) && solo.running && !solo.paused) {
    e.preventDefault();
  }
  if (!addKey(e)) return;
  if (e.code === 'Escape' && solo.running && !solo.over) {
    e.preventDefault();
    togglePause();
    return;
  }
  if (!solo.running || solo.over || solo.paused) return;
  if (e.code === 'Space') startCharge();
}

function onKeyUp(e) {
  removeKey(e);
  if (e.code === 'Space') releaseHit();
}

function clearKeys() {
  clearKeySet();
  cancelCharge(solo.player);
}

function togglePause() {
  if (!solo.running || solo.over) return;

  solo.paused = !solo.paused;
  if (solo.paused) {
    clearKeys();
    show(pauseScreen);
  } else {
    hide(pauseScreen);
  }
}

function resumeSolo() {
  if (!solo.paused) return;
  solo.paused = false;
  hide(pauseScreen);
}

function pauseMenu() {
  if (!solo.paused) return;
  solo.paused = false;
  hide(pauseScreen);
  finishSolo('quit');
  showStart();
}

function resetSolo(running) {
  solo.running = running;
  solo.paused = false;
  solo.over = false;
  solo.score = 0;
  solo.best = 0;
  solo.savedScore = 0;
  solo.passed = false;
  solo.recorded = false;
  solo.level = solo.selectedLevel;
  solo.time = TIME_LIMIT;
  solo.phase = 'idle';
  solo.ball.active = false;
  resetPlayer(solo.player, 230);
  hide(pauseScreen);
}

function showStart() {
  resetSolo(false);
  solo.cannon.x = 700;
  solo.ring.x = 700;
  solo.ring.width = LEVELS[0].width;
  renderLevels();
  show(startScreen);
  hide(endScreen);
  hide(pauseScreen);
  nextLevelButton.hidden = true;
  continueButton.hidden = true;
  finishButton.disabled = true;
  finishButton.hidden = true;
  hintText.textContent = SOLO_HINT;
}

function startGame() {
  const name = playerName();
  nameInput.value = name;
  saveSoloName(name);
  solo.name = name;
  solo.unlocked = loadSoloLevel(name);
  solo.selectedLevel = Math.min(solo.selectedLevel, solo.unlocked);
  resetSolo(true);
  solo.reload = 1.2;
  hide(startScreen);
  hide(endScreen);
  hide(pauseScreen);
  nextLevelButton.hidden = true;
  continueButton.hidden = true;
  finishButton.disabled = false;
  finishButton.hidden = false;
  hintText.textContent = SOLO_HINT;
}

function update(dt) {
  solo.time -= dt;
  if (solo.time <= 0) {
    solo.time = 0;
    finishSolo('time');
    return;
  }

  if (solo.messageTime > 0) solo.messageTime -= dt;
  updatePlayer(dt);

  if (solo.phase === 'idle') {
    solo.reload -= dt;
    if (solo.reload <= 0) fireCannon();
  } else {
    updateBall(dt);
  }
}

function updatePlayer(dt) {
  applyPlayerInput(solo.player, dt, {
    left: keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0,
    right: keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0,
    up: keys.has('KeyW') || keys.has('ArrowUp'),
    down: keys.has('KeyS') || keys.has('ArrowDown')
  });
}

function startCharge() {
  beginCharge(solo.player);
}

function releaseHit() {
  const power = releaseCharge(solo.player);
  if (power === null || !canHit()) return;

  launchReturn(power);
}

function canHit() {
  if (!solo.running || solo.over || solo.phase !== 'incoming' || !solo.ball.active) return false;
  if (solo.ball.x >= NET_X) return false;
  return near(solo.ball.x, solo.ball.y, solo.player.x + HAND_X, GROUND - HAND_H, REACH);
}

function launchReturn(power) {
  const speed = MIN_SPEED + clamp(power, 0, 1) * (MAX_SPEED - MIN_SPEED);
  const v = launchVelocity(solo.player.angle, speed, 1);
  solo.ball.vx = v.vx;
  solo.ball.vy = v.vy;
  solo.phase = 'returned';
  solo.shotCrossed = false;
}

function fireCannon() {
  const lvl = LEVELS[solo.level - 1];
  solo.cannon.x = randomBetween(lvl.cannon[0], lvl.cannon[1]);
  solo.ring.x = randomBetween(lvl.ring[0], lvl.ring[1]);
  solo.ring.width = lvl.width;

  const startX = solo.cannon.x - 34;
  const startY = GROUND - 60;
  const targetX = randomBetween(lvl.target[0], lvl.target[1]);
  const angle = (lvl.angle || 68) + randomBetween(-2, 2);
  const speed = getSpeed(startX, startY, targetX, angle) *
    randomBetween(lvl.speed[0], lvl.speed[1]);
  const v = launchVelocity(angle, speed, -1);

  solo.ball.x = startX;
  solo.ball.y = startY;
  solo.ball.vx = v.vx;
  solo.ball.vy = v.vy;
  solo.ball.active = true;
  solo.phase = 'incoming';
  solo.shotCrossed = false;
}

function getSpeed(x, y, targetX, angleDeg) {
  const a = angleDeg * Math.PI / 180;
  const dx = Math.abs(targetX - x);
  const dy = GROUND - y;
  const cos = Math.cos(a);
  const den = cos * cos * (dy + dx * Math.tan(a));
  return den <= 0 ? MAX_SPEED : Math.sqrt(0.5 * G * dx * dx / den);
}

function updateBall(dt) {
  const b = solo.ball;
  if (!b.active) return;

  const { previousX, previousY } = advanceBall(b, dt);

  if (solo.phase === 'incoming') {
    if (b.y + BALL_R >= GROUND || b.x < -80) {
      addPoints(-missPenalty(), 'Мяч не отбит');
      endShot();
    }
    return;
  }

  if (!solo.shotCrossed && previousX <= NET_X && b.x > NET_X) {
    solo.shotCrossed = true;
  }

  if (solo.shotCrossed && crossedBasket(previousY, b, solo.ring)) {
    addPoints(3, 'В кольцо! +3');
    endShot();
    return;
  }

  if (b.y + BALL_R >= GROUND || b.x > W + 80 || b.x < -80) {
    const out = b.x < COURT_L || b.x > COURT_R;
    if (out) addPoints(-missPenalty(), 'Мяч за пределами поля');
    else if (solo.shotCrossed) addPoints(1, 'Мяч через сетку');
    else addPoints(-missPenalty(), 'Мяч не перелетел');
    endShot();
  }
}

function endShot() {
  solo.ball.active = false;
  solo.phase = 'idle';
  solo.shotCrossed = false;
  solo.reload = LEVELS[solo.level - 1].reload + 0.5;
}

function missPenalty() {
  return solo.level === 1 ? 1 : solo.level === 2 ? 1.5 : 2;
}

function addPoints(points, message) {
  if (solo.over) return;

  solo.score += points;
  solo.best = Math.max(solo.best, solo.score);
  solo.message = message;
  solo.messageTime = 1.1;

  if (solo.passed) {
    if (solo.score < WIN_SCORE) finishSolo('win');
    return;
  }

  if (solo.score >= WIN_SCORE) {
    solo.passed = true;
    showGoalMenu();
  }
}

function saveRun(reason) {
  if (solo.recorded) return solo.savedScore;

  const score = solo.passed ? Math.max(solo.best, WIN_SCORE) : solo.score;
  const results = loadSolo();
  results.push({
    name: solo.name,
    score: score,
    level: solo.level,
    reason: reason,
    date: new Date().toLocaleString('ru-RU')
  });
  saveSolo(results);

  solo.recorded = true;
  solo.savedScore = score;
  return score;
}

function showGoalMenu() {
  solo.running = false;
  clearKeys();

  if (solo.level < 3) {
    solo.unlocked = Math.max(solo.unlocked, solo.level + 1);
    saveSoloLevel(solo.name, solo.unlocked);
    renderLevels();
  }

  finishButton.disabled = true;
  finishButton.hidden = true;

  endTitle.textContent = solo.level < 3
    ? 'Уровень ' + solo.level + ' пройден!'
    : 'Все уровни пройдены!';
  endScore.textContent = formatScore(solo.score) + ' / ' + WIN_SCORE;
  endInfo.textContent = 'Уровень ' + solo.level +
    (solo.level < 3 ? ' · Открыт уровень ' + (solo.level + 1) : '') +
    ' · Продолжите, чтобы улучшить результат';
  continueButton.hidden = false;
  nextLevelButton.hidden = solo.level >= 3;
  show(endScreen);
  hintText.textContent = 'Уровень пройден · выберите действие';
}

function continueRun() {
  if (!solo.passed || solo.over) return;

  solo.running = true;
  solo.paused = false;
  continueButton.hidden = true;
  nextLevelButton.hidden = true;
  hide(endScreen);
  hide(pauseScreen);
  finishButton.disabled = false;
  finishButton.hidden = false;
  hintText.textContent = SOLO_HINT;
}

function finishSolo(reason) {
  if (solo.over) return;

  solo.running = false;
  solo.paused = false;
  solo.over = true;
  finishButton.disabled = true;
  finishButton.hidden = true;
  hide(pauseScreen);

  const finalReason = solo.passed ? 'win' : reason;
  const score = saveRun(finalReason);
  const results = loadSolo();

  if (finalReason === 'win' && solo.level < 3) {
    const next = solo.level + 1;
    solo.unlocked = Math.max(solo.unlocked, next);
    saveSoloLevel(solo.name, solo.unlocked);
    renderLevels();
    nextLevelButton.hidden = false;
  } else {
    nextLevelButton.hidden = true;
  }
  continueButton.hidden = true;

  const best = results
    .filter((item) => item.name.toLowerCase() === solo.name.toLowerCase())
    .reduce((max, item) => Math.max(max, item.score), -Infinity);

  if (finalReason === 'win') {
    endTitle.textContent = solo.level < 3
      ? 'Уровень ' + solo.level + ' пройден!'
      : 'Все уровни пройдены!';
  } else {
    endTitle.textContent = reason === 'time' ? 'Время вышло' : 'Уровень завершён';
  }

  endScore.textContent = formatScore(score) + ' / ' + WIN_SCORE;
  endInfo.textContent = 'Уровень ' + solo.level +
    (finalReason === 'win' && solo.level < 3 ? ' · Открыт уровень ' + (solo.level + 1) : '') +
    (best > -Infinity ? ' · Лучший результат: ' + formatScore(best) : '');
  show(endScreen);
  hintText.textContent = 'Игра окончена';
}

function drawSolo() {
  drawBackground();
  drawNet();
  drawCannon(solo.cannon.x);
  drawBasket({ x: solo.ring.x, y: solo.ring.y, width: solo.ring.width });
  drawPlayer(solo.player.x, solo.player.color, 1);
  drawAim(solo.player, solo.running && !solo.over &&
    (solo.player.charging || angleHeld()));
  if (solo.ball.active) drawBall(solo.ball);
  drawSoloHUD();
}

function drawSoloHUD() {
  if (!solo.running && !solo.over) return;

  drawPowerBar(solo.player);

  rect(24, 16, 230, 62, 'rgba(255,255,255,.9)', 16);
  text(solo.name, 139, 36, 13, '#0f172a', 700);
  text('Уровень ' + solo.level + ' · цель ' + WIN_SCORE, 139, 58, 11, '#64748b', 600);

  rect(W / 2 - 100, 16, 200, 62, 'rgba(255,255,255,.9)', 16);
  text('СЧЁТ', W / 2, 34, 10, '#64748b', 700);
  text(formatScore(solo.score) + ' / ' + WIN_SCORE, W / 2, 59, 26, '#0f172a', 800);

  const timeColor = solo.time < 15 ? '#dc2626' : '#0f172a';
  rect(W - 160, 16, 136, 62, 'rgba(255,255,255,.9)', 16);
  text('ВРЕМЯ', W - 92, 34, 10, '#64748b', 700);
  text(formatTime(solo.time), W - 92, 59, 22, timeColor, 800);

  drawMessage(solo.message, '', solo.messageTime);
}

function angleHeld() {
  return isAnyKeyDown(['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown']);
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function formatScore(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const mm = Math.floor(total / 60);
  const ss = total % 60;
  return String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
}

init();
