const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const menu = document.getElementById('menuOverlay');
const pauseScreen = document.getElementById('pauseOverlay');
const endScreen = document.getElementById('endOverlay');
const startBtn = document.getElementById('startButton');
const resumeBtn = document.getElementById('resumeButton');
const menuBtn = document.getElementById('pauseMenuButton');
const againBtn = document.getElementById('rematchButton');
const endMenuBtn = document.getElementById('endMenuButton');
const endTitle = document.getElementById('endTitle');
const endScore = document.getElementById('endScore');
const hintText = document.getElementById('hintText');
const nameInput1 = document.getElementById('player1Name');
const nameInput2 = document.getElementById('player2Name');
const nameError = document.getElementById('nameError');
const statsLink = document.getElementById('statsLink');


const game = {
  running: false, paused: false, over: false,
  score: { left: 0, right: 0 }, server: 'left',
  names: { left: 'Игрок 1', right: 'Игрок 2' },
  roundPause: 0, msg: '', msgSub: '', msgTime: 0, time: 0
};
const ball = { x: W / 2, y: 260, vx: 0, vy: 0, active: false, serve: 0, last: null };
const left = createPlayer('left', 230, 105, 430, '#2563eb');
const right = createPlayer('right', 730, 530, 855, '#e11d48');

function init() {
  setupCanvas();
  startBtn.onclick = startGame;
  resumeBtn.onclick = resumeGame;
  menuBtn.onclick = showMenu;
  againBtn.onclick = startGame;
  endMenuBtn.onclick = showMenu;
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearKeys);

  showMenu();
  startLoop(update, drawGame, () => game.running && !game.paused && !game.over);
}


function onKeyDown(e) {
  const gameKeys = ['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
  if (gameKeys.includes(e.code) && game.running && !game.paused && !game.over) {
    e.preventDefault();
  }
  if (!addKey(e)) return;
  if (e.code === 'Escape' && game.running && !game.over) {
    togglePause();
    return;
  }
  if (!canPlay()) return;
  if (e.code === 'Space') startCharge(left);
  if (e.code === 'Enter') startCharge(right);
}

function onKeyUp(e) {
  removeKey(e);
  if (e.code === 'Space') releaseHit(left);
  if (e.code === 'Enter') releaseHit(right);
}

function clearKeys() {
  clearKeySet();
  cancelCharge(left);
  cancelCharge(right);
}


function update(dt) {
  game.time += dt;
  if (game.msgTime > 0) game.msgTime -= dt;

  if (game.roundPause > 0) {
    game.roundPause -= dt;
    if (game.roundPause <= 0) {
      if (game.score.left >= DUO_WIN_SCORE || game.score.right >= DUO_WIN_SCORE) finishGame();
      else resetRound(game.server);
    }
    return;
  }

  updatePlayer(left, dt);
  updatePlayer(right, dt);
  updateBall(dt);
}

function updatePlayer(p, dt) {
  const isLeft = p.side === 'left';
  applyPlayerInput(p, dt, {
    left: keys.has(isLeft ? 'KeyA' : 'ArrowLeft') ? 1 : 0,
    right: keys.has(isLeft ? 'KeyD' : 'ArrowRight') ? 1 : 0,
    up: keys.has(isLeft ? 'KeyW' : 'ArrowUp'),
    down: keys.has(isLeft ? 'KeyS' : 'ArrowDown')
  });
}


function startCharge(p) {
  if (!canPlay() || !ball.active) return;
  beginCharge(p);
}

function releaseHit(p) {
  const power = releaseCharge(p);
  if (power === null || !canHit(p)) return;

  const direction = p.side === 'left' ? 1 : -1;
  launch(p.angle, MIN_SPEED + power * (MAX_SPEED - MIN_SPEED), direction);
  ball.last = p.side;
}

function canHit(p) {
  if (!canPlay() || !ball.active) return false;
  if (ball.last === p.side) return false;

  const ownSide = p.side === 'left' ? ball.x < NET_X : ball.x > NET_X;
  if (!ownSide) return false;

  const hand = handPoint(p);
  return near(ball.x, ball.y, hand.x, hand.y, REACH);
}

function launch(angleDeg, speed, direction) {
  const v = launchVelocity(angleDeg, speed, direction);
  ball.vx = v.vx;
  ball.vy = v.vy;
  ball.serve = 0;
  playBallSound();
}


function updateBall(dt) {
  if (!ball.active) return;

  if (ball.serve > 0) {
    ball.serve -= dt;
    if (ball.serve > 0) return;
  }

  const { previousY } = advanceBall(ball, dt);
  basketCheck(previousY);
  if (!ball.active) return;
  groundCheck();
  if (!ball.active) return;

  if (ball.x < -80 || ball.x > W + 80) {
    award(ball.last === 'left' ? 'right' : 'left', 1, 'Мяч улетел за пределы площадки');
  }
}

function basketCheck(previousY) {
  if (ball.last === null) return;

  const basket = ball.last === 'left' ? BASKETS.right : BASKETS.left;
  if (!crossedBasket(previousY, ball, basket)) return;

  ball.x = basket.x;
  ball.y = basket.y + 16;
  playBallSound();
  award(ball.last, 3, '');
}

function groundCheck() {
  if (ball.y + BALL_R < GROUND) return;
  playBallSound();

  if (ball.x < COURT_L || ball.x > COURT_R) {
    award(ball.last === 'left' ? 'right' : 'left', 1, 'Мяч улетел за пределы площадки');
  } else if (ball.x < NET_X) {
    award('right', 1, 'Мяч упал на половине игрока 1');
  } else {
    award('left', 1, 'Мяч упал на половине игрока 2');
  }
}

function award(side, points, reason) {
  game.score[side] += points;
  const name = 'Очко: ' + game.names[side];

  game.msg = points > 1 ? 'В корзину! +3' : name;
  game.msgSub = points > 1 ? name : reason;
  game.msgTime = 1.8; game.roundPause = 1.8;
  game.server = side; ball.active = false;
  cancelCharge(left); cancelCharge(right);
}


function startGame() {
  const leftName = (nameInput1.value.trim() || 'Игрок 1').slice(0, 12);
  const rightName = (nameInput2.value.trim() || 'Игрок 2').slice(0, 12);

  if (leftName.toLowerCase() === rightName.toLowerCase()) {
    nameError.hidden = false;
    return;
  }

  nameError.hidden = true;
  game.names = { left: leftName, right: rightName };
  game.running = true; game.paused = false; game.over = false;
  game.score = { left: 0, right: 0 };
  game.server = 'left'; game.roundPause = 0; game.msgTime = 0; game.time = 0;
  left.angle = 45; right.angle = 45;

  hide(menu); hide(pauseScreen); hide(endScreen);
  hintText.textContent = HINT;
  resetRound('left');
}

function resetRound(server) {
  left.x = 230; right.x = 730;
  left.hitTimer = 0; right.hitTimer = 0;
  cancelCharge(left); cancelCharge(right);

  const p = server === 'left' ? left : right;
  const dir = server === 'left' ? 1 : -1;
  ball.x = p.x + dir * 30; ball.y = GROUND - HAND_H - 28;
  ball.vx = 0; ball.vy = 0; ball.active = true; ball.serve = 1.4; ball.last = null;
  game.roundPause = 0;
}

function showMenu() {
  game.running = false; game.paused = false; game.over = false;
  game.score = { left: 0, right: 0 }; game.roundPause = 0; game.msgTime = 0;
  resetPlayer(left, 230);
  resetPlayer(right, 730);
  ball.x = W / 2; ball.y = 260; ball.vx = 0; ball.vy = 0;
  ball.active = false; ball.serve = 0; ball.last = null;

  nameInput1.value = game.names.left;
  nameInput2.value = game.names.right;
  nameError.hidden = true;

  show(menu); hide(pauseScreen); hide(endScreen);
  hintText.textContent = HINT;
}

function togglePause() {
  if (!game.running || game.over) return;

  game.paused = !game.paused;
  if (game.paused) {
    cancelCharge(left);
    cancelCharge(right);
  }
  if (game.paused) show(pauseScreen); else hide(pauseScreen);
}

function resumeGame() {
  if (!game.paused) return;
  game.paused = false;
  hide(pauseScreen);
}

function saveResult(winner) {
  const rows = loadRating();
  const add = (name, points, won) => {
    const key = name.toLowerCase();
    let row = rows.find((item) => item.key === key);

    if (!row) {
      row = { key, name, games: 0, wins: 0, points: 0, rating: 0 };
      rows.push(row);
    }

    row.name = name;
    row.games += 1;
    row.wins += won ? 1 : 0;
    row.points += points;
    row.rating += won ? 3 : 1;
  };

  add(game.names.left, game.score.left, winner === 'left');
  add(game.names.right, game.score.right, winner === 'right');
  saveRating(rows);
  saveLastGame({
    left: { name: game.names.left, score: game.score.left },
    right: { name: game.names.right, score: game.score.right },
    winner: game.names[winner],
    date: new Date().toLocaleString('ru-RU')
  });
}

function finishGame() {
  game.over = true;
  const winner = game.score.left > game.score.right ? 'left' : 'right';
  saveResult(winner);

  endTitle.textContent = 'Победил ' + game.names[winner];
  endScore.textContent = game.score.left + ' : ' + game.score.right;
  statsLink.href = 'stats.html?player=' + encodeURIComponent(game.names[winner]);
  show(endScreen);
}


function canPlay() { return game.running && !game.paused && !game.over && game.roundPause <= 0; }
function angleHeld(p) {
  if (p.side === 'left') return isAnyKeyDown(['KeyW', 'KeyS']);
  return isAnyKeyDown(['ArrowUp', 'ArrowDown']);
}

init();
