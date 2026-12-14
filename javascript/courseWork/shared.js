const keys = new Set();

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function near(x1, y1, x2, y2, r) {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return dx * dx + dy * dy <= r * r;
}

function handPoint(p) {
  const direction = p.side === 'left' ? 1 : -1;
  return { x: p.x + direction * HAND_X, y: GROUND - HAND_H };
}

function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const mm = Math.floor(total / 60);
  const ss = total % 60;
  return String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function show(el) { el.classList.remove('hidden'); }
function hide(el) { el.classList.add('hidden'); }

function addKey(e) {
  if (e.repeat) return false;
  keys.add(e.code);
  return true;
}

function removeKey(e) {
  keys.delete(e.code);
}

function clearKeySet() {
  keys.clear();
}

function isAnyKeyDown(codes) {
  return codes.some((code) => keys.has(code));
}

function bounceNet(b) {
  if (b.y + BALL_R < NET_TOP) return;
  if (b.x + BALL_R < NET_X - 8 || b.x - BALL_R > NET_X + 8) return;

  if (b.x < NET_X) {
    b.x = NET_X - 8 - BALL_R;
    b.vx = -Math.abs(b.vx) * 0.35;
  } else {
    b.x = NET_X + 8 + BALL_R;
    b.vx = Math.abs(b.vx) * 0.35;
  }
  b.vy = Math.abs(b.vy) * 0.25;
  playBallSound();
}

function advanceBall(b, dt) {
  const previousX = b.x;
  const previousY = b.y;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.vy += G * dt;
  bounceNet(b);
  return { previousX, previousY };
}

function launchVelocity(angleDeg, speed, direction) {
  const a = angleDeg * Math.PI / 180;
  return {
    vx: Math.cos(a) * speed * direction,
    vy: -Math.sin(a) * speed
  };
}

function applyPlayerInput(p, dt, input) {
  const move = input.right - input.left;
  p.x = clamp(p.x + move * MOVE_SPEED * dt, p.min, p.max);
  p.lean += (move - p.lean) * Math.min(1, dt * 10);
  if (move) p.walk += dt * 9;
  else p.walk += (Math.round(p.walk / Math.PI) * Math.PI - p.walk) * Math.min(1, dt * 12);
  if (p.hitTimer > 0) p.hitTimer = Math.max(0, p.hitTimer - dt);
  if (input.up) p.angle = Math.min(MAX_ANGLE, p.angle + ANGLE_SPEED * dt);
  if (input.down) p.angle = Math.max(MIN_ANGLE, p.angle - ANGLE_SPEED * dt);
  if (p.charging) p.power = Math.min(1, p.power + CHARGE_SPEED * dt);
}

function createPlayer(side, x, min, max, color) {
  return {
    side, color, x, min, max,
    angle: 45, power: 0, charging: false,
    walk: 0, hitTimer: 0, hitPower: 0, lean: 0
  };
}

function crossedBasket(previousY, b, basket) {
  if (b.vy <= 0) return false;
  return previousY < basket.y && b.y >= basket.y &&
    Math.abs(b.x - basket.x) <= basket.width / 2 - 8;
}

function beginCharge(p) {
  p.charging = true;
  p.power = 0;
}

function cancelCharge(p) {
  p.charging = false;
  p.power = 0;
}

function releaseCharge(p) {
  if (!p.charging) return null;
  const power = p.power;
  p.hitPower = power;
  p.hitTimer = 0.2;
  cancelCharge(p);
  return power;
}

function resetPlayer(p, x) {
  p.x = x;
  p.angle = 45;
  p.walk = 0;
  p.hitTimer = 0;
  p.hitPower = 0;
  p.lean = 0;
  cancelCharge(p);
}

let ballAudio = null;
let ballSoundTime = -1;

function playBallSound() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  if (!ballAudio) ballAudio = new AudioCtor();
  if (ballAudio.state === 'suspended') ballAudio.resume();

  const time = ballAudio.currentTime;
  if (time - ballSoundTime < 0.05) return;
  ballSoundTime = time;

  const oscillator = ballAudio.createOscillator();
  const gain = ballAudio.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(240, time);
  oscillator.frequency.exponentialRampToValueAtTime(90, time + 0.12);
  gain.gain.setValueAtTime(0.22, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.15);
  oscillator.connect(gain);
  gain.connect(ballAudio.destination);
  oscillator.start(time);
  oscillator.stop(time + 0.16);
}

function startLoop(update, draw, isActive) {
  let last = performance.now();

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.033);
    last = now;
    if (isActive()) update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
